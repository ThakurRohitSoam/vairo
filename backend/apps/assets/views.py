import os
from pathlib import Path
from PIL import Image
from django.conf import settings
from rest_framework import status, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from apps.assets.models import Asset, AssetStatus, AssetType, AccessScope
from apps.assets.storage import storage_service
from apps.assets.serializers import (
    AssetSerializer,
    UploadUrlRequestSerializer,
    ConfirmUploadSerializer
)


class AssetViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing assets, requesting presigned upload URLs,
    confirming uploads, and soft-deleting objects.
    """
    queryset = Asset.objects.filter(is_active=True).exclude(status=AssetStatus.DELETED)
    serializer_class = AssetSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return Asset.objects.none()
        if user.is_staff or user.is_superuser:
            return self.queryset
        # Return private assets owned by user + public assets
        return self.queryset.filter(
            models_q_filter(user)
        )

    def retrieve(self, request, *args, **kwargs):
        asset = self.get_object()
        if not asset.is_accessible_by(request.user):
            return Response(
                {"detail": "You do not have permission to access this private asset."},
                status=status.HTTP_403_FORBIDDEN
            )
        serializer = self.get_serializer(asset)
        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        asset = self.get_object()
        if not (request.user.is_staff or asset.owner_id == request.user.id):
            return Response(
                {"detail": "You do not have permission to delete this asset."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Soft delete & mark status DELETED
        asset.status = AssetStatus.DELETED
        asset.is_active = False
        asset.save(update_fields=['status', 'is_active', 'updated_at'])
        
        # Delete object from storage asynchronously or directly
        storage_service.delete_object(asset.storage_key)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=['post'], url_path='upload-url')
    def request_upload_url(self, request):
        """
        Generates a presigned signed upload URL or direct upload target.
        POST /api/v1/assets/upload-url/
        """
        serializer = UploadUrlRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        filename = data['original_filename']
        ext = filename.split('.')[-1].lower() if '.' in filename else ''
        storage_key = storage_service.generate_storage_key(
            asset_type=data['asset_type'],
            owner_id=request.user.id,
            filename=filename
        )

        asset = Asset.objects.create(
            owner=request.user,
            asset_type=data['asset_type'],
            original_filename=filename,
            storage_key=storage_key,
            mime_type=data['mime_type'],
            file_extension=ext,
            file_size=data['file_size'],
            access_scope=data['access_scope'],
            status=AssetStatus.UPLOADING,
            metadata={'client_requested_mime': data['mime_type']}
        )

        upload_info = storage_service.create_upload_url(
            storage_key=storage_key,
            content_type=data['mime_type']
        )

        return Response({
            'asset_id': str(asset.id),
            'upload_url': upload_info['upload_url'],
            'method': upload_info['method'],
            'headers': upload_info['headers'],
            'storage_key': storage_key,
            'bucket': upload_info['bucket'],
            'asset': AssetSerializer(asset).data
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], url_path='confirm-upload')
    def confirm_upload(self, request):
        """
        Confirms upload completion and triggers dimension extraction / processing.
        POST /api/v1/assets/confirm-upload/
        """
        serializer = ConfirmUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            asset = Asset.objects.get(id=data['asset_id'], is_active=True)
        except Asset.DoesNotExist:
            return Response({"detail": "Asset not found."}, status=status.HTTP_404_NOT_FOUND)

        if not (request.user.is_staff or asset.owner_id == request.user.id):
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)

        # Update metadata & status
        if 'file_size' in data and data['file_size']:
            asset.file_size = data['file_size']
        if 'width' in data and data['width']:
            asset.width = data['width']
        if 'height' in data and data['height']:
            asset.height = data['height']
        if 'checksum' in data and data['checksum']:
            asset.checksum = data['checksum']

        # Extract dimensions locally if file exists in media root
        local_path = Path(settings.MEDIA_ROOT) / asset.storage_key
        if local_path.exists() and not (asset.width and asset.height):
            try:
                with Image.open(local_path) as img:
                    asset.width, asset.height = img.size
                    asset.mime_type = Image.MIME.get(img.format, asset.mime_type)
            except Exception:
                pass

        asset.status = AssetStatus.READY
        asset.save()

        return Response(AssetSerializer(asset).data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'], url_path='direct-upload')
    def direct_upload(self, request):
        """
        Direct multipart file upload endpoint for fallback & local development.
        POST /api/v1/assets/direct-upload/
        """
        file_obj = request.FILES.get('file')
        if not file_obj:
            return Response({"detail": "No file provided in form field 'file'."}, status=status.HTTP_400_BAD_REQUEST)

        filename = file_obj.name
        ext = filename.split('.')[-1].lower() if '.' in filename else ''
        asset_type = request.data.get('asset_type', AssetType.CUSTOMER_UPLOAD)
        access_scope = request.data.get('access_scope', AccessScope.PRIVATE)
        key_override = request.query_params.get('key')

        storage_key = key_override or storage_service.generate_storage_key(
            asset_type=asset_type,
            owner_id=request.user.id if request.user.is_authenticated else None,
            filename=filename
        )

        # Read content and save
        content = file_obj.read()
        storage_service.save_bytes(storage_key, content, content_type=file_obj.content_type or 'image/png')

        width, height = None, None
        try:
            from io import BytesIO
            with Image.open(BytesIO(content)) as img:
                width, height = img.size
        except Exception:
            pass

        asset = Asset.objects.create(
            owner=request.user if request.user.is_authenticated else None,
            asset_type=asset_type,
            original_filename=filename,
            storage_key=storage_key,
            mime_type=file_obj.content_type or 'image/png',
            file_extension=ext,
            file_size=len(content),
            width=width,
            height=height,
            access_scope=access_scope,
            status=AssetStatus.READY
        )

        return Response(AssetSerializer(asset).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='process')
    def process_asset(self, request, pk=None):
        """
        POST /api/v1/assets/{id}/process/
        Trigger derivative asset generation (thumbnail, preview).
        """
        asset = self.get_object()
        if not asset.is_accessible_by(request.user):
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)

        is_testing = getattr(settings, 'TESTING', False) or getattr(settings, 'CELERY_TASK_ALWAYS_EAGER', False)
        from apps.assets.tasks import generate_asset_derivatives_task
        if is_testing:
            generate_asset_derivatives_task(str(asset.id))
        else:
            generate_asset_derivatives_task.delay(str(asset.id))

        return Response({
            "message": "Asset derivative processing task enqueued.",
            "asset_id": str(asset.id),
            "status": asset.status
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='analyze-print')
    def analyze_print_quality(self, request, pk=None):
        """
        POST /api/v1/assets/{id}/analyze-print/
        Run physical print quality audit (resolution, DPI, transparency, safe-area).
        """
        asset = self.get_object()
        if not asset.is_accessible_by(request.user):
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)

        printable_area = None
        pa_id = request.data.get('printable_area_id')
        if pa_id:
            from apps.templates_engine.models import PrintableArea
            printable_area = PrintableArea.objects.filter(id=pa_id).first()

        from apps.assets.analyzer import PrintQualityAnalyzer
        report = PrintQualityAnalyzer.analyze_asset(asset, target_printable_area=printable_area)
        
        # Save audit report to asset metadata
        asset.metadata['latest_print_audit'] = report
        asset.save(update_fields=['metadata'])

        return Response(report, status=status.HTTP_200_OK)

    @action(detail=True, methods=['get'], url_path='processing-status')
    def processing_status(self, request, pk=None):
        """
        GET /api/v1/assets/{id}/processing-status/
        Get derivative assets and status.
        """
        asset = self.get_object()
        derivatives = asset.derivatives.all()
        return Response({
            "asset_id": str(asset.id),
            "status": asset.status,
            "derivatives": AssetSerializer(derivatives, many=True).data
        }, status=status.HTTP_200_OK)


def models_q_filter(user):
    from django.db.models import Q
    return Q(access_scope=AccessScope.PUBLIC) | Q(owner=user)
