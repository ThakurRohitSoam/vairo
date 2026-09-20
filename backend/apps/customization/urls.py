from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.customization.views import DesignViewSet, DesignSurfaceViewSet, DesignLayerViewSet

router = DefaultRouter()
router.register(r'designs', DesignViewSet, basename='design')
router.register(r'design-surfaces', DesignSurfaceViewSet, basename='design-surface')
router.register(r'design-layers', DesignLayerViewSet, basename='design-layer')

urlpatterns = [
    path('', include(router.urls)),
]
