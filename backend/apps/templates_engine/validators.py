from django.core.exceptions import ValidationError


def validate_printable_area_bounds(width, height, safe_area, max_resolution_dpi):
    """
    Validates printable area dimensions and safe area boundaries.
    """
    if width <= 0:
        raise ValidationError("Width must be greater than 0.")
    if height <= 0:
        raise ValidationError("Height must be greater than 0.")
    if max_resolution_dpi <= 0:
        raise ValidationError("Maximum resolution DPI must be greater than 0.")

    if safe_area and isinstance(safe_area, dict):
        x = safe_area.get('x', 0)
        y = safe_area.get('y', 0)
        sw = safe_area.get('width', width)
        sh = safe_area.get('height', height)

        if x < 0 or y < 0:
            raise ValidationError("Safe area coordinates (x, y) cannot be negative.")
        if sw <= 0 or sh <= 0:
            raise ValidationError("Safe area width and height must be greater than 0.")
        if (x + sw) > width:
            raise ValidationError(f"Safe area right boundary ({x + sw}) exceeds printable width ({width}).")
        if (y + sh) > height:
            raise ValidationError(f"Safe area bottom boundary ({y + sh}) exceeds printable height ({height}).")
