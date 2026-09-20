from rest_framework import serializers
from apps.assets.models import Asset, AssetType, AssetStatus, AccessScope
from apps.assets.storage import storage_service

# Supported MIME types and max size validation
ALLOWED_MIME_TYPES = {
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'image/svg+xml', 'font/ttf', 'font/woff', 'font/woff2',
    'application/pdf', 'model/gltf-binary', 'model/gltf+json'
}

MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024  # 50 MB


class AssetSerializer(serializers.ModelSerializer):
    download_url = serializers.SerializerMethodField()
    derivatives_count = serializers.SerializerMethodField()
    owner_email = serializers.ReadOnlyField(source='owner.email')

    class Meta:
        model = Asset
        fields = [
            'id', 'owner', 'owner_email', 'asset_type', 'original_filename',
            'storage_key', 'storage_bucket', 'mime_type', 'file_extension',
            'file_size', 'width', 'height', 'checksum', 'status',
            'access_scope', 'parent_asset', 'metadata', 'download_url',
            'derivatives_count', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'owner', 'storage_key', 'storage_bucket', 'checksum',
            'status', 'created_at', 'updated_at'
        ]

    def get_download_url(self, obj) -> str:
        return storage_service.create_download_url(obj.storage_key)

    def get_derivatives_count(self, obj) -> int:
        return obj.derivatives.count()


class UploadUrlRequestSerializer(serializers.Serializer):
    original_filename = serializers.CharField(max_length=255)
    asset_type = serializers.ChoiceField(choices=AssetType.choices, default=AssetType.CUSTOMER_UPLOAD)
    mime_type = serializers.CharField(max_length=128, default='image/png')
    file_size = serializers.IntegerField(min_value=1, max_value=MAX_FILE_SIZE_BYTES)
    access_scope = serializers.ChoiceField(choices=AccessScope.choices, default=AccessScope.PRIVATE)

    def validate_mime_type(self, value):
        if value and value.lower() not in ALLOWED_MIME_TYPES:
            raise serializers.ValidationError(
                f"Unsupported file type '{value}'. Allowed formats include JPEG, PNG, WEBP, SVG, PDF, TTF, WOFF."
            )
        return value.lower()

    def validate_original_filename(self, value):
        ext = value.split('.')[-1].lower() if '.' in value else ''
        forbidden = {'exe', 'bat', 'cmd', 'sh', 'php', 'js', 'py', 'dll', 'so'}
        if ext in forbidden:
            raise serializers.ValidationError(f"File extension '.{ext}' is strictly forbidden for security reasons.")
        return value


class ConfirmUploadSerializer(serializers.Serializer):
    asset_id = serializers.UUIDField()
    file_size = serializers.IntegerField(required=False, min_value=0)
    width = serializers.IntegerField(required=False, min_value=1)
    height = serializers.IntegerField(required=False, min_value=1)
    mime_type = serializers.CharField(required=False, max_length=128)
    checksum = serializers.CharField(required=False, max_length=64, allow_blank=True)
