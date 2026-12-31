from django.db import models
from django.conf import settings
from common.models import TimeStampedUUIDModel


class Category(TimeStampedUUIDModel):
    """
    Product category (e.g. Apparel, Drinkware, Accessories, Headwear, Home & Living).
    """
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    ordering = models.IntegerField(default=0)

    class Meta:
        verbose_name_plural = 'Categories'
        ordering = ['ordering', 'name']

    def __str__(self):
        return self.name


class VendorType(models.TextChoices):
    STOCKIST = 'STOCKIST', 'Stockist Supplier'
    PRINT_HOUSE = 'PRINT_HOUSE', 'Print House POD Facility'
    HYBRID = 'HYBRID', 'Hybrid (Stockist & Print House)'


class KYCStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending Verification'
    VERIFIED = 'VERIFIED', 'Verified'
    REJECTED = 'REJECTED', 'Rejected'


class Vendor(TimeStampedUUIDModel):
    """
    Multi-vendor platform profiles for Stockists and Print Houses.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='vendor_profile',
        null=True,
        blank=True
    )
    business_name = models.CharField(max_length=255)
    vendor_type = models.CharField(
        max_length=30,
        choices=VendorType.choices,
        default=VendorType.HYBRID
    )
    gstin = models.CharField(max_length=50, blank=True, default='')
    kyc_status = models.CharField(
        max_length=20,
        choices=KYCStatus.choices,
        default=KYCStatus.VERIFIED
    )
    supported_print_techniques = models.JSONField(
        default=list,
        blank=True,
        help_text="Array of print methods e.g. ['DTG', 'PUFF', 'EMBROIDERY', 'SUBLIMATION']"
    )
    average_sla_hours = models.DecimalField(max_digits=5, decimal_places=2, default=48.0)
    warehouse_pincode = models.CharField(max_length=10, default='110001')
    payout_escrow_days = models.IntegerField(default=7)
    is_pan_india = models.BooleanField(default=True)
    deliverable_pincodes = models.JSONField(
        default=list,
        blank=True,
        help_text="List of specific deliverable pincodes if not pan_india"
    )

    def __str__(self):
        return f"{self.business_name} ({self.vendor_type})"


class FitType(models.TextChoices):
    OVERSIZED = 'OVERSIZED', 'Oversized / Boxy'
    REGULAR = 'REGULAR', 'Regular Fit'
    SLIM = 'SLIM', 'Slim Fit'


class Product(TimeStampedUUIDModel):
    """
    Base customizable product entity with rich apparel fabric and sizing attributes.
    """
    class Status(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        ACTIVE = 'ACTIVE', 'Active'
        ARCHIVED = 'ARCHIVED', 'Archived'

    product_id = models.CharField(
        max_length=50,
        unique=True,
        help_text="Stable string ID for frontend compatibility e.g. 'prod-tee-01'."
    )
    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True)
    category = models.ForeignKey(
        Category,
        on_delete=models.CASCADE,
        related_name='products'
    )
    vendor = models.ForeignKey(
        Vendor,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='products'
    )
    description = models.TextField(blank=True)
    fabric_type = models.CharField(max_length=100, default='100% Combed Cotton')
    gsm = models.IntegerField(default=240, help_text="Garment weight in GSM e.g. 180, 240, 280")
    fit_type = models.CharField(
        max_length=30,
        choices=FitType.choices,
        default=FitType.REGULAR
    )
    neckline = models.CharField(max_length=50, default='Crew Neck')
    sleeve = models.CharField(max_length=50, default='Short Sleeve')
    wash_care = models.CharField(max_length=255, default='Machine wash cold, tumble dry low')
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE
    )
    base_price = models.DecimalField(max_digits=10, decimal_places=2)
    print_price = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    is_customizable = models.BooleanField(default=True)
    is_ai_ready = models.BooleanField(default=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=5.00)
    reviews_count = models.IntegerField(default=0)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.product_id})"


class ProductImage(TimeStampedUUIDModel):
    """
    Associated product gallery images and mockups.
    """
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='images'
    )
    image_url = models.URLField(max_length=1024)
    alt_text = models.CharField(max_length=255, blank=True)
    is_primary = models.BooleanField(default=False)
    ordering = models.IntegerField(default=0)

    class Meta:
        ordering = ['ordering', '-is_primary']

    def save(self, *args, **kwargs):
        if self.is_primary:
            ProductImage.objects.filter(product=self.product, is_primary=True).exclude(pk=self.pk).update(is_primary=False)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Image for {self.product.name}"


class ProductVariant(TimeStampedUUIDModel):
    """
    Specific product SKU variants (Color, Size, SKU, Price Adjustment, Stock).
    """
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='variants'
    )
    color_name = models.CharField(max_length=100)
    color_hex = models.CharField(max_length=7)
    size = models.CharField(max_length=20)
    sku = models.CharField(max_length=100, unique=True)
    price_adjustment = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    is_available = models.BooleanField(default=True)
    stock_quantity = models.IntegerField(default=100)

    class Meta:
        ordering = ['color_name', 'size']
        unique_together = ['product', 'color_name', 'size']

    def __str__(self):
        return f"{self.product.name} - {self.color_name} / {self.size} ({self.sku})"


class FitFeedback(models.TextChoices):
    RUNS_SMALL = 'RUNS_SMALL', 'Runs Small'
    TRUE_TO_SIZE = 'TRUE_TO_SIZE', 'True to Size'
    RUNS_LARGE = 'RUNS_LARGE', 'Runs Large'


class ProductReview(TimeStampedUUIDModel):
    """
    User-generated reviews with photo/video media and sizing fit metrics.
    """
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='reviews'
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='reviews'
    )
    rating = models.IntegerField(default=5)
    fit_feedback = models.CharField(
        max_length=20,
        choices=FitFeedback.choices,
        default=FitFeedback.TRUE_TO_SIZE
    )
    user_height_cm = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    user_weight_kg = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    review_text = models.TextField(blank=True, default='')
    media_urls = models.JSONField(default=list, blank=True, help_text="Array of photo/video URLs")
    is_verified_purchase = models.BooleanField(default=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Review ({self.rating}★) for {self.product.name} by {self.user.email}"


class VendorPayoutStatus(models.TextChoices):
    PENDING_DELIVERY = 'PENDING_DELIVERY', 'Pending Delivery'
    SETTLED = 'SETTLED', 'Settled'
    PROCESSING = 'PROCESSING', 'Processing'
    PAID = 'PAID', 'Paid'


class VendorStorefront(TimeStampedUUIDModel):
    """
    Public-facing storefront profile and private bank settlement configuration for a vendor.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='storefront'
    )
    brand_name = models.CharField(max_length=255, blank=True, default='')
    tagline = models.CharField(max_length=255, blank=True, default='')
    description = models.TextField(blank=True, default='')
    logo_url = models.URLField(max_length=1024, blank=True, default='')
    banner_url = models.URLField(max_length=1024, blank=True, default='')
    warehouse_pincodes = models.JSONField(default=list, blank=True)
    dispatch_sla_hours = models.PositiveIntegerField(default=48)
    certifications = models.JSONField(default=list, blank=True)
    contact_email = models.EmailField(blank=True, default='')
    contact_phone = models.CharField(max_length=32, blank=True, default='')
    bank_details = models.JSONField(
        default=dict,
        blank=True,
        help_text="Keys: accountName, accountNumber, bankName, ifscCode"
    )

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f"Storefront: {self.brand_name or self.user.email}"


class VendorPayout(TimeStampedUUIDModel):
    """
    Per-order payout ledger entry tracking gross vendor share, platform fee, and net payout.
    """
    vendor_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='vendor_payouts'
    )
    order = models.ForeignKey(
        'orders.Order',
        on_delete=models.CASCADE,
        related_name='vendor_payouts'
    )
    order_number = models.CharField(max_length=64, db_index=True)
    gross_amount = models.DecimalField(max_digits=12, decimal_places=2)
    platform_fee = models.DecimalField(max_digits=12, decimal_places=2)
    net_payout = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(
        max_length=24,
        choices=VendorPayoutStatus.choices,
        default=VendorPayoutStatus.PENDING_DELIVERY,
        db_index=True
    )

    class Meta:
        ordering = ['-created_at']
        unique_together = [['vendor_user', 'order']]

    def __str__(self):
        return f"Payout {self.order_number} ({self.status}) - {self.vendor_user.email}"

