import os
import uuid
import logging
from pathlib import Path
from django.conf import settings

logger = logging.getLogger(__name__)


class StorageService:
    """
    Unified Storage Service driver for S3/MinIO object storage with local filesystem fallback.
    Prevents scattering boto3/S3 specific code across business logic.
    """

    def __init__(self):
        self.endpoint_url = os.environ.get('STORAGE_ENDPOINT', os.environ.get('MINIO_ENDPOINT', ''))
        self.access_key = os.environ.get('STORAGE_ACCESS_KEY', os.environ.get('AWS_ACCESS_KEY_ID', ''))
        self.secret_key = os.environ.get('STORAGE_SECRET_KEY', os.environ.get('AWS_SECRET_ACCESS_KEY', ''))
        self.bucket_name = os.environ.get('STORAGE_BUCKET', 'vairo-assets')

        self._s3_client = None
        if self.endpoint_url and self.access_key and self.secret_key:
            try:
                import boto3
                from botocore.config import Config
                self._s3_client = boto3.client(
                    's3',
                    endpoint_url=self.endpoint_url,
                    aws_access_key_id=self.access_key,
                    aws_secret_access_key=self.secret_key,
                    config=Config(signature_version='s3v4'),
                    region_name=os.environ.get('AWS_REGION', 'us-east-1')
                )
            except Exception as e:
                logger.warning(f"Could not initialize boto3 S3 client: {e}. Falling back to local media storage.")

    def generate_storage_key(self, asset_type: str, owner_id: str | None, filename: str) -> str:
        """
        Generate a structured, safe storage key.
        Pattern: assets/{asset_type}/{owner_id or 'public'}/{uuid}_{filename}
        """
        owner_part = str(owner_id) if owner_id else 'public'
        clean_filename = Path(filename).name.replace(' ', '_')
        unique_id = uuid.uuid4().hex[:8]
        return f"assets/{asset_type.lower()}/{owner_part}/{unique_id}_{clean_filename}"

    def create_upload_url(self, storage_key: str, content_type: str = 'application/octet-stream', expires_in: int = 3600) -> dict:
        """
        Generate a presigned PUT upload URL or local upload target endpoint.
        """
        if self._s3_client:
            try:
                url = self._s3_client.generate_presigned_url(
                    'put_object',
                    Params={
                        'Bucket': self.bucket_name,
                        'Key': storage_key,
                        'ContentType': content_type
                    },
                    ExpiresIn=expires_in
                )
                return {
                    'upload_url': url,
                    'method': 'PUT',
                    'headers': {'Content-Type': content_type},
                    'storage_key': storage_key,
                    'bucket': self.bucket_name
                }
            except Exception as e:
                logger.error(f"S3 upload URL generation failed: {e}")

        # Local media fallback
        app_url = os.environ.get('APP_URL', 'http://127.0.0.1:8000')
        upload_endpoint = f"{app_url.rstrip('/')}/api/v1/assets/direct-upload/?key={storage_key}"
        return {
            'upload_url': upload_endpoint,
            'method': 'POST',
            'headers': {},
            'storage_key': storage_key,
            'bucket': 'local-media'
        }

    def create_download_url(self, storage_key: str, expires_in: int = 3600) -> str:
        """
        Generate a presigned GET download URL or local media URL.
        """
        if not storage_key:
            return ""

        if storage_key.startswith('http://') or storage_key.startswith('https://'):
            return storage_key

        if self._s3_client:
            try:
                return self._s3_client.generate_presigned_url(
                    'get_object',
                    Params={
                        'Bucket': self.bucket_name,
                        'Key': storage_key
                    },
                    ExpiresIn=expires_in
                )
            except Exception as e:
                logger.error(f"S3 download URL generation failed: {e}")

        # Local filesystem media URL
        media_url = getattr(settings, 'MEDIA_URL', '/media/')
        return f"{media_url.rstrip('/')}/{storage_key.lstrip('/')}"

    def delete_object(self, storage_key: str) -> bool:
        """Delete an object from storage."""
        if not storage_key:
            return True

        if self._s3_client:
            try:
                self._s3_client.delete_object(Bucket=self.bucket_name, Key=storage_key)
                return True
            except Exception as e:
                logger.error(f"Failed to delete S3 object {storage_key}: {e}")
                return False

        # Local filesystem deletion
        file_path = Path(settings.MEDIA_ROOT) / storage_key
        if file_path.exists():
            try:
                file_path.unlink()
                return True
            except Exception as e:
                logger.error(f"Failed to delete local file {file_path}: {e}")
                return False
        return True

    def object_exists(self, storage_key: str) -> bool:
        """Check if an object exists in storage."""
        if not storage_key:
            return False

        if self._s3_client:
            try:
                self._s3_client.head_object(Bucket=self.bucket_name, Key=storage_key)
                return True
            except Exception:
                return False

        file_path = Path(settings.MEDIA_ROOT) / storage_key
        return file_path.exists()

    def save_bytes(self, storage_key: str, content: bytes, content_type: str = 'application/octet-stream') -> str:
        """
        Directly save raw bytes to object storage or local filesystem.
        """
        if self._s3_client:
            try:
                self._s3_client.put_object(
                    Bucket=self.bucket_name,
                    Key=storage_key,
                    Body=content,
                    ContentType=content_type
                )
                return storage_key
            except Exception as e:
                logger.error(f"Failed to write bytes to S3: {e}")

        file_path = Path(settings.MEDIA_ROOT) / storage_key
        file_path.parent.mkdir(parents=True, exist_ok=True)
        with open(file_path, 'wb') as f:
            f.write(content)
        return storage_key

    def get_bytes(self, storage_key: str) -> bytes | None:
        """
        Retrieve raw bytes from S3/MinIO or local filesystem media root.
        """
        if not storage_key:
            return None

        if self._s3_client:
            try:
                response = self._s3_client.get_object(Bucket=self.bucket_name, Key=storage_key)
                return response['Body'].read()
            except Exception as e:
                logger.error(f"Failed to read bytes from S3: {e}")

        file_path = Path(settings.MEDIA_ROOT) / storage_key
        if file_path.exists():
            try:
                with open(file_path, 'rb') as f:
                    return f.read()
            except Exception as e:
                logger.error(f"Failed to read local file {file_path}: {e}")
        return None


# Singleton instance
storage_service = StorageService()
