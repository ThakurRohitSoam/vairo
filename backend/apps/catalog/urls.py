from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CategoryViewSet,
    ProductViewSet,
    VendorViewSet,
    ProductReviewViewSet,
    VendorStorefrontView,
    VendorFinancialsView,
    VendorRequestPayoutView,
)

router = DefaultRouter()
router.register(r'categories', CategoryViewSet, basename='category')
router.register(r'products', ProductViewSet, basename='product')
router.register(r'vendors', VendorViewSet, basename='vendor')
router.register(r'reviews', ProductReviewViewSet, basename='review')

urlpatterns = [
    path('vendor/storefront/', VendorStorefrontView.as_view(), name='vendor_storefront'),
    path('vendor/financials/', VendorFinancialsView.as_view(), name='vendor_financials'),
    path('vendor/payouts/request/', VendorRequestPayoutView.as_view(), name='vendor_request_payout'),
    path('', include(router.urls)),
]

