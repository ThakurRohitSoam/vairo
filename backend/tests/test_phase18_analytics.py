from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class AnalyticsSystemTests(APITestCase):

    def setUp(self):
        self.customer = User.objects.create_user(
            email='customer_analytics@vairo.ai',
            username='customer_analytics',
            password='Password123!'
        )
        self.staff_user = User.objects.create_user(
            email='admin_analytics@vairo.ai',
            username='admin_analytics',
            password='Password123!',
            is_staff=True
        )

    def test_analytics_permission_denied_for_customer(self):
        self.client.force_authenticate(user=self.customer)
        endpoints = [
            '/api/v1/admin/analytics/overview/',
            '/api/v1/admin/analytics/orders/',
            '/api/v1/admin/analytics/revenue/',
            '/api/v1/admin/analytics/products/',
            '/api/v1/admin/analytics/ai/',
            '/api/v1/admin/analytics/production/',
        ]
        for url in endpoints:
            response = self.client.get(url)
            self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_analytics_allowed_for_staff(self):
        self.client.force_authenticate(user=self.staff_user)
        endpoints = [
            '/api/v1/admin/analytics/overview/',
            '/api/v1/admin/analytics/orders/',
            '/api/v1/admin/analytics/revenue/',
            '/api/v1/admin/analytics/products/',
            '/api/v1/admin/analytics/ai/',
            '/api/v1/admin/analytics/production/',
        ]
        for url in endpoints:
            response = self.client.get(url)
            self.assertEqual(response.status_code, status.HTTP_200_OK)
            self.assertTrue(isinstance(response.data, dict))
