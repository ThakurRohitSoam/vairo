from django.core.exceptions import ImproperlyConfigured
from .base import *

DEBUG = False

# Refuse to boot in production with a missing or insecure default secret key
_secret = os.environ.get('DJANGO_SECRET_KEY', '').strip()
if not _secret or _secret.startswith('django-insecure'):
    raise ImproperlyConfigured(
        'DJANGO_SECRET_KEY must be set to a strong, non-default secret in production.'
    )
SECRET_KEY = _secret

# Security Enhancements
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
SECURE_SSL_REDIRECT = os.environ.get('SECURE_SSL_REDIRECT', 'True').lower() in ('true', '1', 't')
SESSION_COOKIE_SECURE = os.environ.get('SESSION_COOKIE_SECURE', 'True').lower() in ('true', '1', 't')
CSRF_COOKIE_SECURE = os.environ.get('CSRF_COOKIE_SECURE', 'True').lower() in ('true', '1', 't')
SECURE_HSTS_SECONDS = int(os.environ.get('SECURE_HSTS_SECONDS', '31536000'))
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
