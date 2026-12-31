import secrets
from datetime import timedelta
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings
from rest_framework import status, viewsets, mixins
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from django.contrib.auth import login, logout
from .models import User, UserProfile, Address, EmailOTP
from .serializers import (
    RegisterSerializer,
    LoginSerializer,
    UserSerializer,
    UserProfileSerializer,
    AddressSerializer,
    RequestOTPSerializer,
    VerifyOTPSerializer,
    RequestPasswordResetOTPSerializer,
    ResetPasswordWithOTPSerializer
)
from .permissions import IsOwnerOrAdmin


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def request_otp_view(request):
    """
    Generate a 6-digit OTP and send email via Mailpit (SMTP).
    Does NOT insert user into user database yet.
    """
    serializer = RequestOTPSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    email = serializer.validated_data['email']
    is_login = serializer.validated_data.get('is_login', False)

    if is_login and not User.objects.filter(email__iexact=email).exists():
        return Response(
            {"detail": "No account found with this email address. Please register first."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Generate 6-digit numeric OTP code using CSPRNG
    otp_code = f"{secrets.randbelow(900000) + 100000}"
    expires_at = timezone.now() + timedelta(minutes=10)

    # Invalidate previous unverified OTPs for this email
    EmailOTP.objects.filter(email__iexact=email, is_verified=False).delete()

    # Save OTP record to temporary table
    EmailOTP.objects.create(
        email=email,
        otp_code=otp_code,
        expires_at=expires_at,
        is_verified=False,
        purpose='authentication'
    )

    # Send email via Mailpit SMTP server
    subject = f"Your Vairo AI Verification Code: {otp_code}"
    message = (
        f"Welcome to Vairo AI!\n\n"
        f"Your 6-digit email verification code is: {otp_code}\n\n"
        f"This code will expire in 10 minutes.\n"
        f"If you did not request this, please ignore this email."
    )

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'Vairo AI <noreply@vairo.ai>'),
            recipient_list=[email],
            fail_silently=False
        )
    except Exception as exc:
        # Log email sending failure if SMTP fails in local non-docker dev environment
        print(f"[OTP Mailer Warning] Could not send email via SMTP to {email}: {exc}")

    payload = {
        "message": f"Verification code sent to {email}. Check Mailpit at http://localhost:8025",
        "email": email,
    }
    if settings.DEBUG:
        payload["otp_debug"] = otp_code
    return Response(payload, status=status.HTTP_200_OK)


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def verify_otp_view(request):
    """
    Validate 6-digit OTP code.
    ONLY upon successful verification is the user created or authenticated in database.
    """
    serializer = VerifyOTPSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    email = serializer.validated_data['email']
    otp_code = serializer.validated_data['otp']
    first_name = serializer.validated_data.get('first_name', '')
    last_name = serializer.validated_data.get('last_name', '')
    password = serializer.validated_data.get('password', '')
    role = serializer.validated_data.get('role', User.Role.CUSTOMER)
    business_name = serializer.validated_data.get('business_name', '')

    is_login = serializer.validated_data.get('is_login', False)

    # Verify OTP matching active, unexpired OTP record
    otp_record = EmailOTP.objects.filter(
        email__iexact=email,
        otp_code=otp_code,
        is_verified=False,
        expires_at__gte=timezone.now()
    ).first()

    if not otp_record:
        return Response({
            "detail": "Invalid or expired verification code. Please request a new OTP."
        }, status=status.HTTP_400_BAD_REQUEST)

    # Mark OTP as verified
    otp_record.is_verified = True
    otp_record.save()

    # Find existing user or insert new user into database AFTER valid OTP verification
    user = User.objects.filter(email__iexact=email).first()
    is_new = False

    if not user:
        if is_login:
            return Response({
                "detail": "No account found with this email address. Please register first."
            }, status=status.HTTP_400_BAD_REQUEST)

        is_new = True
        user = User.objects.create_user(
            email=email,
            password=password if password else None,
            first_name=first_name,
            last_name=last_name,
            role=role
        )
        UserProfile.objects.create(
            user=user,
            business_name=business_name
        )

    # Authenticate session & return token
    login(request, user)
    token, _ = Token.objects.get_or_create(user=user)
    user_serializer = UserSerializer(user)

    return Response({
        "token": token.key,
        "user": user_serializer.data,
        "is_new_user": is_new,
        "message": "Email verified successfully."
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def register_view(request):
    """
    Register a new user account and return Auth Token.
    """
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        user_serializer = UserSerializer(user)
        return Response({
            "token": token.key,
            "user": user_serializer.data
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def login_view(request):
    """
    Authenticate existing user and return Auth Token.
    """
    serializer = LoginSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        user = serializer.validated_data['user']
        login(request, user)
        token, _ = Token.objects.get_or_create(user=user)
        user_serializer = UserSerializer(user)
        return Response({
            "token": token.key,
            "user": user_serializer.data
        }, status=status.HTTP_200_OK)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """
    Revoke user auth token and terminate session.
    """
    if hasattr(request.user, 'auth_token'):
        request.user.auth_token.delete()
    logout(request)
    return Response({"message": "Successfully logged out."}, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def current_user_view(request):
    """
    Retrieve current authenticated user details.
    """
    serializer = UserSerializer(request.user)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def profile_view(request):
    """
    Retrieve or update current user profile & user info.
    """
    profile, _ = UserProfile.objects.get_or_create(user=request.user)

    if request.method == 'GET':
        user_data = UserSerializer(request.user).data
        return Response(user_data)

    elif request.method == 'PATCH':
        user = request.user
        # Update User model attributes (first_name, last_name)
        first_name = request.data.get('first_name')
        last_name = request.data.get('last_name')
        if first_name is not None:
            user.first_name = first_name
        if last_name is not None:
            user.last_name = last_name
        user.save()

        # Update UserProfile model attributes
        profile_serializer = UserProfileSerializer(profile, data=request.data, partial=True)
        if profile_serializer.is_valid():
            profile_serializer.save()
            return Response(UserSerializer(user).data)
        return Response(profile_serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AddressViewSet(viewsets.ModelViewSet):
    """
    Address CRUD viewset strictly isolated to the authenticated user.
    User A can never see or modify User B's addresses.
    """
    serializer_class = AddressSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def request_password_reset_otp_view(request):
    """
    Generate a 6-digit OTP and send email for password reset via Mailpit (SMTP).
    """
    serializer = RequestPasswordResetOTPSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    email = serializer.validated_data['email']

    # Generate 6-digit numeric OTP code using CSPRNG
    otp_code = f"{secrets.randbelow(900000) + 100000}"
    expires_at = timezone.now() + timedelta(minutes=10)

    # Invalidate previous unverified OTPs for this email for password reset
    EmailOTP.objects.filter(email__iexact=email, purpose='password_reset', is_verified=False).delete()

    # Save OTP record to temporary table
    EmailOTP.objects.create(
        email=email,
        otp_code=otp_code,
        expires_at=expires_at,
        is_verified=False,
        purpose='password_reset'
    )

    # Send email via Mailpit SMTP server
    subject = f"Your Vairo AI Password Reset Code: {otp_code}"
    message = (
        f"You requested to reset your password.\n\n"
        f"Your 6-digit password reset code is: {otp_code}\n\n"
        f"This code will expire in 10 minutes.\n"
        f"If you did not request a password reset, please ignore this email or contact support."
    )

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'Vairo AI <noreply@vairo.ai>'),
            recipient_list=[email],
            fail_silently=False
        )
    except Exception as exc:
        print(f"[OTP Mailer Warning] Could not send email via SMTP to {email}: {exc}")

    payload = {
        "message": f"Verification code sent to {email}. Check Mailpit at http://localhost:8025",
        "email": email,
    }
    if settings.DEBUG:
        payload["otp_debug"] = otp_code
    return Response(payload, status=status.HTTP_200_OK)


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def reset_password_with_otp_view(request):
    """
    Validate 6-digit OTP code and set new password.
    """
    serializer = ResetPasswordWithOTPSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    email = serializer.validated_data['email']
    otp_code = serializer.validated_data['otp']
    new_password = serializer.validated_data['new_password']

    # Verify OTP matching active, unexpired OTP record for password reset
    otp_record = EmailOTP.objects.filter(
        email__iexact=email,
        otp_code=otp_code,
        purpose='password_reset',
        is_verified=False,
        expires_at__gte=timezone.now()
    ).first()

    if not otp_record:
        return Response({
            "detail": "Invalid or expired verification code. Please request a new OTP."
        }, status=status.HTTP_400_BAD_REQUEST)

    # Mark OTP as verified
    otp_record.is_verified = True
    otp_record.save()

    # Find existing user and set new password
    user = User.objects.filter(email__iexact=email).first()
    if user:
        user.set_password(new_password)
        user.save()

    return Response({
        "message": "Password has been successfully reset."
    }, status=status.HTTP_200_OK)
