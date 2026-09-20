import uuid
from django.db import models
from django.conf import settings
from common.models import TimeStampedUUIDModel


class OrderStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending'
    DESIGN_APPROVED = 'DESIGN_APPROVED', 'Design Approved'
    DESIGN_REJECTED = 'DESIGN_REJECTED', 'Design Rejected'
    PAID = 'PAID', 'Paid'
    PROCESSING = 'PROCESSING', 'Processing'
    SHIPPED = 'SHIPPED', 'Shipped'
    DELIVERED = 'DELIVERED', 'Delivered'
    CANCELLED = 'CANCELLED', 'Cancelled'


class Order(TimeStampedUUIDModel):
    """
    Customer Purchase Order entity.
    """
    order_number = models.CharField(max_length=32, unique=True, db_index=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='orders',
        null=True,
        blank=True
    )
    status = models.CharField(
        max_length=20,
        choices=OrderStatus.choices,
        default=OrderStatus.PENDING
    )
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    tax = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    shipping_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    shipping_address = models.JSONField(default=dict)
    billing_address = models.JSONField(default=dict, blank=True)
    tracking_number = models.CharField(max_length=100, blank=True, default='')
    carrier_name = models.CharField(max_length=50, blank=True, default='')

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.order_number:
            self.order_number = f"ORD-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Order {self.order_number} ({self.status})"


class OrderItem(TimeStampedUUIDModel):
    """
    Individual item snapshot in a finalized customer order.
    """
    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name='items'
    )
    product = models.ForeignKey(
        'catalog.Product',
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    product_name = models.CharField(max_length=255)
    design = models.ForeignKey(
        'customization.Design',
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    design_title = models.CharField(max_length=255, blank=True, default='')
    color = models.CharField(max_length=50, default='Standard')
    color_hex = models.CharField(max_length=10, default='#111827')
    size = models.CharField(max_length=20, default='M')
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    print_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    design_snapshot = models.JSONField(default=dict)

    def __str__(self):
        return f"{self.quantity}x {self.product_name} in {self.order.order_number}"
