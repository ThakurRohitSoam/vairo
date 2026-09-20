from decimal import Decimal
from django.db import transaction
from apps.cart.services import CartService
from .models import Order, OrderItem, OrderStatus


class OrderService:
    """
    Business logic for checkout, order creation, price verification, and cart conversion.
    """

    @staticmethod
    @transaction.atomic
    def create_order_from_cart(
        cart,
        shipping_address: dict,
        billing_address: dict = None,
        shipping_fee: Decimal = Decimal('0.00'),
        user=None
    ) -> Order:
        if not cart or not cart.items.exists():
            raise ValueError("Cannot create an order from an empty cart.")

        # Authoritatively recalculate subtotal
        cart = CartService.recalculate_cart(cart)
        subtotal = Decimal(str(cart.subtotal))
        
        # Estimate tax at 8%
        tax = (subtotal * Decimal('0.08')).quantize(Decimal('0.01'))
        shipping_fee = Decimal(str(shipping_fee)).quantize(Decimal('0.01'))
        total_amount = subtotal + tax + shipping_fee

        order = Order.objects.create(
            user=user if user and user.is_authenticated else cart.user,
            status=OrderStatus.PENDING,
            subtotal=subtotal,
            tax=tax,
            shipping_fee=shipping_fee,
            total_amount=total_amount,
            shipping_address=shipping_address or {},
            billing_address=billing_address or shipping_address or {}
        )

        for item in cart.items.all():
            total_item_price = Decimal(str(item.subtotal))
            meta = item.metadata or {}
            OrderItem.objects.create(
                order=order,
                product=item.product,
                product_name=item.product.name,
                design=item.design,
                design_title=meta.get('designTitle') or (item.design.name if item.design else 'Custom Artwork'),
                color=meta.get('color', 'Standard'),
                color_hex=meta.get('colorHex', '#111827'),
                size=meta.get('size', 'M'),
                quantity=item.quantity,
                unit_price=item.unit_price,
                print_fee=item.customization_price,
                total_price=total_item_price,
                design_snapshot=meta
            )

        # Clear cart after creating order
        CartService.clear_cart(cart)
        return order
