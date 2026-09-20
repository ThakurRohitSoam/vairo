from rest_framework.authentication import TokenAuthentication
from rest_framework.exceptions import AuthenticationFailed


class FlexibleTokenAuthentication(TokenAuthentication):
    """
    Custom Token Authentication that gracefully falls back to unauthenticated (None)
    if an invalid or expired token is passed in header, preventing 401 crashes on AllowAny endpoints.
    """
    def authenticate_credentials(self, key):
        try:
            return super().authenticate_credentials(key)
        except AuthenticationFailed:
            return None
