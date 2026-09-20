from rest_framework import status, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django.conf import settings
from django.utils import timezone

from apps.ai.models import AIModel, AIJob, AIGeneration, JobStatus, JobType, AIProviderType
from apps.ai.tasks import process_ai_job_task
from apps.assets.models import Asset
from apps.customization.models import Design, DesignSurface
from apps.customization.services import DesignService
from apps.ai.serializers import (
    AIModelSerializer,
    AIJobSerializer,
    CreateAIJobSerializer,
    AIGenerationSerializer,
    CreateAIGenerationSerializer,
    AddToDesignSerializer
)


class AIModelViewSet(viewsets.ReadOnlyModelViewSet):
    """
    List available AI models and capabilities.
    """
    queryset = AIModel.objects.filter(is_active=True)
    serializer_class = AIModelSerializer
    permission_classes = [permissions.AllowAny]


class AIJobViewSet(viewsets.ModelViewSet):
    """
    Manage asynchronous background AI processing jobs.
    Users can inspect progress, output assets, or request job cancellation.
    """
    queryset = AIJob.objects.filter(is_active=True)
    serializer_class = AIJobSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return AIJob.objects.none()
        if user.is_staff or user.is_superuser:
            return self.queryset
        return self.queryset.filter(user=user)

    def create(self, request, *args, **kwargs):
        serializer = CreateAIJobSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        model = None
        if data.get('model_id'):
            model = AIModel.objects.filter(id=data['model_id'], is_active=True).first()

        job = AIJob.objects.create(
            user=request.user,
            job_type=data['job_type'],
            model=model,
            parameters=data.get('parameters', {}),
            status=JobStatus.QUEUED
        )

        if data.get('input_asset_ids'):
            assets = Asset.objects.filter(id__in=data['input_asset_ids'], is_active=True)
            job.input_assets.set(assets)

        # Dispatch Celery task or run synchronously in testing mode
        is_testing = getattr(settings, 'TESTING', False) or getattr(settings, 'CELERY_TASK_ALWAYS_EAGER', False)
        if is_testing:
            process_ai_job_task(str(job.id))
            job.refresh_from_db()
        else:
            process_ai_job_task.delay(str(job.id))

        return Response(AIJobSerializer(job).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='cancel')
    def cancel_job(self, request, pk=None):
        job = self.get_object()
        if job.status in [JobStatus.COMPLETED, JobStatus.FAILED]:
            return Response(
                {"detail": f"Job cannot be cancelled as it is already in state '{job.status}'."},
                status=status.HTTP_400_BAD_REQUEST
            )

        job.status = JobStatus.CANCELLED
        job.completed_at = timezone.now()
        job.save(update_fields=['status', 'completed_at', 'updated_at'])
        return Response(AIJobSerializer(job).data, status=status.HTTP_200_OK)


class AIGenerationViewSet(viewsets.ModelViewSet):
    """
    AI Design Studio endpoints: text-to-image prompt submission, generation history,
    variations, and direct add-to-design layer creation.
    """
    queryset = AIGeneration.objects.filter(is_active=True)
    serializer_class = AIGenerationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return AIGeneration.objects.none()
        if user.is_staff or user.is_superuser:
            return self.queryset
        return self.queryset.filter(user=user)

    def create(self, request, *args, **kwargs):
        serializer = CreateAIGenerationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        model = None
        if data.get('model_id'):
            model = AIModel.objects.filter(id=data['model_id'], is_active=True).first()

        params = {
            'prompt': data['prompt'],
            'negative_prompt': data.get('negative_prompt', ''),
            'style': data.get('style', 'photorealistic'),
            'aspect_ratio': data.get('aspect_ratio', '1:1'),
            'seed': data.get('seed')
        }

        job = AIJob.objects.create(
            user=request.user,
            job_type=JobType.TEXT_TO_IMAGE,
            model=model,
            parameters=params,
            status=JobStatus.QUEUED
        )

        input_asset = None
        if data.get('input_asset_id'):
            input_asset = Asset.objects.filter(id=data['input_asset_id'], is_active=True).first()
            if input_asset:
                job.input_assets.add(input_asset)

        generation = AIGeneration.objects.create(
            user=request.user,
            job=job,
            prompt=data['prompt'],
            negative_prompt=data.get('negative_prompt', ''),
            style=data.get('style', 'photorealistic'),
            aspect_ratio=data.get('aspect_ratio', '1:1'),
            seed=data.get('seed'),
            input_asset=input_asset
        )

        # Trigger async job
        is_testing = getattr(settings, 'TESTING', False) or getattr(settings, 'CELERY_TASK_ALWAYS_EAGER', False)
        if is_testing:
            process_ai_job_task(str(job.id))
            generation.refresh_from_db()
        else:
            process_ai_job_task.delay(str(job.id))

        return Response(AIGenerationSerializer(generation).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='variations')
    def create_variation(self, request, pk=None):
        parent_gen = self.get_object()

        params = {
            'prompt': f"Variation of: {parent_gen.prompt}",
            'style': parent_gen.style,
            'aspect_ratio': parent_gen.aspect_ratio,
            'seed': (parent_gen.seed or 100) + 1
        }

        job = AIJob.objects.create(
            user=request.user,
            job_type=JobType.TEXT_TO_IMAGE,
            parameters=params,
            status=JobStatus.QUEUED
        )

        variation = AIGeneration.objects.create(
            user=request.user,
            job=job,
            prompt=params['prompt'],
            style=parent_gen.style,
            aspect_ratio=parent_gen.aspect_ratio,
            parent_generation=parent_gen
        )

        is_testing = getattr(settings, 'TESTING', False) or getattr(settings, 'CELERY_TASK_ALWAYS_EAGER', False)
        if is_testing:
            process_ai_job_task(str(job.id))
            variation.refresh_from_db()
        else:
            process_ai_job_task.delay(str(job.id))

        return Response(AIGenerationSerializer(variation).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='add-to-design')
    def add_to_design(self, request, pk=None):
        generation = self.get_object()
        if not generation.output_asset:
            return Response(
                {"detail": "Generation has no output asset available yet. Please wait for job completion."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = AddToDesignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            design = Design.objects.get(id=data['design_id'], owner=request.user, is_active=True)
        except Design.DoesNotExist:
            return Response({"detail": "Design project not found or permission denied."}, status=status.HTTP_404_NOT_FOUND)

        surface = design.surfaces.filter(surface_identifier=data['surface_identifier']).first()
        if not surface:
            surface = design.surfaces.first()
            if not surface:
                return Response({"detail": "Design has no active surfaces."}, status=status.HTTP_400_BAD_REQUEST)

        layer = DesignService.add_layer(surface, {
            'layer_type': 'AI_ARTWORK',
            'asset_id': str(generation.output_asset.id),
            'name': f"AI: {generation.prompt[:20]}",
            'x': data['x'],
            'y': data['y'],
            'width': data['width'],
            'height': data['height'],
            'data': {'generation_id': str(generation.id), 'prompt': generation.prompt}
        })

        return Response({
            'message': 'AI output asset added to design layer successfully.',
            'design_id': str(design.id),
            'surface_id': str(surface.id),
            'layer_id': str(layer.id)
        }, status=status.HTTP_201_CREATED)
