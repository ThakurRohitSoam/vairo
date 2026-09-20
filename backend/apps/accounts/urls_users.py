from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import profile_view, AddressViewSet

router = DefaultRouter()
router.register(r'addresses', AddressViewSet, basename='address')

urlpatterns = [
    path('profile/', profile_view, name='user_profile'),
    path('', include(router.urls)),
]
