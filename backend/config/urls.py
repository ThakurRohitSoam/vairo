from django.contrib import admin
from django.urls import path, include
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """
    Basic liveness endpoint for system monitoring.
    """
    return Response({
        "status": "ok",
        "service": "backend"
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def health_ready(request):
    """
    Readiness endpoint verifying database and key dependencies.
    """
    from django.db import connection
    db_ok = True
    try:
        connection.ensure_connection()
    except Exception:
        db_ok = False

    status_code = 200 if db_ok else 503
    return Response({
        "status": "ready" if db_ok else "unhealthy",
        "database": db_ok,
        "service": "backend"
    }, status=status_code)


urlpatterns = [
    path('admin/', admin.site.urls),

    # Health check endpoints
    path('api/v1/health/', health_check, name='health_check'),
    path('api/v1/health/ready/', health_ready, name='health_ready'),

    # API v1 app endpoints
    path('api/v1/auth/', include('apps.accounts.urls_auth')),
    path('api/v1/users/', include('apps.accounts.urls_users')),
    path('api/v1/', include('apps.catalog.urls')),
    path('api/v1/', include('apps.templates_engine.urls')),
    path('api/v1/', include('apps.assets.urls')),
    path('api/v1/', include('apps.customization.urls')),
    path('api/v1/', include('apps.ai.urls')),
    path('api/v1/', include('apps.cart.urls')),
    path('api/v1/', include('apps.visualization.urls')),
    path('api/v1/', include('apps.orders.urls')),
    path('api/v1/', include('apps.payments.urls')),
    path('api/v1/', include('apps.shipping.urls')),
    path('api/v1/', include('apps.production.urls')),
    path('api/v1/', include('apps.notifications.urls')),
    path('api/v1/', include('apps.analytics.urls')),
]
