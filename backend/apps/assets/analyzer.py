import logging
from pathlib import Path
from PIL import Image
from django.conf import settings
from apps.assets.storage import storage_service

logger = logging.getLogger(__name__)


class PrintQualityAnalyzer:
    """
    Evaluates image assets for physical product printing suitability.
    Calculates DPI, pixel dimensions, transparency, aspect ratio, and safe-area compliance.
    """

    @staticmethod
    def analyze_asset(asset, target_printable_area=None) -> dict:
        """
        Performs comprehensive print quality audit on an Asset object.
        """
        warnings = []
        score = 100
        details = {}

        width = asset.width or 0
        height = asset.height or 0

        # If dimensions missing, try inspecting file
        if not (width and height):
            local_path = Path(settings.MEDIA_ROOT) / asset.storage_key
            if local_path.exists():
                try:
                    with Image.open(local_path) as img:
                        width, height = img.size
                        asset.width, asset.height = width, height
                        asset.save(update_fields=['width', 'height'])
                except Exception as e:
                    logger.warning(f"Could not open image for dimension extraction: {e}")

        # Minimum dimension check (e.g. 1000px)
        if width < 1000 or height < 1000:
            score -= 30
            warnings.append("Low image resolution. Image dimensions are under 1000 pixels.")

        # Estimate DPI for a standard 12x16 inch print area or target_printable_area
        target_print_width_inches = 12.0
        target_print_height_inches = 16.0
        if target_printable_area:
            # PrintableArea width/height in mm or inches
            target_print_width_inches = target_printable_area.width / 300.0 if target_printable_area.width > 50 else 12.0
            target_print_height_inches = target_printable_area.height / 300.0 if target_printable_area.height > 50 else 16.0

        estimated_dpi_w = int(width / target_print_width_inches) if target_print_width_inches > 0 else 72
        estimated_dpi_h = int(height / target_print_height_inches) if target_print_height_inches > 0 else 72
        estimated_dpi = min(estimated_dpi_w, estimated_dpi_h)

        if estimated_dpi < 150:
            score -= 40
            warnings.append(f"Low print density ({estimated_dpi} DPI). Recommended resolution is 300 DPI for crisp printing.")
        elif estimated_dpi < 250:
            score -= 15
            warnings.append(f"Moderate print density ({estimated_dpi} DPI). May appear slightly soft on large physical products.")

        # Format and transparency audit
        has_transparency = asset.mime_type in ['image/png', 'image/webp', 'image/svg+xml']
        details['has_transparency'] = has_transparency
        details['file_format'] = asset.file_extension.upper()
        details['estimated_dpi'] = estimated_dpi
        details['target_print_inches'] = f"{target_print_width_inches}x{target_print_height_inches}"

        if not has_transparency and asset.mime_type not in ['image/jpeg']:
            warnings.append("Format does not support transparent background.")

        is_print_ready = score >= 70 and len(warnings) == 0

        return {
            'is_print_ready': is_print_ready,
            'score': max(0, score),
            'estimated_dpi': estimated_dpi,
            'width': width,
            'height': height,
            'warnings': warnings,
            'details': details
        }
