from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.cart.views import CartViewSet, CartItemViewSet

router = DefaultRouter()
router.register(r'cart/items', CartItemViewSet, basename='cart-item')
router.register(r'cart', CartViewSet, basename='cart')

urlpatterns = [
    path('', include(router.urls)),
]
