from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.conf import settings

from apps.production.models import ProductionJob, ProductionFile
from apps.production.serializers import (
    ProductionJobSerializer,
    ProductionFileSerializer,
    UpdateProductionJobStatusSerializer
)
from apps.production.services import ProductionJobService
from apps.production.tasks import process_production_job_task
from apps.production.permissions import IsProductionStaffOrAdmin


class ProductionJobViewSet(viewsets.ModelViewSet):
    """
    Production management endpoint for staff and production personnel.
    Inspect jobs, rerun validation/file generation, or transition workflow status.
    """
    queryset = ProductionJob.objects.filter(is_active=True).order_by('-priority', '-created_at')
    serializer_class = ProductionJobSerializer
    permission_classes = [IsProductionStaffOrAdmin]

    def get_queryset(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            return ProductionJob.objects.none()

        qs = self.queryset
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        return qs

    @action(detail=True, methods=['post'], url_path='rerun-pipeline')
    def rerun_pipeline(self, request, pk=None):
        job = self.get_object()
        is_testing = getattr(settings, 'TESTING', False) or getattr(settings, 'CELERY_TASK_ALWAYS_EAGER', False)
        if is_testing:
            ProductionJobService.process_job_pipeline(str(job.id))
            job.refresh_from_db()
        else:
            process_production_job_task.delay(str(job.id))

        return Response(ProductionJobSerializer(job).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='transition-status')
    def transition_status(self, request, pk=None):
        job = self.get_object()
        serializer = UpdateProductionJobStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data['status']
        notes = serializer.validated_data.get('notes', '')

        try:
            updated_job = ProductionJobService.transition_status(job, new_status, notes)
            return Response(ProductionJobSerializer(updated_job).data, status=status.HTTP_200_OK)
        except ValueError as err:
            return Response({"detail": str(err)}, status=status.HTTP_400_BAD_REQUEST)


class ProductionFileViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only endpoint for production files. Accessible only by authorized staff.
    """
    queryset = ProductionFile.objects.filter(is_active=True)
    serializer_class = ProductionFileSerializer
    permission_classes = [IsProductionStaffOrAdmin]
