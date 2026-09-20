from django.test import TestCase
from django.conf import settings


class EnvironmentConfigTest(TestCase):
    def test_settings_loaded_correctly(self):
        """
        Verify Django configuration settings and apps.
        """
        self.assertIn('apps.accounts', settings.INSTALLED_APPS)
        self.assertIn('apps.catalog', settings.INSTALLED_APPS)
        self.assertIn('apps.templates_engine', settings.INSTALLED_APPS)
        self.assertEqual(settings.AUTH_USER_MODEL, 'accounts.User')
        self.assertTrue(hasattr(settings, 'REST_FRAMEWORK'))
