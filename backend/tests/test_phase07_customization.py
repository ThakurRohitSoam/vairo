from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.catalog.models import Category, Product
from apps.templates_engine.models import ProductTemplate, PrintableArea
from apps.assets.models import Asset, AssetType, AssetStatus, AccessScope
from apps.customization.models import Design, DesignSurface, DesignLayer, DesignStatus
from apps.customization.services import DesignService

User = get_user_model()


class CustomizationEngineTests(APITestCase):

    def setUp(self):
        self.user_a = User.objects.create_user(
            email='user_a_custom@vairo.ai',
            username='user_a_custom',
            password='Password123!'
        )
        self.user_b = User.objects.create_user(
            email='user_b_custom@vairo.ai',
            username='user_b_custom',
            password='Password123!'
        )

        # Category and Product
        self.category = Category.objects.create(name='Apparel', slug='apparel')
        self.product = Product.objects.create(
            name='Custom T-Shirt',
            slug='custom-t-shirt',
            category=self.category,
            base_price=25.00
        )

        # Template and Printable Areas
        self.template = ProductTemplate.objects.create(
            product=self.product,
            name='T-Shirt Standard Template'
        )
        self.front_pa = PrintableArea.objects.create(
            template=self.template,
            name='Front Surface',
            surface_identifier='front',
            width=3600,
            height=4800,
            safe_area={'x': 300, 'y': 400, 'width': 3000, 'height': 4000}
        )

        # Assets
        self.asset_a = Asset.objects.create(
            owner=self.user_a,
            asset_type=AssetType.CUSTOMER_UPLOAD,
            original_filename='graphic.png',
            storage_key='assets/graphic.png',
            access_scope=AccessScope.PRIVATE,
            status=AssetStatus.READY
        )

    def test_design_creation_and_surface_initialization(self):
        self.client.force_authenticate(user=self.user_a)
        payload = {
            'name': 'My Dragon T-Shirt',
            'product_id': str(self.product.id),
            'template_id': str(self.template.id)
        }
        response = self.client.post('/api/v1/designs/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'My Dragon T-Shirt')

        design = Design.objects.get(id=response.data['id'])
        self.assertEqual(design.owner, self.user_a)
        self.assertEqual(design.surfaces.count(), 1)
        surface = design.surfaces.first()
        self.assertEqual(surface.surface_identifier, 'front')

    def test_add_layer_with_normalized_coordinates(self):
        self.client.force_authenticate(user=self.user_a)
        design = DesignService.create_design(
            user=self.user_a,
            name='Custom Graphic',
            product_id=self.product.id,
            template_id=self.template.id
        )
        surface = design.surfaces.first()

        layer_payload = {
            'layer_type': 'IMAGE',
            'asset_id': str(self.asset_a.id),
            'name': 'Chest Logo',
            'x': 0.25,
            'y': 0.30,
            'width': 0.40,
            'height': 0.35,
            'rotation': 15.0,
            'opacity': 0.9,
            'z_index': 1
        }

        response = self.client.post(f'/api/v1/design-surfaces/{surface.id}/layers/', layer_payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['x'], 0.25)
        self.assertEqual(response.data['y'], 0.30)
        self.assertEqual(response.data['rotation'], 15.0)

    def test_invalid_normalized_coordinates_rejected(self):
        self.client.force_authenticate(user=self.user_a)
        design = DesignService.create_design(
            user=self.user_a,
            name='Invalid Bounds Test',
            template_id=self.template.id
        )
        surface = design.surfaces.first()

        # x > 1.0 is invalid
        invalid_payload = {
            'layer_type': 'IMAGE',
            'x': 1.5,
            'y': 0.30,
            'width': 0.40,
            'height': 0.35
        }
        response = self.client.post(f'/api/v1/design-surfaces/{surface.id}/layers/', invalid_payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_canonical_json_snapshot(self):
        self.client.force_authenticate(user=self.user_a)
        design = DesignService.create_design(
            user=self.user_a,
            name='Canonical Test',
            template_id=self.template.id
        )
        surface = design.surfaces.first()
        DesignService.add_layer(surface, {
            'layer_type': 'TEXT',
            'name': 'Heading Text',
            'x': 0.1,
            'y': 0.1,
            'width': 0.8,
            'height': 0.1,
            'data': {'text': 'CUSTOM CRAFT', 'font_family': 'Inter'}
        })

        response = self.client.get(f'/api/v1/designs/{design.id}/canonical/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['design_id'], str(design.id))
        self.assertEqual(len(response.data['surfaces']), 1)
        self.assertEqual(response.data['surfaces'][0]['layers'][0]['data']['text'], 'CUSTOM CRAFT')

    def test_version_control_and_restoration(self):
        self.client.force_authenticate(user=self.user_a)
        design = DesignService.create_design(
            user=self.user_a,
            name='Version Test v1',
            template_id=self.template.id
        )

        # Trigger version snapshot
        response = self.client.post(f'/api/v1/designs/{design.id}/versions/')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['version_number'], 2)

        # Restore version 1
        restore_res = self.client.post(f'/api/v1/designs/{design.id}/versions/1/restore/')
        self.assertEqual(restore_res.status_code, status.HTTP_200_OK)

    def test_design_ownership_isolation(self):
        # User A creates a design
        design_a = DesignService.create_design(
            user=self.user_a,
            name='User A Secret Design',
            template_id=self.template.id
        )

        # User B tries to view User A's design -> Forbidden or Not Found
        self.client.force_authenticate(user=self.user_b)
        response = self.client.get(f'/api/v1/designs/{design_a.id}/')
        self.assertIn(response.status_code, [status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND])

        # User B tries to add a layer to User A's design surface -> Forbidden or Not Found
        surface_a = design_a.surfaces.first()
        layer_res = self.client.post(f'/api/v1/design-surfaces/{surface_a.id}/layers/', {'name': 'Hack'}, format='json')
        self.assertIn(layer_res.status_code, [status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND])
