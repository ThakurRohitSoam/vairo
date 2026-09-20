from rest_framework.routers import DefaultRouter
from .views import MockupViewSet

router = DefaultRouter()
router.register(r'visualization', MockupViewSet, basename='visualization')

urlpatterns = router.urls
