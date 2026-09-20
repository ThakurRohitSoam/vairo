import io
from PIL import Image
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from apps.assets.models import Asset, AssetType, AssetStatus, AccessScope
from apps.assets.storage import storage_service

User = get_user_model()


class AssetManagementTests(APITestCase):

    def setUp(self):
        self.user_a = User.objects.create_user(
            email='user_a@vairo.ai',
            username='user_a',
            password='Password123!'
        )
        self.user_b = User.objects.create_user(
            email='user_b@vairo.ai',
            username='user_b',
            password='Password123!'
        )
        self.staff_user = User.objects.create_superuser(
            email='staff@vairo.ai',
            username='staff',
            password='Password123!'
        )

    def test_request_upload_url(self):
        self.client.force_authenticate(user=self.user_a)
        payload = {
            'original_filename': 'my_artwork.png',
            'asset_type': 'CUSTOMER_UPLOAD',
            'mime_type': 'image/png',
            'file_size': 1024 * 100,
            'access_scope': 'PRIVATE'
        }
        response = self.client.post('/api/v1/assets/upload-url/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('upload_url', response.data)
        self.assertIn('asset_id', response.data)
        self.assertIn('storage_key', response.data)

        # Check DB record status is UPLOADING
        asset = Asset.objects.get(id=response.data['asset_id'])
        self.assertEqual(asset.owner, self.user_a)
        self.assertEqual(asset.status, AssetStatus.UPLOADING)

    def test_confirm_upload(self):
        self.client.force_authenticate(user=self.user_a)
        asset = Asset.objects.create(
            owner=self.user_a,
            asset_type=AssetType.CUSTOMER_UPLOAD,
            original_filename='design.png',
            storage_key='assets/customer_upload/user_a/design.png',
            status=AssetStatus.UPLOADING
        )
        payload = {
            'asset_id': str(asset.id),
            'width': 1200,
            'height': 1600,
            'file_size': 204800
        }
        response = self.client.post('/api/v1/assets/confirm-upload/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        asset.refresh_from_db()
        self.assertEqual(asset.status, AssetStatus.READY)
        self.assertEqual(asset.width, 1200)
        self.assertEqual(asset.height, 1600)

    def test_direct_upload(self):
        self.client.force_authenticate(user=self.user_a)
        # Create in-memory PNG image
        file_obj = io.BytesIO()
        img = Image.new('RGB', (400, 400), color='red')
        img.save(file_obj, 'png')
        file_obj.seek(0)
        file_obj.name = 'logo.png'

        response = self.client.post(
            '/api/v1/assets/direct-upload/',
            {'file': file_obj, 'asset_type': 'LOGO'},
            format='multipart'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['width'], 400)
        self.assertEqual(response.data['height'], 400)
        self.assertEqual(response.data['status'], AssetStatus.READY)

    def test_invalid_mime_type_rejection(self):
        self.client.force_authenticate(user=self.user_a)
        payload = {
            'original_filename': 'malicious.exe',
            'asset_type': 'CUSTOMER_UPLOAD',
            'mime_type': 'application/x-msdownload',
            'file_size': 1024
        }
        response = self.client.post('/api/v1/assets/upload-url/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_oversized_file_rejection(self):
        self.client.force_authenticate(user=self.user_a)
        payload = {
            'original_filename': 'huge_video.png',
            'asset_type': 'CUSTOMER_UPLOAD',
            'mime_type': 'image/png',
            'file_size': 100 * 1024 * 1024  # 100MB exceeds 50MB limit
        }
        response = self.client.post('/api/v1/assets/upload-url/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_asset_privacy_and_ownership_isolation(self):
        # User A creates a private asset
        asset_a = Asset.objects.create(
            owner=self.user_a,
            asset_type=AssetType.CUSTOMER_UPLOAD,
            original_filename='user_a_private.png',
            storage_key='assets/user_a_private.png',
            access_scope=AccessScope.PRIVATE,
            status=AssetStatus.READY
        )

        # User B tries to view User A's private asset -> 403 Forbidden or 404 Not Found
        self.client.force_authenticate(user=self.user_b)
        response = self.client.get(f'/api/v1/assets/{asset_a.id}/')
        self.assertIn(response.status_code, [status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND])

        # User B tries to delete User A's private asset -> 403 Forbidden or 404 Not Found
        response = self.client.delete(f'/api/v1/assets/{asset_a.id}/')
        self.assertIn(response.status_code, [status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND])

        # Staff can view User A's asset
        self.client.force_authenticate(user=self.staff_user)
        response = self.client.get(f'/api/v1/assets/{asset_a.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_derivative_asset_preserves_original(self):
        original = Asset.objects.create(
            owner=self.user_a,
            asset_type=AssetType.CUSTOMER_UPLOAD,
            original_filename='original.png',
            storage_key='assets/original.png',
            status=AssetStatus.READY
        )
        derivative = Asset.objects.create(
            owner=self.user_a,
            asset_type=AssetType.THUMBNAIL,
            original_filename='original_thumb.png',
            storage_key='assets/original_thumb.png',
            parent_asset=original,
            status=AssetStatus.READY
        )
        self.assertEqual(derivative.parent_asset, original)
        self.assertEqual(original.derivatives.count(), 1)
        self.assertIn(derivative, original.derivatives.all())

    def test_storage_service_abstraction(self):
        key = storage_service.generate_storage_key('CUSTOMER_UPLOAD', self.user_a.id, 'test_sample.png')
        self.assertIn('assets/customer_upload/', key)
        self.assertIn('test_sample.png', key)

        url = storage_service.create_download_url(key)
        self.assertTrue(len(url) > 0)
