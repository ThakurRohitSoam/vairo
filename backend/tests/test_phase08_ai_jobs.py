from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.ai.models import AIModel, AIJob, JobStatus, JobType, AIProviderType
from apps.ai.providers import get_ai_provider

User = get_user_model()


class AIJobInfrastructureTests(APITestCase):

    def setUp(self):
        self.user_a = User.objects.create_user(
            email='user_a_ai@vairo.ai',
            username='user_a_ai',
            password='Password123!'
        )
        self.user_b = User.objects.create_user(
            email='user_b_ai@vairo.ai',
            username='user_b_ai',
            password='Password123!'
        )
        self.ai_model = AIModel.objects.create(
            provider=AIProviderType.MOCK,
            model_identifier='stability-ai/sdxl',
            display_name='SDXL Mock Provider',
            capabilities=['TEXT_TO_IMAGE']
        )

    def test_ai_job_creation_and_execution(self):
        self.client.force_authenticate(user=self.user_a)
        payload = {
            'job_type': 'TEXT_TO_IMAGE',
            'model_id': str(self.ai_model.id),
            'parameters': {'prompt': 'Minimalist Japanese Dragon', 'style': 'Ink'}
        }
        response = self.client.post('/api/v1/ai/jobs/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        job = AIJob.objects.get(id=response.data['id'])
        self.assertEqual(job.status, JobStatus.COMPLETED)
        self.assertEqual(job.progress_percent, 100)
        self.assertEqual(job.output_assets.count(), 1)
        self.assertIsNotNone(job.completed_at)

    def test_ai_job_cancellation(self):
        self.client.force_authenticate(user=self.user_a)
        job = AIJob.objects.create(
            user=self.user_a,
            job_type=JobType.TEXT_TO_IMAGE,
            status=JobStatus.QUEUED
        )
        response = self.client.post(f'/api/v1/ai/jobs/{job.id}/cancel/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        job.refresh_from_db()
        self.assertEqual(job.status, JobStatus.CANCELLED)

    def test_ai_models_listing(self):
        response = self.client.get('/api/v1/ai/models/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(len(response.data) >= 1)

    def test_provider_abstraction_mock_execution(self):
        provider = get_ai_provider('MOCK')
        assets = provider.generate_image('Futuristic Cyberpunk Hoodie', {'width': 512, 'height': 512}, user=self.user_a)
        self.assertEqual(len(assets), 1)
        self.assertEqual(assets[0].width, 512)
        self.assertEqual(assets[0].height, 512)

    def test_ai_job_ownership_isolation(self):
        job_a = AIJob.objects.create(
            user=self.user_a,
            job_type=JobType.TEXT_TO_IMAGE,
            status=JobStatus.COMPLETED
        )
        self.client.force_authenticate(user=self.user_b)
        response = self.client.get(f'/api/v1/ai/jobs/{job_a.id}/')
        self.assertIn(response.status_code, [status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND])
