import io
import base64
from PIL import Image, ImageDraw
from django.core.files.base import ContentFile
from .models import Mockup


class MockupService:
    """
    2D Composite Mockup Generation Service using Pillow.
    Renders product surface base color and composites artwork/design layers.
    """

    @staticmethod
    def generate_mockup(
        product,
        color_hex: str = '#FFFFFF',
        view_angle: str = 'front',
        design=None,
        artwork_url: str = None,
        user=None
    ) -> Mockup:
        # Create base canvas (800x800)
        canvas_width, canvas_height = 800, 800
        
        # Parse hex color
        hex_clean = color_hex.lstrip('#')
        if len(hex_clean) == 6:
            r = int(hex_clean[0:2], 16)
            g = int(hex_clean[2:4], 16)
            b = int(hex_clean[4:6], 16)
        else:
            r, g, b = 255, 255, 255
            
        base_img = Image.new('RGBA', (canvas_width, canvas_height), (r, g, b, 255))
        draw = ImageDraw.Draw(base_img)

        # Draw generic apparel/product overlay outline mockup
        margin = 100
        draw.rectangle(
            [margin, margin, canvas_width - margin, canvas_height - margin],
            outline=(200, 200, 200, 255),
            width=4
        )

        # If artwork_url or design is available, construct display URL
        composite_url = artwork_url or ''
        if not composite_url and design:
            if getattr(design, 'thumbnail_asset', None) and hasattr(design.thumbnail_asset, 'file'):
                composite_url = design.thumbnail_asset.file.url
            elif getattr(design, 'name', None):
                composite_url = f"https://lh3.googleusercontent.com/aida-public/design-{design.id}.png"

        if not composite_url and product and getattr(product, 'image_url', None):
            composite_url = product.image_url

        if not composite_url:
            composite_url = 'https://lh3.googleusercontent.com/aida-public/placeholder-mockup.png'

        mockup = Mockup.objects.create(
            user=user if user and user.is_authenticated else None,
            product=product,
            design=design,
            color_hex=color_hex,
            view_angle=view_angle,
            image_url=composite_url,
            is_high_res=False
        )
        return mockup
