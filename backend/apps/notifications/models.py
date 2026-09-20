from django.db import models
from common.models import TimeStampedUUIDModel


class NotificationType(models.TextChoices):
    AI_GENERATION_COMPLETED = 'AI_GENERATION_COMPLETED', 'AI Generation Completed'
    DESIGN_SAVED = 'DESIGN_SAVED', 'Design Saved'
    PAYMENT_SUCCESSFUL = 'PAYMENT_SUCCESSFUL', 'Payment Successful'
    ORDER_CONFIRMED = 'ORDER_CONFIRMED', 'Order Confirmed'
    PRODUCTION_STARTED = 'PRODUCTION_STARTED', 'Production Started'
    PRODUCTION_COMPLETED = 'PRODUCTION_COMPLETED', 'Production Completed'
    ORDER_SHIPPED = 'ORDER_SHIPPED', 'Order Shipped'
    ORDER_DELIVERED = 'ORDER_DELIVERED', 'Order Delivered'
    PAYMENT_FAILED = 'PAYMENT_FAILED', 'Payment Failed'
    ORDER_CANCELLED = 'ORDER_CANCELLED', 'Order Cancelled'


class Notification(TimeStampedUUIDModel):
    """
    Stores user in-app notifications and event records.
    """
    user = models.ForeignKey(
        'accounts.User',
        on_delete=models.CASCADE,
        related_name='notifications'
    )
    type = models.CharField(
        max_length=50,
        choices=NotificationType.choices
    )
    title = models.CharField(max_length=255)
    message = models.TextField()
    data = models.JSONField(default=dict, blank=True)
    read = models.BooleanField(default=False)

    class Meta(TimeStampedUUIDModel.Meta):
        verbose_name = "Notification"
        verbose_name_plural = "Notifications"
        indexes = [
            models.Index(fields=['user', 'read']),
            models.Index(fields=['created_at']),
        ]

    def __str__(self):
        return f"Notification ({self.type}) for {self.user.username} - Read: {self.read}"
