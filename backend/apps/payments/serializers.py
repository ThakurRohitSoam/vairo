from rest_framework import serializers
from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = [
            'id',
            'order',
            'provider',
            'transaction_id',
            'amount',
            'currency',
            'status',
            'idempotency_key',
            'raw_response',
            'created_at'
        ]
        read_only_fields = ['id', 'transaction_id', 'status', 'created_at']


class CreateIntentRequestSerializer(serializers.Serializer):
    order_id = serializers.UUIDField()
    provider = serializers.CharField(max_length=50, required=False, default='mock')
    idempotency_key = serializers.CharField(max_length=100, required=False, allow_blank=True, allow_null=True)


class ConfirmPaymentRequestSerializer(serializers.Serializer):
    payment_id = serializers.UUIDField()
    payload = serializers.JSONField(required=False, default=dict)
