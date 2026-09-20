from django.urls import path
from .views import (
    register_view,
    login_view,
    logout_view,
    current_user_view,
    request_otp_view,
    verify_otp_view,
    request_password_reset_otp_view,
    reset_password_with_otp_view
)

urlpatterns = [
    path('request-otp/', request_otp_view, name='auth_request_otp'),
    path('verify-otp/', verify_otp_view, name='auth_verify_otp'),
    path('request-password-reset-otp/', request_password_reset_otp_view, name='auth_request_password_reset_otp'),
    path('reset-password-with-otp/', reset_password_with_otp_view, name='auth_reset_password_with_otp'),
    path('register/', register_view, name='auth_register'),
    path('login/', login_view, name='auth_login'),
    path('logout/', logout_view, name='auth_logout'),
    path('me/', current_user_view, name='auth_me'),
]
