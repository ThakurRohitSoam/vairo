from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.shortcuts import get_object_or_404
from apps.orders.models import Order
from .models import Payment
from .serializers import (
    PaymentSerializer,
    CreateIntentRequestSerializer,
    ConfirmPaymentRequestSerializer
)
from .services import PaymentService
from .cod_engine import PaymentDecisionEngine


class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API ViewSet for managing payment intents, confirmations, COD risk evaluation, and webhooks.
    """
    queryset = Payment.objects.all()
    serializer_class = PaymentSerializer
    permission_classes = [AllowAny]

    @action(detail=False, methods=['post'], url_path='create-intent')
    def create_intent(self, request):
        serializer = CreateIntentRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        order = get_object_or_404(Order, id=data['order_id'])
        payment = PaymentService.create_intent(
            order=order,
            provider_name=data.get('provider', 'mock'),
            idempotency_key=data.get('idempotency_key')
        )
        return Response(PaymentSerializer(payment).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], url_path='confirm')
    def confirm_payment(self, request):
        serializer = ConfirmPaymentRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        payment = get_object_or_404(Payment, id=data['payment_id'])
        confirmed = PaymentService.confirm_payment(payment, payload=data.get('payload', {}))
        return Response(PaymentSerializer(confirmed).data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'], url_path='evaluate-cod')
    def evaluate_cod(self, request):
        has_custom = request.data.get('has_custom_items', True)
        total_val = float(request.data.get('total_order_value', 0.0))
        rto_score = float(request.data.get('user_rto_score', 0.1))

        rule_result = PaymentDecisionEngine.evaluate_payment_rules(
            cart_has_custom_items=has_custom,
            total_order_value=total_val,
            user_rto_score=rto_score
        )
        return Response(rule_result, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'], url_path='webhook')
    def webhook(self, request):
        provider = request.query_params.get('provider', 'mock')
        sig_header = request.META.get('HTTP_STRIPE_SIGNATURE')
        result = PaymentService.process_webhook(
            provider_name=provider,
            event_payload=request.data,
            header_signature=sig_header
        )
        return Response(result, status=status.HTTP_200_OK)
