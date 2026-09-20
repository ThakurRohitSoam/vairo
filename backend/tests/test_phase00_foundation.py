from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status


class FoundationHealthTest(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_health_check_endpoint_returns_ok(self):
        """
        Verify GET /api/v1/health/ returns status: ok without authentication.
        """
        url = reverse('health_check')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json(), {
            "status": "ok",
            "service": "backend"
        })
