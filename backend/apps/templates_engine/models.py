from django.db import models
from common.models import TimeStampedUUIDModel
from apps.catalog.models import Product
from .validators import validate_printable_area_bounds


class ProductTemplate(TimeStampedUUIDModel):
    """
    Template mapping a Product to one or more printable surface configurations.
    """
    product = models.OneToOneField(
        Product,
        on_delete=models.CASCADE,
        related_name='template'
    )
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"Template: {self.name} ({self.product.name})"


class PrintableArea(TimeStampedUUIDModel):
    """
    Printable surface definition (e.g. Front, Back, Sleeve, Wrap).
    Stores physical bounds, safe areas, bleeds, DPI limits, and supported formats.
    """
    template = models.ForeignKey(
        ProductTemplate,
        on_delete=models.CASCADE,
        related_name='printable_areas'
    )
    name = models.CharField(
        max_length=100,
        help_text="Human readable surface name e.g. 'Front'."
    )
    surface_identifier = models.CharField(
        max_length=50,
        help_text="Unique slug key e.g. 'front', 'back', 'left_sleeve'."
    )
    width = models.IntegerField(help_text="Printable area width in pixels/mm.")
    height = models.IntegerField(help_text="Printable area height in pixels/mm.")
    safe_area = models.JSONField(
        default=dict,
        blank=True,
        help_text="JSON bounds e.g. {'x': 300, 'y': 400, 'width': 3000, 'height': 4000}."
    )
    bleed = models.JSONField(
        default=dict,
        blank=True,
        help_text="JSON margin e.g. {'top': 5, 'bottom': 5, 'left': 5, 'right': 5}."
    )
    coordinate_system = models.CharField(
        max_length=50,
        default='normalized_0_1',
        help_text="Coordinate system representation e.g. 'normalized_0_1'."
    )
    max_resolution_dpi = models.IntegerField(
        default=300,
        help_text="Maximum resolution in DPI required for production printing."
    )
    supported_formats = models.JSONField(
        default=list,
        blank=True,
        help_text="Supported image formats e.g. ['png', 'jpg', 'svg']."
    )
    supported_print_methods = models.JSONField(
        default=list,
        blank=True,
        help_text="Supported print processes e.g. ['DTG', 'ScreenPrint', 'Sublimation']."
    )
    pricing_config = models.JSONField(
        default=dict,
        blank=True,
        help_text="Surface-specific print fee rules e.g. {'base_print_fee': 5.00}."
    )

    class Meta:
        unique_together = ['template', 'surface_identifier']
        ordering = ['surface_identifier']

    def clean(self):
        super().clean()
        validate_printable_area_bounds(
            self.width,
            self.height,
            self.safe_area,
            self.max_resolution_dpi
        )

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.surface_identifier}) — {self.template.product.name}"
