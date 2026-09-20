from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    """
    Custom DRF exception handler returning standardized JSON error objects.
    """
    response = exception_handler(exc, context)

    if response is not None:
        detail = getattr(exc, 'detail', None)
        if detail is None:
            message = str(exc)
        elif isinstance(detail, dict):
            message = "Validation Error"
        else:
            message = str(detail)

        custom_data = {
            "error": {
                "code": exc.__class__.__name__.lower(),
                "message": message,
                "details": response.data if isinstance(response.data, (dict, list)) else None
            }
        }
        response.data = custom_data

    return response
