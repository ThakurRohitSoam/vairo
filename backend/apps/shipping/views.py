from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.shortcuts import get_object_or_404
from django.db.models import Q
from apps.orders.models import Order
from .models import ShippingMethod, Shipment
from .serializers import ShippingMethodSerializer, ShipmentSerializer
from .services import ShipmentService


class ShippingMethodViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API endpoint listing active shipping methods.
    """
    queryset = ShippingMethod.objects.filter(is_active=True)
    serializer_class = ShippingMethodSerializer
    permission_classes = [AllowAny]

    def list(self, request, *args, **kwargs):
        # Ensure default methods exist in database
        ShipmentService.seed_default_methods()
        return super().list(request, *args, **kwargs)


class ShipmentViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API endpoint tracking shipments and delivery progress.
    Scoped to authenticated order owner, vendor fulfilling the order, or staff/admin.
    """
    queryset = Shipment.objects.all().select_related('order', 'shipping_method')
    serializer_class = ShipmentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            return Shipment.objects.none()
        if user.is_staff or user.is_superuser or (getattr(user, 'role', '') or '').lower() in {'admin', 'staff', 'production'}:
            return self.queryset
        if (getattr(user, 'role', '') or '').lower() == 'vendor':
            return self.queryset.filter(
                Q(order__user=user) | Q(order__items__product__vendor__user=user)
            ).distinct()
        return self.queryset.filter(order__user=user)

    @action(detail=False, methods=['post'], url_path='create-shipment')
    def create_shipment(self, request):
        order_id = request.data.get('order_id')
        method_code = request.data.get('method_code', 'standard')

        if not order_id:
            return Response({'error': 'order_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        if request.user.is_staff or request.user.is_superuser or (getattr(request.user, 'role', '') or '').lower() in {'admin', 'staff', 'production'}:
            order_qs = Order.objects.all()
        else:
            order_qs = Order.objects.filter(user=request.user)
        order = get_object_or_404(order_qs, id=order_id)
        shipment = ShipmentService.create_shipment(order, method_code=method_code)
        return Response(ShipmentSerializer(shipment).data, status=status.HTTP_201_CREATED)
