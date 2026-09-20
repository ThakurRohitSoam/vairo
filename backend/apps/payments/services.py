from .providers import MockPaymentProvider, StripePaymentProvider, BasePaymentProvider
from .models import Payment


class PaymentService:
    """
    Service layer providing factory access to configured payment providers.
    """

    PROVIDERS = {
        'mock': MockPaymentProvider(),
        'stripe': StripePaymentProvider()
    }

    @classmethod
    def get_provider(cls, provider_name: str = 'mock') -> BasePaymentProvider:
        return cls.PROVIDERS.get(provider_name.lower(), cls.PROVIDERS['mock'])

    @classmethod
    def create_intent(cls, order, provider_name: str = 'mock', idempotency_key: str = None) -> Payment:
        provider = cls.get_provider(provider_name)
        return provider.create_intent(order, idempotency_key=idempotency_key)

    @classmethod
    def confirm_payment(cls, payment: Payment, provider_name: str = None, payload: dict = None) -> Payment:
        provider_name = provider_name or payment.provider
        provider = cls.get_provider(provider_name)
        return provider.confirm_payment(payment, payload=payload)

    @classmethod
    def process_webhook(cls, provider_name: str, event_payload: dict, header_signature: str = None) -> dict:
        provider = cls.get_provider(provider_name)
        return provider.handle_webhook(event_payload, header_signature=header_signature)
