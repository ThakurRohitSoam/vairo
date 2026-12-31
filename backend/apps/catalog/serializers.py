from rest_framework import serializers
from .models import Category, Product, ProductImage, ProductVariant, Vendor, ProductReview


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'description', 'ordering', 'created_at', 'updated_at']


class VendorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vendor
        fields = [
            'id', 'business_name', 'vendor_type', 'kyc_status',
            'supported_print_techniques', 'average_sla_hours', 'warehouse_pincode', 'payout_escrow_days'
        ]


class ProductReviewSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source='user.email', read_only=True)

    class Meta:
        model = ProductReview
        fields = [
            'id', 'product', 'user', 'user_email', 'rating', 'fit_feedback',
            'user_height_cm', 'user_weight_kg', 'review_text', 'media_urls',
            'is_verified_purchase', 'created_at'
        ]
        read_only_fields = ['id', 'user', 'created_at']


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ['id', 'image_url', 'alt_text', 'is_primary', 'ordering']


class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = ['id', 'color_name', 'color_hex', 'size', 'sku', 'price_adjustment', 'is_available', 'stock_quantity']


class ProductSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), source='category', write_only=True
    )
    vendor = VendorSerializer(read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    reviews = ProductReviewSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            'id', 'product_id', 'name', 'slug', 'category', 'category_id', 'vendor',
            'description', 'fabric_type', 'gsm', 'fit_type', 'neckline', 'sleeve', 'wash_care',
            'status', 'base_price', 'print_price', 'is_customizable', 'is_ai_ready',
            'rating', 'reviews_count', 'metadata', 'images', 'variants', 'reviews',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'product_id', 'slug', 'rating', 'reviews_count', 'created_at', 'updated_at']


from .models import VendorStorefront, VendorPayout


class VendorStorefrontSerializer(serializers.ModelSerializer):
    brandName = serializers.CharField(source='brand_name', required=False, allow_blank=True)
    logoUrl = serializers.CharField(source='logo_url', required=False, allow_blank=True)
    bannerUrl = serializers.CharField(source='banner_url', required=False, allow_blank=True)
    warehousePincodes = serializers.ListField(
        child=serializers.CharField(), source='warehouse_pincodes', required=False
    )
    dispatchSlaHours = serializers.IntegerField(source='dispatch_sla_hours', required=False, min_value=1, max_value=720)
    contactEmail = serializers.EmailField(source='contact_email', required=False, allow_blank=True)
    contactPhone = serializers.CharField(source='contact_phone', required=False, allow_blank=True)
    bankDetails = serializers.DictField(source='bank_details', required=False)

    class Meta:
        model = VendorStorefront
        fields = [
            'id',
            'brandName',
            'tagline',
            'description',
            'logoUrl',
            'bannerUrl',
            'warehousePincodes',
            'dispatchSlaHours',
            'certifications',
            'contactEmail',
            'contactPhone',
            'bankDetails',
            'updated_at',
        ]
        read_only_fields = ['id', 'updated_at']


class VendorPayoutSerializer(serializers.ModelSerializer):
    orderId = serializers.CharField(source='order_number', read_only=True)
    date = serializers.DateTimeField(source='created_at', read_only=True)
    grossAmount = serializers.DecimalField(source='gross_amount', max_digits=12, decimal_places=2, read_only=True, coerce_to_string=False)
    platformFee = serializers.DecimalField(source='platform_fee', max_digits=12, decimal_places=2, read_only=True, coerce_to_string=False)
    netPayout = serializers.DecimalField(source='net_payout', max_digits=12, decimal_places=2, read_only=True, coerce_to_string=False)

    class Meta:
        model = VendorPayout
        fields = ['id', 'orderId', 'date', 'grossAmount', 'platformFee', 'netPayout', 'status']

