from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.production.views import ProductionJobViewSet, ProductionFileViewSet

router = DefaultRouter()
router.register(r'production/jobs', ProductionJobViewSet, basename='production-jobs')
router.register(r'production/files', ProductionFileViewSet, basename='production-files')

urlpatterns = [
    path('', include(router.urls)),
]
