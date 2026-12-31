from rest_framework import serializers
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            'id',
            'product',
            'product_name',
            'design',
            'design_title',
            'color',
            'color_hex',
            'size',
            'quantity',
            'unit_price',
            'print_fee',
            'total_price',
            'design_snapshot'
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            'id',
            'order_number',
            'user',
            'status',
            'subtotal',
            'tax',
            'shipping_fee',
            'total_amount',
            'shipping_address',
            'billing_address',
            'items',
            'created_at',
            'updated_at',
            'tracking_number',
            'carrier_name'
        ]
        read_only_fields = ['id', 'order_number', 'user', 'subtotal', 'tax', 'total_amount', 'created_at', 'updated_at']

class OrderStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ['status', 'tracking_number', 'carrier_name']

    def validate(self, data):
        status = data.get('status')
        if status == 'SHIPPED':
            if not data.get('tracking_number') and not self.instance.tracking_number:
                raise serializers.ValidationError({"tracking_number": "Tracking number is required when status is SHIPPED"})
            if not data.get('carrier_name') and not self.instance.carrier_name:
                raise serializers.ValidationError({"carrier_name": "Carrier name is required when status is SHIPPED"})
        return data


class CheckoutRequestSerializer(serializers.Serializer):
    shipping_address = serializers.JSONField()
    billing_address = serializers.JSONField(required=False, default=dict)
    shipping_method_code = serializers.CharField(max_length=50, required=False, allow_blank=True)
    shipping_fee = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, default=0.00)
