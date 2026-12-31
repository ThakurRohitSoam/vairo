from rest_framework import viewsets, filters, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticatedOrReadOnly

from .models import Category, Product, Vendor, ProductReview
from .serializers import CategorySerializer, ProductSerializer, VendorSerializer, ProductReviewSerializer
from .preflight_service import PreflightService
from django.db import models


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Public API viewset for reading Categories.
    """
    queryset = Category.objects.filter(is_active=True)
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'


class VendorViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Public API viewset for viewing marketplace Vendors.
    """
    queryset = Vendor.objects.filter(is_active=True)
    serializer_class = VendorSerializer
    permission_classes = [AllowAny]


class ProductReviewViewSet(viewsets.ModelViewSet):
    """
    API viewset for product reviews and verified fit ratings.
    """
    serializer_class = ProductReviewSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        product_id = self.request.query_params.get('product_id')
        qs = ProductReview.objects.filter(is_active=True)
        if product_id:
            qs = qs.filter(product_id=product_id)
        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


from django.db import transaction
from django.core.files.storage import default_storage
import uuid
from rest_framework.parsers import JSONParser, MultiPartParser, FormParser

class ProductViewSet(viewsets.ModelViewSet):
    """
    Public API viewset for searching, faceted filtering, and preflight checking Products,
    and for Vendors to create new products.
    """
    serializer_class = ProductSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'description', 'product_id', 'fabric_type']
    ordering_fields = ['base_price', 'rating', 'name', 'created_at', 'gsm']
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_permissions(self):
        if self.action in ('list', 'retrieve', 'check_pincode', 'preflight_check'):
            return [AllowAny()]
        return [permissions.IsAuthenticated()]

    def _is_vendor_or_staff(self, user):
        if not user or not user.is_authenticated:
            return False
        if user.is_staff or user.is_superuser:
            return True
        return (getattr(user, 'role', '') or '').lower() in {'vendor', 'staff', 'admin'}

    def _ensure_vendor(self, user):
        from .models import Vendor
        vendor = user.vendor_profile.first() if hasattr(user, 'vendor_profile') else None
        if not vendor:
            profile = getattr(user, 'profile', None)
            bname = (getattr(profile, 'business_name', '') or '').strip() or user.email.split('@')[0]
            vendor = Vendor.objects.create(user=user, business_name=bname)
        return vendor

    def get_queryset(self):
        queryset = Product.objects.filter(is_active=True, status=Product.Status.ACTIVE).prefetch_related('images', 'variants', 'category', 'reviews', 'vendor')
        category_slug = self.request.query_params.get('category', None)
        if category_slug:
            queryset = queryset.filter(category__slug__iexact=category_slug)

        # Faceted Multi-Attribute Filters
        gsm_val = self.request.query_params.get('gsm')
        if gsm_val:
            queryset = queryset.filter(gsm=gsm_val)

        fabric_val = self.request.query_params.get('fabric')
        if fabric_val:
            queryset = queryset.filter(fabric_type__icontains=fabric_val)

        fit_val = self.request.query_params.get('fit')
        if fit_val:
            queryset = queryset.filter(fit_type__iexact=fit_val)

        pincode = self.request.query_params.get('pincode')
        if pincode:
            # Filter products where the vendor is either pan_india OR the pincode is in deliverable_pincodes
            queryset = queryset.filter(
                models.Q(vendor__is_pan_india=True) | 
                models.Q(vendor__deliverable_pincodes__contains=pincode)
            )

        return queryset

    def get_object(self):
        queryset = self.get_queryset()
        lookup_url_kwarg = self.lookup_url_kwarg or self.lookup_field
        lookup_value = self.kwargs[lookup_url_kwarg]

        obj = queryset.filter(slug=lookup_value).first()
        if not obj:
            obj = queryset.filter(product_id=lookup_value).first()
        if not obj:
            try:
                obj = queryset.filter(id=lookup_value).first()
            except (ValueError, TypeError):
                pass

        if not obj:
            return super().get_object()

        self.check_object_permissions(self.request, obj)
        return obj

    @action(detail=True, methods=['post'], url_path='check-pincode')
    def check_pincode(self, request, pk=None, slug=None):
        pincode = request.data.get('pincode', '110001')
        product = self.get_object()

        # Calculate SLA based on product customizability
        is_custom = product.is_customizable
        sla_days = "4-6 Business Days" if is_custom else "24-48 Hours"
        express_available = len(pincode) == 6 and pincode.startswith(('11', '40', '56', '70', '60'))

        return Response({
            'pincode': pincode,
            'serviceable': True,
            'is_customizable': is_custom,
            'estimated_delivery_sla': sla_days,
            'express_delivery': express_available,
            'message': f"Pincode {pincode} is serviceable. Estimated delivery: {sla_days}."
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'], url_path='preflight-check')
    def preflight_check(self, request):
        data = request.data
        result = PreflightService.validate_artwork(
            image_width_px=int(data.get('image_width_px', 3600)),
            image_height_px=int(data.get('image_height_px', 4800)),
            print_width_inches=float(data.get('print_width_inches', 12.0)),
            print_height_inches=float(data.get('print_height_inches', 16.0)),
            has_high_chroma_rgb=bool(data.get('has_high_chroma_rgb', False)),
            overlaps_restricted_bounds=bool(data.get('overlaps_restricted_bounds', False))
        )
        return Response(result, status=status.HTTP_200_OK)

    def create(self, request, *args, **kwargs):
        from .models import ProductImage, Category

        if not self._is_vendor_or_staff(request.user):
            return Response(
                {"detail": "Vendor or staff account required to create products."},
                status=status.HTTP_403_FORBIDDEN,
            )

        data = request.data.copy()

        # Ensure slug is generated if not provided
        if 'name' in data and not data.get('slug'):
            from django.utils.text import slugify
            data['slug'] = slugify(data['name']) + '-' + str(uuid.uuid4())[:8]

        # Generate product_id
        gen_product_id = data.get('product_id') or f"prod-{str(uuid.uuid4())[:8]}"

        # Ensure default category if category_id not provided
        if not data.get('category_id'):
            cat = Category.objects.first()
            if not cat:
                cat = Category.objects.create(name='Apparel', slug='apparel')
            data['category_id'] = str(cat.id)

        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)

        try:
            with transaction.atomic():
                vendor = self._ensure_vendor(request.user)

                # 1. Insert product details into DB and receive generated product_id
                product = serializer.save(product_id=gen_product_id, slug=data.get('slug'), vendor=vendor)

                from apps.assets.models import Asset, AssetType, AssetStatus, AccessScope
                from django.conf import settings

                # 2. Upload asset files into dedicated MinIO directory named after product_id
                for key, file in request.FILES.items():
                    if key.startswith('asset_') or key in ('file', 'image'):
                        angle_label = key.replace('asset_', '') if key.startswith('asset_') else 'front'
                        file_path = f"products/{product.product_id}/{angle_label}_{file.name}"
                        
                        # Upload to MinIO/S3 via Django Storage
                        saved_path = default_storage.save(file_path, file)
                        url = default_storage.url(saved_path)

                        # 3. Store asset URL in ProductImage table in database
                        ProductImage.objects.create(
                            product=product,
                            image_url=url,
                            alt_text=f"{product.name} - {angle_label}",
                            is_primary=(angle_label == 'front' or not ProductImage.objects.filter(product=product).exists())
                        )

                        # 4. Create Asset record for Django Admin Asset Management
                        Asset.objects.create(
                            owner=request.user if request.user and request.user.is_authenticated else None,
                            asset_type=AssetType.MOCKUP,
                            original_filename=file.name,
                            storage_key=saved_path,
                            storage_bucket=getattr(settings, 'AWS_STORAGE_BUCKET_NAME', 'vairo-assets'),
                            mime_type=getattr(file, 'content_type', 'image/png'),
                            file_size=getattr(file, 'size', 0),
                            status=AssetStatus.READY,
                            access_scope=AccessScope.PUBLIC
                        )

                # 4. Atomic transaction commits upon exiting with block

                # Broadcast metrics update if channel layer exists
                try:
                    from channels.layers import get_channel_layer
                    from asgiref.sync import async_to_sync
                    channel_layer = get_channel_layer()
                    if channel_layer:
                        async_to_sync(channel_layer.group_send)(
                            "dashboard_metrics",
                            {
                                "type": "metrics_update",
                                "message": {"event": "product_added", "product_id": str(product.id)}
                            }
                        )
                except Exception:
                    pass

        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        # Re-fetch with prefetched relations to match serializer response
        product = self.get_queryset().get(id=product.id)
        response_serializer = self.get_serializer(product)
        
        headers = self.get_success_headers(response_serializer.data)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        if not self._is_vendor_or_staff(request.user):
            return Response({"detail": "Vendor or staff account required."}, status=status.HTTP_403_FORBIDDEN)
        if not (request.user.is_staff or request.user.is_superuser):
            if instance.vendor and instance.vendor.user_id and instance.vendor.user_id != request.user.id:
                return Response({"detail": "You do not own this product."}, status=status.HTTP_403_FORBIDDEN)
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if not self._is_vendor_or_staff(request.user):
            return Response({"detail": "Vendor or staff account required."}, status=status.HTTP_403_FORBIDDEN)
        if not (request.user.is_staff or request.user.is_superuser):
            if instance.vendor and instance.vendor.user_id and instance.vendor.user_id != request.user.id:
                return Response({"detail": "You do not own this product."}, status=status.HTTP_403_FORBIDDEN)
        return super().destroy(request, *args, **kwargs)


from rest_framework.views import APIView
from .models import VendorStorefront, VendorPayout, VendorPayoutStatus
from .serializers import VendorStorefrontSerializer, VendorPayoutSerializer


def _user_is_vendor_or_staff(user):
    if not user or not user.is_authenticated:
        return False
    if user.is_staff or user.is_superuser:
        return True
    return (getattr(user, 'role', '') or '').lower() in {'vendor', 'staff', 'admin'}


class VendorStorefrontView(APIView):
    """
    Retrieve or update the authenticated vendor's storefront profile and settlement details.
    """
    permission_classes = [permissions.IsAuthenticated]

    def _get_storefront(self, user):
        profile = getattr(user, 'profile', None)
        default_brand = (getattr(profile, 'business_name', '') or '').strip()
        storefront, _ = VendorStorefront.objects.get_or_create(
            user=user,
            defaults={
                'brand_name': default_brand,
                'contact_email': user.email,
                'bank_details': {
                    'accountName': '',
                    'accountNumber': '',
                    'bankName': '',
                    'ifscCode': '',
                },
            },
        )
        return storefront

    def get(self, request):
        if not _user_is_vendor_or_staff(request.user):
            return Response(
                {'detail': 'Vendor or staff account required.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        storefront = self._get_storefront(request.user)
        return Response(VendorStorefrontSerializer(storefront).data)

    def put(self, request):
        return self._save(request, partial=False)

    def patch(self, request):
        return self._save(request, partial=True)

    def _save(self, request, partial=True):
        if not _user_is_vendor_or_staff(request.user):
            return Response(
                {'detail': 'Vendor or staff account required.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        storefront = self._get_storefront(request.user)
        serializer = VendorStorefrontSerializer(storefront, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class VendorFinancialsView(APIView):
    """
    List payout ledger entries for the authenticated vendor (or all entries for staff/admin).
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not _user_is_vendor_or_staff(request.user):
            return Response(
                {'detail': 'Vendor or staff account required.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        qs = VendorPayout.objects.filter(is_active=True)
        if not (request.user.is_staff or request.user.is_superuser):
            qs = qs.filter(vendor_user=request.user)
        return Response(VendorPayoutSerializer(qs, many=True).data)


class VendorRequestPayoutView(APIView):
    """
    Atomically move all SETTLED payout ledger items for the authenticated vendor to PROCESSING.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if not _user_is_vendor_or_staff(request.user):
            return Response(
                {'detail': 'Vendor or staff account required.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        with transaction.atomic():
            qs = VendorPayout.objects.select_for_update().filter(
                is_active=True,
                status=VendorPayoutStatus.SETTLED,
            )
            if not (request.user.is_staff or request.user.is_superuser):
                qs = qs.filter(vendor_user=request.user)
            payouts = list(qs)
            from decimal import Decimal
            total_requested = sum((p.net_payout for p in payouts), Decimal('0.00'))
            count = qs.update(status=VendorPayoutStatus.PROCESSING)

        return Response(
            {
                'count': count,
                'totalRequested': float(total_requested),
            },
            status=status.HTTP_200_OK,
        )

