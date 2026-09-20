from django.db import models
from common.models import TimeStampedUUIDModel


class ShipmentStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending'
    LABEL_CREATED = 'LABEL_CREATED', 'Label Created'
    SHIPPED = 'SHIPPED', 'Shipped'
    IN_TRANSIT = 'IN_TRANSIT', 'In Transit'
    DELIVERED = 'DELIVERED', 'Delivered'


class ShippingMethod(TimeStampedUUIDModel):
    """
    Shipping methods (Standard Ground, Express 2-Day, Next Day Air).
    """
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=50, unique=True, db_index=True)
    base_cost = models.DecimalField(max_digits=10, decimal_places=2, default=5.00)
    estimated_days_min = models.IntegerField(default=3)
    estimated_days_max = models.IntegerField(default=7)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['base_cost']

    def __str__(self):
        return f"{self.name} (${self.base_cost})"


class Shipment(TimeStampedUUIDModel):
    """
    Physical shipment tracking for a fulfilled order.
    """
    order = models.OneToOneField(
        'orders.Order',
        on_delete=models.CASCADE,
        related_name='shipment'
    )
    shipping_method = models.ForeignKey(
        ShippingMethod,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    tracking_number = models.CharField(max_length=100, blank=True, default='')
    carrier = models.CharField(max_length=50, default='FedEx')
    status = models.CharField(
        max_length=20,
        choices=ShipmentStatus.choices,
        default=ShipmentStatus.PENDING
    )
    shipped_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Shipment {self.tracking_number or self.id} for Order {self.order.order_number}"
