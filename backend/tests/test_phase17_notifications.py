from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.notifications.models import Notification, NotificationType
from apps.notifications.services import NotificationService

User = get_user_model()


class NotificationSystemTests(APITestCase):

    def setUp(self):
        self.user_a = User.objects.create_user(
            email='user_a_notif@vairo.ai',
            username='user_a_notif',
            password='Password123!'
        )
        self.user_b = User.objects.create_user(
            email='user_b_notif@vairo.ai',
            username='user_b_notif',
            password='Password123!'
        )

    def test_notification_creation_and_retrieval(self):
        notif = NotificationService.send_notification(
            user=self.user_a,
            notification_type=NotificationType.ORDER_CONFIRMED,
            title='Order Confirmed',
            message='Your order #ORD-123 has been confirmed.'
        )
        self.assertEqual(notif.user, self.user_a)
        self.assertFalse(notif.read)

        # Authenticate User A and retrieve
        self.client.force_authenticate(user=self.user_a)
        response = self.client.get('/api/v1/notifications/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data['results'] if isinstance(response.data, dict) and 'results' in response.data else response.data
        self.assertEqual(len(results), 1)

    def test_notification_user_isolation(self):
        NotificationService.send_notification(
            user=self.user_a,
            notification_type=NotificationType.PAYMENT_SUCCESSFUL,
            title='Payment Received',
            message='Payment of $49.99 received.'
        )

        # User B should receive 0 notifications
        self.client.force_authenticate(user=self.user_b)
        response = self.client.get('/api/v1/notifications/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data['results'] if isinstance(response.data, dict) and 'results' in response.data else response.data
        self.assertEqual(len(results), 0)

    def test_mark_read_and_unread_count(self):
        notif = NotificationService.send_notification(
            user=self.user_a,
            notification_type=NotificationType.PRODUCTION_STARTED,
            title='Production Started',
            message='Manufacturing has begun for your design.'
        )

        self.client.force_authenticate(user=self.user_a)
        # Check unread count
        resp = self.client.get('/api/v1/notifications/unread-count/')
        self.assertEqual(resp.data['unread_count'], 1)

        # Mark read
        resp_read = self.client.post(f'/api/v1/notifications/{notif.id}/mark-read/')
        self.assertEqual(resp_read.status_code, status.HTTP_200_OK)
        self.assertTrue(resp_read.data['read'])

        resp_count = self.client.get('/api/v1/notifications/unread-count/')
        self.assertEqual(resp_count.data['unread_count'], 0)
