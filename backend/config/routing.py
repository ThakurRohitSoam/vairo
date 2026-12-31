from django.urls import path
from apps.analytics.consumers import DashboardMetricsConsumer
from apps.notifications.routing import websocket_urlpatterns as notification_ws_patterns

websocket_urlpatterns = [
    path('ws/dashboard-metrics/', DashboardMetricsConsumer.as_asgi()),
    *notification_ws_patterns,
]
