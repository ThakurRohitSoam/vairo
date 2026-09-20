from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.ai.views import AIModelViewSet, AIJobViewSet, AIGenerationViewSet

router = DefaultRouter()
router.register(r'ai/models', AIModelViewSet, basename='ai-model')
router.register(r'ai/jobs', AIJobViewSet, basename='ai-job')
router.register(r'ai/generations', AIGenerationViewSet, basename='ai-generation')

urlpatterns = [
    path('', include(router.urls)),
]
