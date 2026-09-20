import uuid
from django.test import TestCase
from apps.accounts.models import User


class DatabaseFoundationTest(TestCase):
    def test_base_model_uuid_and_timestamps(self):
        """
        Verify UUID primary key generation and timestamps.
        """
        user = User.objects.create_user(
            email="dbtest@vairo.ai",
            password="Password123!"
        )
        self.assertIsInstance(user.id, uuid.UUID)
        self.assertIsNotNone(user.created_at)
        self.assertIsNotNone(user.updated_at)
        self.assertTrue(user.is_active)
