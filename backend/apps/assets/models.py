from django.db import models
from django.conf import settings
from common.models import TimeStampedUUIDModel


class AssetType(models.TextChoices):
    CUSTOMER_UPLOAD = 'CUSTOMER_UPLOAD', 'Customer Upload'
    LOGO = 'LOGO', 'Logo'
    ARTWORK = 'ARTWORK', 'Artwork'
    SVG = 'SVG', 'SVG'
    FONT = 'FONT', 'Font'
    AI_OUTPUT = 'AI_OUTPUT', 'AI Output'
    MOCKUP = 'MOCKUP', 'Mockup'
    THREE_D_MODEL = 'THREE_D_MODEL', '3D Model'
    PRODUCTION_FILE = 'PRODUCTION_FILE', 'Production File'
    THUMBNAIL = 'THUMBNAIL', 'Thumbnail'
    PROCESSED_IMAGE = 'PROCESSED_IMAGE', 'Processed Image'


class AssetStatus(models.TextChoices):
    UPLOADING = 'UPLOADING', 'Uploading'
    UPLOADED = 'UPLOADED', 'Uploaded'
    PROCESSING = 'PROCESSING', 'Processing'
    READY = 'READY', 'Ready'
    FAILED = 'FAILED', 'Failed'
    DELETED = 'DELETED', 'Deleted'


class AccessScope(models.TextChoices):
    PRIVATE = 'PRIVATE', 'Private'
    PUBLIC = 'PUBLIC', 'Public'
    INTERNAL = 'INTERNAL', 'Internal'


class Asset(TimeStampedUUIDModel):
    """
    Asset model representing binary resources (images, SVGs, fonts, 3D models)
    stored in S3/MinIO object storage.
    """
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='assets',
        null=True,
        blank=True,
        help_text="User who owns this asset. Null for system default assets."
    )
    asset_type = models.CharField(
        max_length=32,
        choices=AssetType.choices,
        default=AssetType.CUSTOMER_UPLOAD,
        db_index=True
    )
    original_filename = models.CharField(
        max_length=255,
        help_text="Original uploaded filename."
    )
    storage_key = models.CharField(
        max_length=512,
        db_index=True,
        help_text="Object storage key/path."
    )
    storage_bucket = models.CharField(
        max_length=128,
        blank=True,
        default='',
        help_text="Name of the S3/MinIO bucket."
    )
    mime_type = models.CharField(
        max_length=128,
        default='application/octet-stream'
    )
    file_extension = models.CharField(
        max_length=32,
        blank=True,
        default=''
    )
    file_size = models.BigIntegerField(
        default=0,
        help_text="File size in bytes."
    )
    width = models.IntegerField(
        null=True,
        blank=True,
        help_text="Pixel width (for images)."
    )
    height = models.IntegerField(
        null=True,
        blank=True,
        help_text="Pixel height (for images)."
    )
    checksum = models.CharField(
        max_length=64,
        blank=True,
        default='',
        help_text="SHA-256 or MD5 checksum."
    )
    status = models.CharField(
        max_length=32,
        choices=AssetStatus.choices,
        default=AssetStatus.UPLOADING,
        db_index=True
    )
    access_scope = models.CharField(
        max_length=32,
        choices=AccessScope.choices,
        default=AccessScope.PRIVATE,
        db_index=True
    )
    parent_asset = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='derivatives',
        help_text="Original asset from which this derivative was generated. Original assets are never overwritten."
    )
    metadata = models.JSONField(
        default=dict,
        blank=True,
        help_text="Flexible metadata (DPI, print quality evaluation, AI parameters, colors)."
    )

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['owner', 'status']),
            models.Index(fields=['asset_type', 'access_scope']),
        ]

    def __str__(self):
        return f"{self.original_filename} ({self.asset_type}) - {self.status}"

    def is_accessible_by(self, user):
        """Check if user can view/access this asset."""
        if self.access_scope == AccessScope.PUBLIC:
            return True
        if user and user.is_authenticated:
            if user.is_staff or user.is_superuser:
                return True
            return self.owner_id == user.id
        return False
