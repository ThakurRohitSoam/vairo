from rest_framework import serializers
from .models import ShippingMethod, Shipment


class ShippingMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingMethod
        fields = [
            'id',
            'name',
            'code',
            'base_cost',
            'estimated_days_min',
            'estimated_days_max',
            'is_active'
        ]


class ShipmentSerializer(serializers.ModelSerializer):
    shipping_method_name = serializers.CharField(source='shipping_method.name', read_only=True)
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = Shipment
        fields = [
            'id',
            'order',
            'order_number',
            'shipping_method',
            'shipping_method_name',
            'tracking_number',
            'carrier',
            'status',
            'shipped_at',
            'delivered_at',
            'created_at'
        ]
        read_only_fields = ['id', 'order', 'tracking_number', 'created_at']
