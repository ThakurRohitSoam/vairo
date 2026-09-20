import io
from PIL import Image
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.assets.models import Asset, AssetType, AssetStatus, AccessScope
from apps.assets.storage import storage_service
from apps.assets.analyzer import PrintQualityAnalyzer
from apps.ai.providers import get_ai_provider

User = get_user_model()


class ImageProcessingAndPrintAnalysisTests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            email='proc_user@vairo.ai',
            username='proc_user',
            password='Password123!'
        )

        # Create a sample image asset (4000x4000 high-res PNG)
        file_obj = io.BytesIO()
        img = Image.new('RGBA', (4000, 4000), color=(255, 0, 0, 255))
        img.save(file_obj, 'PNG')
        content = file_obj.getvalue()

        key = storage_service.generate_storage_key('CUSTOMER_UPLOAD', self.user.id, 'high_res_artwork.png')
        storage_service.save_bytes(key, content, 'image/png')

        self.asset = Asset.objects.create(
            owner=self.user,
            asset_type=AssetType.CUSTOMER_UPLOAD,
            original_filename='high_res_artwork.png',
            storage_key=key,
            mime_type='image/png',
            file_extension='png',
            file_size=len(content),
            width=4000,
            height=4000,
            access_scope=AccessScope.PRIVATE,
            status=AssetStatus.READY
        )

    def test_print_quality_analyzer_high_res(self):
        report = PrintQualityAnalyzer.analyze_asset(self.asset)
        self.assertTrue(report['is_print_ready'])
        self.assertEqual(report['score'], 100)
        self.assertGreaterEqual(report['estimated_dpi'], 250)

    def test_print_quality_analyzer_low_res_warning(self):
        low_res_asset = Asset.objects.create(
            owner=self.user,
            asset_type=AssetType.CUSTOMER_UPLOAD,
            original_filename='tiny.png',
            storage_key='assets/tiny.png',
            mime_type='image/png',
            width=400,
            height=400,
            status=AssetStatus.READY
        )
        report = PrintQualityAnalyzer.analyze_asset(low_res_asset)
        self.assertFalse(report['is_print_ready'])
        self.assertTrue(len(report['warnings']) > 0)
        self.assertLess(report['estimated_dpi'], 150)

    def test_analyze_print_api_endpoint(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(f'/api/v1/assets/{self.asset.id}/analyze-print/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('is_print_ready', response.data)
        self.assertIn('estimated_dpi', response.data)

        self.asset.refresh_from_db()
        self.assertIn('latest_print_audit', self.asset.metadata)

    def test_process_derivatives_api_endpoint(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(f'/api/v1/assets/{self.asset.id}/process/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # Check thumbnail derivative created
        derivatives = self.asset.derivatives.all()
        self.assertTrue(derivatives.count() >= 1)
        thumb = derivatives.first()
        self.assertEqual(thumb.asset_type, AssetType.THUMBNAIL)
        self.assertEqual(thumb.parent_asset, self.asset)

    def test_background_removal_preserves_original(self):
        provider = get_ai_provider('MOCK')
        bg_removed = provider.remove_background(self.asset, {}, user=self.user)
        self.assertEqual(bg_removed.parent_asset, self.asset)
        self.assertEqual(bg_removed.mime_type, 'image/png')
        self.assertEqual(self.asset.status, AssetStatus.READY)  # Original unchanged
