from django.urls import path
from apps.analytics.views import (
    AnalyticsOverviewView,
    AnalyticsOrdersView,
    AnalyticsRevenueView,
    AnalyticsProductsView,
    AnalyticsAIView,
    AnalyticsProductionView
)

urlpatterns = [
    path('admin/analytics/overview/', AnalyticsOverviewView.as_view(), name='analytics-overview'),
    path('admin/analytics/orders/', AnalyticsOrdersView.as_view(), name='analytics-orders'),
    path('admin/analytics/revenue/', AnalyticsRevenueView.as_view(), name='analytics-revenue'),
    path('admin/analytics/products/', AnalyticsProductsView.as_view(), name='analytics-products'),
    path('admin/analytics/ai/', AnalyticsAIView.as_view(), name='analytics-ai'),
    path('admin/analytics/production/', AnalyticsProductionView.as_view(), name='analytics-production'),
]
