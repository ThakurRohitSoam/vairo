import math


class PreflightService:
    """
    Client and server-side industrial print preflight validation engine.
    Checks DPI resolution, CMYK gamut shift, and seam boundary collision.
    """

    @classmethod
    def validate_artwork(
        cls,
        image_width_px: int,
        image_height_px: int,
        print_width_inches: float = 12.0,
        print_height_inches: float = 16.0,
        has_high_chroma_rgb: bool = False,
        overlaps_restricted_bounds: bool = False
    ) -> dict:
        dpi_x = image_width_px / max(print_width_inches, 0.1)
        dpi_y = image_height_px / max(print_height_inches, 0.1)
        min_dpi = math.floor(min(dpi_x, dpi_y))

        errors = []
        warnings = []
        status = 'PASSED'

        if min_dpi < 150:
            status = 'FAILED'
            errors.append(f"Critical resolution failure: {min_dpi} DPI is below factory threshold (150 DPI minimum).")
        elif min_dpi < 300:
            status = 'WARNING' if status != 'FAILED' else 'FAILED'
            warnings.append(f"Moderate quality warning: {min_dpi} DPI may print slightly pixelated. 300 DPI recommended for crisp print.")

        if has_high_chroma_rgb:
            warnings.append("Artwork contains neon/out-of-gamut RGB tones that will shift during CMYK four-color process conversion.")

        if overlaps_restricted_bounds:
            status = 'FAILED'
            errors.append("Artwork overlaps restricted collar, seam, or zipper stitching boundaries.")

        return {
            'dpi': min_dpi,
            'is_dpi_valid': min_dpi >= 300,
            'cmyk_gamut_warning': has_high_chroma_rgb,
            'seam_boundary_overlap': overlaps_restricted_bounds,
            'status': status,
            'errors': errors,
            'warnings': warnings,
            'recommended_upscale': min_dpi < 300
        }
