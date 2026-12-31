"""Idempotently creates the configured S3/MinIO bucket using environment variables."""

import os
import sys
import boto3
from botocore.client import Config
from botocore.exceptions import ClientError


def main() -> int:
    endpoint_url = os.environ.get('STORAGE_ENDPOINT', os.environ.get('MINIO_ENDPOINT', '')).strip() or None
    access_key = os.environ.get('STORAGE_ACCESS_KEY', os.environ.get('AWS_ACCESS_KEY_ID', '')).strip()
    secret_key = os.environ.get('STORAGE_SECRET_KEY', os.environ.get('AWS_SECRET_ACCESS_KEY', '')).strip()
    bucket_name = os.environ.get('STORAGE_BUCKET', '').strip()
    region = os.environ.get('STORAGE_REGION', os.environ.get('AWS_REGION', 'us-east-1')).strip()
    verify_ssl = os.environ.get('STORAGE_VERIFY_SSL', 'True').lower() in ('true', '1', 't')
    addressing_style = os.environ.get('STORAGE_ADDRESSING_STYLE', 'path').strip() or 'path'

    if not access_key or not secret_key or not bucket_name:
        print('Missing STORAGE_ACCESS_KEY, STORAGE_SECRET_KEY, or STORAGE_BUCKET environment variables.')
        return 1

    s3 = boto3.client(
        's3',
        endpoint_url=endpoint_url,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        region_name=region,
        verify=verify_ssl,
        config=Config(signature_version='s3v4', s3={'addressing_style': addressing_style}),
    )

    try:
        s3.head_bucket(Bucket=bucket_name)
        print(f'Bucket "{bucket_name}" already exists.')
    except ClientError as exc:
        code = str(exc.response.get('Error', {}).get('Code', ''))
        if code in ('404', 'NoSuchBucket', 'NotFound'):
            s3.create_bucket(Bucket=bucket_name)
            print(f'Bucket "{bucket_name}" created successfully.')
        else:
            raise
    return 0


if __name__ == '__main__':
    sys.exit(main())
