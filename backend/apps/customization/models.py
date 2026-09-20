from django.db import models
from django.conf import settings
from common.models import TimeStampedUUIDModel


class DesignStatus(models.TextChoices):
    DRAFT = 'DRAFT', 'Draft'
    PUBLISHED = 'PUBLISHED', 'Published'
    ARCHIVED = 'ARCHIVED', 'Archived'


class LayerType(models.TextChoices):
    IMAGE = 'IMAGE', 'Image'
    TEXT = 'TEXT', 'Text'
    SVG = 'SVG', 'SVG'
    SHAPE = 'SHAPE', 'Shape'
    AI_ARTWORK = 'AI_ARTWORK', 'AI Artwork'


class Design(TimeStampedUUIDModel):
    """
    Design model representing a user's customized artwork project applied to a product template.
    """
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='designs'
    )
    product = models.ForeignKey(
        'catalog.Product',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='designs'
    )
    template = models.ForeignKey(
        'templates_engine.ProductTemplate',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='designs'
    )
    name = models.CharField(
        max_length=255,
        default='Untitled Design'
    )
    status = models.CharField(
        max_length=32,
        choices=DesignStatus.choices,
        default=DesignStatus.DRAFT,
        db_index=True
    )
    active_version = models.IntegerField(
        default=1,
        help_text="Current active design version number."
    )
    thumbnail_asset = models.ForeignKey(
        'assets.Asset',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='design_thumbnails'
    )
    metadata = models.JSONField(
        default=dict,
        blank=True
    )

    class Meta:
        ordering = ['-updated_at']
        indexes = [
            models.Index(fields=['owner', 'status']),
        ]

    def __str__(self):
        return f"{self.name} v{self.active_version} ({self.owner.email})"


class DesignVersion(TimeStampedUUIDModel):
    """
    DesignVersion captures immutable historical snapshots of a design.
    """
    design = models.ForeignKey(
        Design,
        on_delete=models.CASCADE,
        related_name='versions'
    )
    version_number = models.IntegerField()
    snapshot = models.JSONField(
        help_text="Canonical application-owned design JSON snapshot."
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    class Meta:
        ordering = ['-version_number']
        unique_together = ('design', 'version_number')

    def __str__(self):
        return f"{self.design.name} - Version {self.version_number}"


class DesignSurface(TimeStampedUUIDModel):
    """
    Represents a specific printable surface in a design (e.g., front, back).
    References a PrintableArea from templates_engine.
    """
    design = models.ForeignKey(
        Design,
        on_delete=models.CASCADE,
        related_name='surfaces'
    )
    printable_area = models.ForeignKey(
        'templates_engine.PrintableArea',
        on_delete=models.PROTECT,
        related_name='design_surfaces'
    )
    surface_identifier = models.CharField(
        max_length=64,
        help_text="Surface identifier e.g. front, back, left_sleeve."
    )
    metadata = models.JSONField(
        default=dict,
        blank=True
    )

    class Meta:
        unique_together = ('design', 'surface_identifier')

    def __str__(self):
        return f"{self.design.name} - {self.surface_identifier}"


class DesignLayer(TimeStampedUUIDModel):
    """
    Represents an individual element (image, text, SVG) placed on a DesignSurface.
    Uses normalized coordinates (0.0 to 1.0) relative to the PrintableArea.
    """
    surface = models.ForeignKey(
        DesignSurface,
        on_delete=models.CASCADE,
        related_name='layers'
    )
    layer_type = models.CharField(
        max_length=32,
        choices=LayerType.choices,
        default=LayerType.IMAGE
    )
    asset = models.ForeignKey(
        'assets.Asset',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='design_layers'
    )
    name = models.CharField(
        max_length=128,
        default='New Layer'
    )
    x = models.FloatField(
        default=0.0,
        help_text="Normalized horizontal position (0.0 = left boundary, 1.0 = right boundary)."
    )
    y = models.FloatField(
        default=0.0,
        help_text="Normalized vertical position (0.0 = top boundary, 1.0 = bottom boundary)."
    )
    width = models.FloatField(
        default=0.5,
        help_text="Normalized width (0.0 to 1.0 relative to PrintableArea width)."
    )
    height = models.FloatField(
        default=0.5,
        help_text="Normalized height (0.0 to 1.0 relative to PrintableArea height)."
    )
    rotation = models.FloatField(
        default=0.0,
        help_text="Rotation angle in degrees (0 to 360)."
    )
    scale_x = models.FloatField(default=1.0)
    scale_y = models.FloatField(default=1.0)
    opacity = models.FloatField(default=1.0)
    z_index = models.IntegerField(default=0)
    is_visible = models.BooleanField(default=True)
    is_locked = models.BooleanField(default=False)
    data = models.JSONField(
        default=dict,
        blank=True,
        help_text="Layer configuration (text string, font_family, text_color, SVG path data)."
    )

    class Meta:
        ordering = ['z_index', 'created_at']

    def __str__(self):
        return f"{self.name} ({self.layer_type}) - Surface: {self.surface.surface_identifier}"


class CreatorDesign(TimeStampedUUIDModel):
    """
    Creator Marketplace monetizable published design entity.
    """
    creator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='creator_designs'
    )
    design = models.ForeignKey(
        Design,
        on_delete=models.CASCADE,
        related_name='marketplace_publications'
    )
    title = models.CharField(max_length=255)
    vanity_slug = models.SlugField(max_length=255, unique=True, blank=True, null=True)
    royalty_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=15.00)
    total_sales_count = models.IntegerField(default=0)
    total_earnings = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ['-total_sales_count', '-created_at']

    def __str__(self):
        return f"{self.title} by {self.creator.email} (Sales: {self.total_sales_count})"

