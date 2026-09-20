from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ProductTemplateViewSet, PrintableAreaViewSet

router = DefaultRouter()
router.register(r'templates', ProductTemplateViewSet, basename='template')
router.register(r'printable-areas', PrintableAreaViewSet, basename='printable-area')

urlpatterns = [
    path('', include(router.urls)),
]
