from django.db import models
from django.conf import settings
from common.models import TimeStampedUUIDModel


class Mockup(TimeStampedUUIDModel):
    """
    Generated 2D composite mockup or preview image of artwork on product surface.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='mockups',
        null=True,
        blank=True
    )
    product = models.ForeignKey(
        'catalog.Product',
        on_delete=models.CASCADE,
        related_name='mockups'
    )
    design = models.ForeignKey(
        'customization.Design',
        on_delete=models.SET_NULL,
        related_name='mockups',
        null=True,
        blank=True
    )
    color_hex = models.CharField(max_length=10, default='#FFFFFF')
    view_angle = models.CharField(max_length=20, default='front')
    image_url = models.CharField(max_length=500, blank=True, default='')
    is_high_res = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Mockup {self.id} for {self.product.name} ({self.view_angle})"
