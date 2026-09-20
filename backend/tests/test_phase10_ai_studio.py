from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.catalog.models import Category, Product
from apps.templates_engine.models import ProductTemplate, PrintableArea
from apps.customization.models import Design, DesignStatus
from apps.customization.services import DesignService
from apps.ai.models import AIGeneration, AIJob, JobStatus, JobType

User = get_user_model()


class AIDesignStudioTests(APITestCase):

    def setUp(self):
        self.user_a = User.objects.create_user(
            email='user_a_studio@vairo.ai',
            username='user_a_studio',
            password='Password123!'
        )
        self.user_b = User.objects.create_user(
            email='user_b_studio@vairo.ai',
            username='user_b_studio',
            password='Password123!'
        )

        # Setup Product & Template for add-to-design tests
        self.category = Category.objects.create(name='Hoodies', slug='hoodies')
        self.product = Product.objects.create(
            name='Custom Oversized Hoodie',
            slug='custom-oversized-hoodie',
            category=self.category,
            base_price=45.00
        )
        self.template = ProductTemplate.objects.create(
            product=self.product,
            name='Hoodie Template'
        )
        self.pa_front = PrintableArea.objects.create(
            template=self.template,
            name='Front Chest',
            surface_identifier='front',
            width=3600,
            height=4800,
            safe_area={'x': 300, 'y': 400, 'width': 3000, 'height': 4000}
        )

    def test_create_ai_generation(self):
        self.client.force_authenticate(user=self.user_a)
        payload = {
            'prompt': 'Minimalist Japanese wave art for oversized hoodie',
            'style': 'uikyo-e',
            'aspect_ratio': '1:1'
        }
        response = self.client.post('/api/v1/ai/generations/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['prompt'], payload['prompt'])

        gen = AIGeneration.objects.get(id=response.data['id'])
        self.assertEqual(gen.user, self.user_a)
        self.assertIsNotNone(gen.output_asset)

    def test_create_generation_variation(self):
        self.client.force_authenticate(user=self.user_a)
        gen = AIGeneration.objects.create(
            user=self.user_a,
            prompt='Cyberpunk city street neon',
            style='cyberpunk'
        )
        response = self.client.post(f'/api/v1/ai/generations/{gen.id}/variations/')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        variation = AIGeneration.objects.get(id=response.data['id'])
        self.assertEqual(variation.parent_generation, gen)

    def test_add_generation_output_to_design_layer(self):
        self.client.force_authenticate(user=self.user_a)
        # Create design project
        design = DesignService.create_design(
            user=self.user_a,
            name='Hoodie Project',
            product_id=self.product.id,
            template_id=self.template.id
        )

        # Create AI generation
        gen_payload = {'prompt': 'Golden Eagle Artwork', 'style': 'sketch'}
        gen_res = self.client.post('/api/v1/ai/generations/', gen_payload, format='json')
        gen_id = gen_res.data['id']

        # Add to design
        add_payload = {
            'design_id': str(design.id),
            'surface_identifier': 'front',
            'x': 0.2,
            'y': 0.25,
            'width': 0.6,
            'height': 0.5
        }
        response = self.client.post(f'/api/v1/ai/generations/{gen_id}/add-to-design/', add_payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        design.refresh_from_db()
        surface = design.surfaces.first()
        self.assertEqual(surface.layers.count(), 1)
        layer = surface.layers.first()
        self.assertEqual(layer.layer_type, 'AI_ARTWORK')
        self.assertEqual(layer.x, 0.2)
        self.assertEqual(layer.width, 0.6)

    def test_ai_generation_ownership_isolation(self):
        gen_a = AIGeneration.objects.create(
            user=self.user_a,
            prompt='User A private prompt'
        )
        self.client.force_authenticate(user=self.user_b)
        response = self.client.get(f'/api/v1/ai/generations/{gen_a.id}/')
        self.assertIn(response.status_code, [status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND])
