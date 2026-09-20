from django.db import models
from common.models import TimeStampedUUIDModel


class ProductionJobStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending'
    VALIDATING = 'VALIDATING', 'Validating'
    VALIDATED = 'VALIDATED', 'Validated'
    FILE_GENERATION = 'FILE_GENERATION', 'File Generation'
    READY = 'READY', 'Ready for Production'
    QUEUED = 'QUEUED', 'Queued'
    IN_PRODUCTION = 'IN_PRODUCTION', 'In Production'
    QUALITY_CHECK = 'QUALITY_CHECK', 'Quality Check'
    COMPLETED = 'COMPLETED', 'Completed'
    FAILED = 'FAILED', 'Failed'
    CANCELLED = 'CANCELLED', 'Cancelled'


class ProductionFileType(models.TextChoices):
    PRINT_READY_PNG = 'PRINT_READY_PNG', 'Print Ready PNG'
    PRINT_READY_JPEG = 'PRINT_READY_JPEG', 'Print Ready JPEG'
    SVG = 'SVG', 'Vector SVG'
    PDF = 'PDF', 'Production PDF'
    TRANSPARENT_ARTWORK = 'TRANSPARENT_ARTWORK', 'Transparent Artwork'
    PRODUCTION_METADATA = 'PRODUCTION_METADATA', 'Production Metadata JSON'


class ProductionJob(TimeStampedUUIDModel):
    """
    Tracks manufacturing/printing job workflow state for a paid OrderItem.
    """
    order = models.ForeignKey(
        'orders.Order',
        on_delete=models.CASCADE,
        related_name='production_jobs'
    )
    order_item = models.ForeignKey(
        'orders.OrderItem',
        on_delete=models.CASCADE,
        related_name='production_jobs'
    )
    design = models.ForeignKey(
        'customization.Design',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='production_jobs'
    )
    design_version = models.ForeignKey(
        'customization.DesignVersion',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='production_jobs'
    )
    product = models.ForeignKey(
        'catalog.Product',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='production_jobs'
    )
    product_variant = models.ForeignKey(
        'catalog.ProductVariant',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='production_jobs'
    )
    printable_area = models.ForeignKey(
        'templates_engine.PrintableArea',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='production_jobs'
    )
    print_method = models.CharField(
        max_length=50,
        default='DTG',
        help_text="Print technique (e.g. DTG, Sublimation, ScreenPrint, Embroidery)"
    )
    status = models.CharField(
        max_length=30,
        choices=ProductionJobStatus.choices,
        default=ProductionJobStatus.PENDING
    )
    priority = models.IntegerField(default=1, help_text="Priority rank (higher numbers processed first)")
    notes = models.TextField(blank=True, default='')
    validation_status = models.JSONField(
        default=dict,
        blank=True,
        help_text="Details of production pre-flight validation checks"
    )
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta(TimeStampedUUIDModel.Meta):
        verbose_name = "Production Job"
        verbose_name_plural = "Production Jobs"
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['order']),
            models.Index(fields=['order_item']),
        ]

    def __str__(self):
        return f"ProductionJob {self.id} [{self.status}] - Order {self.order.order_number}"


class ProductionFile(TimeStampedUUIDModel):
    """
    Stores individual print-ready production files and assets generated for a ProductionJob.
    """
    production_job = models.ForeignKey(
        ProductionJob,
        on_delete=models.CASCADE,
        related_name='files'
    )
    file_type = models.CharField(
        max_length=30,
        choices=ProductionFileType.choices
    )
    file_url = models.CharField(max_length=512)
    storage_key = models.CharField(max_length=255)
    width = models.IntegerField(null=True, blank=True)
    height = models.IntegerField(null=True, blank=True)
    dpi = models.IntegerField(default=300)
    color_space = models.CharField(max_length=20, default='sRGB')
    is_print_ready = models.BooleanField(default=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta(TimeStampedUUIDModel.Meta):
        verbose_name = "Production File"
        verbose_name_plural = "Production Files"

    def __str__(self):
        return f"ProductionFile ({self.file_type}) for Job {self.production_job.id}"
