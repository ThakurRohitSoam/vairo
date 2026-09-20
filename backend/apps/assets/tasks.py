import io
import logging
from pathlib import Path
from PIL import Image
from celery import shared_task
from django.conf import settings
from apps.assets.models import Asset, AssetType, AssetStatus, AccessScope
from apps.assets.storage import storage_service

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=2)
def generate_asset_derivatives_task(self, asset_id: str):
    """
    Generates thumbnail and preview derivatives for an asset.
    Preserves original customer upload by creating separate derivative Asset records.
    """
    try:
        original = Asset.objects.get(id=asset_id)
    except Asset.DoesNotExist:
        logger.error(f"Asset '{asset_id}' not found for derivative generation.")
        return

    # Fetch image content via StorageService driver
    content = storage_service.get_bytes(original.storage_key)
    if not content:
        logger.info(f"Binary content for asset '{asset_id}' not found in storage. Skipping thumbnail generation.")
        return

    try:
        with Image.open(io.BytesIO(content)) as img:
            # 1. Generate Thumbnail (max 300x300)
            thumb_img = img.copy()
            thumb_img.thumbnail((300, 300), Image.Resampling.LANCZOS)
            thumb_buffer = io.BytesIO()
            thumb_img.save(thumb_buffer, format='PNG')
            thumb_bytes = thumb_buffer.getvalue()

            thumb_filename = f"thumb_{original.original_filename.split('.')[0]}.png"
            thumb_key = storage_service.generate_storage_key(
                asset_type=AssetType.THUMBNAIL,
                owner_id=original.owner_id,
                filename=thumb_filename
            )
            storage_service.save_bytes(thumb_key, thumb_bytes, content_type='image/png')

            Asset.objects.create(
                owner=original.owner,
                asset_type=AssetType.THUMBNAIL,
                original_filename=thumb_filename,
                storage_key=thumb_key,
                mime_type='image/png',
                file_extension='png',
                file_size=len(thumb_bytes),
                width=thumb_img.width,
                height=thumb_img.height,
                access_scope=original.access_scope,
                parent_asset=original,
                status=AssetStatus.READY,
                metadata={'derivative_type': 'thumbnail'}
            )

            logger.info(f"Generated thumbnail derivative for asset '{asset_id}'.")

    except Exception as exc:
        logger.error(f"Error generating derivatives for asset '{asset_id}': {exc}")
