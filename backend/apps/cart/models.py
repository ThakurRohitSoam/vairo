from django.db import models
from django.conf import settings
from common.models import TimeStampedUUIDModel


class CartStatus(models.TextChoices):
    ACTIVE = 'ACTIVE', 'Active'
    CHECKED_OUT = 'CHECKED_OUT', 'Checked Out'
    ABANDONED = 'ABANDONED', 'Abandoned'


class Cart(TimeStampedUUIDModel):
    """
    Cart model persisting user or session cart state in PostgreSQL.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='carts',
        null=True,
        blank=True
    )
    session_key = models.CharField(
        max_length=255,
        blank=True,
        default='',
        db_index=True
    )
    status = models.CharField(
        max_length=32,
        choices=CartStatus.choices,
        default=CartStatus.ACTIVE,
        db_index=True
    )

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        owner_str = self.user.email if self.user else f"Session {self.session_key[:8]}"
        return f"Cart ({owner_str}) - {self.status}"

    @property
    def total_items(self) -> int:
        return sum(item.quantity for item in self.items.all())

    @property
    def subtotal(self):
        return sum(item.subtotal for item in self.items.all())

    @property
    def grand_total(self):
        return sum(item.subtotal for item in self.items.all())


class CartItem(TimeStampedUUIDModel):
    """
    CartItem model storing individual products/customized products in a Cart.
    """
    cart = models.ForeignKey(
        Cart,
        on_delete=models.CASCADE,
        related_name='items'
    )
    product = models.ForeignKey(
        'catalog.Product',
        on_delete=models.PROTECT,
        related_name='cart_items'
    )
    variant = models.ForeignKey(
        'catalog.ProductVariant',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='cart_items'
    )
    design = models.ForeignKey(
        'customization.Design',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='cart_items'
    )
    design_version = models.ForeignKey(
        'customization.DesignVersion',
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0.00,
        help_text="Base product unit price calculated server-side."
    )
    customization_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0.00,
        help_text="Print fee / customization charge calculated server-side."
    )
    subtotal = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0.00,
        help_text="Total item cost = (unit_price + customization_price) * quantity."
    )
    metadata = models.JSONField(
        default=dict,
        blank=True,
        help_text="Metadata dictionary containing color, size, design_title, thumbnail_url."
    )

    class Meta:
        ordering = ['created_at']

    def save(self, *args, **kwargs):
        # Always compute authoritative subtotal server-side
        self.subtotal = (self.unit_price + self.customization_price) * self.quantity
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.quantity}x {self.product.name} in Cart {self.cart.id}"
