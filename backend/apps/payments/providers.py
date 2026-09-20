import uuid
from abc import ABC, abstractmethod
from decimal import Decimal
from apps.orders.models import OrderStatus
from .models import Payment, PaymentStatus


class BasePaymentProvider(ABC):
    """
    Abstract base class for payment gateway providers (Stripe, Mock, etc.).
    """

    @abstractmethod
    def create_intent(self, order, idempotency_key: str = None) -> Payment:
        pass

    @abstractmethod
    def confirm_payment(self, payment: Payment, payload: dict = None) -> Payment:
        pass

    @abstractmethod
    def handle_webhook(self, event_payload: dict, header_signature: str = None) -> dict:
        pass


class MockPaymentProvider(BasePaymentProvider):
    """
    Mock payment provider for development and testing.
    """

    def create_intent(self, order, idempotency_key: str = None) -> Payment:
        if idempotency_key:
            existing = Payment.objects.filter(idempotency_key=idempotency_key).first()
            if existing:
                return existing

        tx_id = f"tx_mock_{uuid.uuid4().hex[:12]}"
        payment = Payment.objects.create(
            order=order,
            provider='mock',
            transaction_id=tx_id,
            amount=order.total_amount,
            currency='USD',
            status=PaymentStatus.PENDING,
            idempotency_key=idempotency_key,
            raw_response={'status': 'requires_confirmation'}
        )
        return payment

    def confirm_payment(self, payment: Payment, payload: dict = None) -> Payment:
        payment.status = PaymentStatus.COMPLETED
        payment.raw_response = {**(payload or {}), 'status': 'succeeded'}
        payment.save()

        # Update associated order
        order = payment.order
        order.status = OrderStatus.PAID
        order.save()

        return payment

    def handle_webhook(self, event_payload: dict, header_signature: str = None) -> dict:
        event_type = event_payload.get('type')
        tx_id = event_payload.get('transaction_id')

        if not tx_id:
            return {'status': 'ignored', 'reason': 'missing transaction_id'}

        payment = Payment.objects.filter(transaction_id=tx_id).first()
        if not payment:
            return {'status': 'error', 'reason': 'payment not found'}

        if event_type == 'payment_intent.succeeded':
            self.confirm_payment(payment, event_payload)
            return {'status': 'processed', 'event': event_type}
        elif event_type == 'payment_intent.failed':
            payment.status = PaymentStatus.FAILED
            payment.save()
            return {'status': 'processed', 'event': event_type}

        return {'status': 'ignored', 'reason': 'unhandled event type'}


class StripePaymentProvider(BasePaymentProvider):
    """
    Stripe payment provider integration.
    """

    def create_intent(self, order, idempotency_key: str = None) -> Payment:
        tx_id = f"pi_stripe_{uuid.uuid4().hex[:12]}"
        payment = Payment.objects.create(
            order=order,
            provider='stripe',
            transaction_id=tx_id,
            amount=order.total_amount,
            currency='USD',
            status=PaymentStatus.PENDING,
            idempotency_key=idempotency_key,
            raw_response={'client_secret': f"{tx_id}_secret_test"}
        )
        return payment

    def confirm_payment(self, payment: Payment, payload: dict = None) -> Payment:
        payment.status = PaymentStatus.COMPLETED
        payment.raw_response = {**(payload or {}), 'status': 'succeeded'}
        payment.save()

        order = payment.order
        order.status = OrderStatus.PAID
        order.save()
        return payment

    def handle_webhook(self, event_payload: dict, header_signature: str = None) -> dict:
        return {'status': 'processed', 'provider': 'stripe'}
