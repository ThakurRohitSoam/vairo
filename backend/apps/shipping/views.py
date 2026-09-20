from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.shortcuts import get_object_or_404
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
    """
    queryset = Shipment.objects.all()
    serializer_class = ShipmentSerializer
    permission_classes = [AllowAny]

    @action(detail=False, methods=['post'], url_path='create-shipment')
    def create_shipment(self, request):
        order_id = request.data.get('order_id')
        method_code = request.data.get('method_code', 'standard')

        if not order_id:
            return Response({'error': 'order_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        order = get_object_or_404(Order, id=order_id)
        shipment = ShipmentService.create_shipment(order, method_code=method_code)
        return Response(ShipmentSerializer(shipment).data, status=status.HTTP_201_CREATED)
