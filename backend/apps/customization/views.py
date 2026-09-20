from rest_framework import status, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django.core.exceptions import ValidationError

from apps.customization.models import Design, DesignVersion, DesignSurface, DesignLayer, DesignStatus
from apps.customization.services import DesignService
from apps.customization.serializers import (
    DesignSerializer,
    DesignVersionSerializer,
    DesignSurfaceSerializer,
    DesignLayerSerializer,
    CreateDesignSerializer,
    CreateLayerSerializer
)


class DesignViewSet(viewsets.ModelViewSet):
    """
    API ViewSet for managing user designs, surfaces, layers, version snapshots, and restoration.
    Strictly enforces ownership: users can only see and modify their own designs.
    """
    queryset = Design.objects.filter(is_active=True).exclude(status=DesignStatus.ARCHIVED)
    serializer_class = DesignSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return Design.objects.none()
        if user.is_staff or user.is_superuser:
            return self.queryset
        return self.queryset.filter(owner=user)

    def create(self, request, *args, **kwargs):
        serializer = CreateDesignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            design = DesignService.create_design(
                user=request.user,
                name=data.get('name', 'Untitled Design'),
                product_id=data.get('product_id'),
                template_id=data.get('template_id'),
                surfaces_data=data.get('surfaces_data')
            )
            return Response(DesignSerializer(design).data, status=status.HTTP_201_CREATED)
        except ValidationError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='versions')
    def create_version(self, request, pk=None):
        """
        POST /api/v1/designs/{id}/versions/
        Manually trigger creation of an immutable version snapshot.
        """
        design = self.get_object()
        design.active_version += 1
        design.save()
        version = DesignService.create_version(design, user=request.user)
        return Response(DesignVersionSerializer(version).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'], url_path='versions-list')
    def list_versions(self, request, pk=None):
        """
        GET /api/v1/designs/{id}/versions-list/
        List version history of a design.
        """
        design = self.get_object()
        versions = design.versions.all()
        return Response(DesignVersionSerializer(versions, many=True).data)

    @action(detail=True, methods=['post'], url_path=r'versions/(?P<version_number>\d+)/restore')
    def restore_version(self, request, pk=None, version_number=None):
        """
        POST /api/v1/designs/{id}/versions/{version_number}/restore/
        Restores a design to a previous version snapshot.
        """
        design = self.get_object()
        try:
            restored = DesignService.restore_version(design, int(version_number))
            return Response(DesignSerializer(restored).data, status=status.HTTP_200_OK)
        except ValidationError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['get'], url_path='canonical')
    def canonical_snapshot(self, request, pk=None):
        """
        GET /api/v1/designs/{id}/canonical/
        Retrieve application-owned canonical design JSON format.
        """
        design = self.get_object()
        snapshot = DesignService.generate_canonical_snapshot(design)
        return Response(snapshot, status=status.HTTP_200_OK)


class DesignSurfaceViewSet(viewsets.ModelViewSet):
    queryset = DesignSurface.objects.filter(is_active=True)
    serializer_class = DesignSurfaceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return DesignSurface.objects.none()
        if user.is_staff or user.is_superuser:
            return self.queryset
        return self.queryset.filter(design__owner=user)

    @action(detail=True, methods=['post'], url_path='layers')
    def add_layer(self, request, pk=None):
        """
        POST /api/v1/design-surfaces/{id}/layers/
        Adds a new layer to a design surface.
        """
        surface = self.get_object()
        serializer = CreateLayerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            layer = DesignService.add_layer(surface, serializer.validated_data)
            return Response(DesignLayerSerializer(layer).data, status=status.HTTP_201_CREATED)
        except ValidationError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)


class DesignLayerViewSet(viewsets.ModelViewSet):
    queryset = DesignLayer.objects.filter(is_active=True)
    serializer_class = DesignLayerSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return DesignLayer.objects.none()
        if user.is_staff or user.is_superuser:
            return self.queryset
        return self.queryset.filter(surface__design__owner=user)

    def update(self, request, *args, **kwargs):
        layer = self.get_object()
        serializer = self.get_serializer(layer, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
