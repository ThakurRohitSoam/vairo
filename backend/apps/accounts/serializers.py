from rest_framework import serializers
from django.contrib.auth import authenticate
from django.core.files.base import ContentFile
import base64
import uuid
from .models import User, UserProfile, Address

from rest_framework.fields import SkipField

class Base64ImageField(serializers.ImageField):
    """
    A Django REST framework field for handling image-uploads through raw post data.
    It uses base64 for encoding and decoding the contents of the file.
    """
    ALLOWED_EXTS = {'png', 'jpg', 'jpeg', 'webp', 'gif'}

    def to_internal_value(self, data):
        if isinstance(data, str):
            if data.startswith('data:image/'):
                try:
                    header, imgstr = data.split(';base64,', 1)
                    ext = header.split('/')[-1].lower()
                    if ext not in self.ALLOWED_EXTS:
                        raise serializers.ValidationError("Unsupported image format.")
                    decoded = base64.b64decode(imgstr)
                    data = ContentFile(decoded, name=f'{uuid.uuid4()}.{ext}')
                except serializers.ValidationError:
                    raise
                except Exception:
                    raise serializers.ValidationError("Invalid base64 image payload.")
            elif data.startswith('http://') or data.startswith('https://') or data.startswith('/media'):
                # The client is just sending the existing URL back. Skip updating.
                raise SkipField()
            else:
                raise serializers.ValidationError("Invalid avatar URL or image data.")
        return super(Base64ImageField, self).to_internal_value(data)


PUBLIC_SIGNUP_ROLES = [
    (User.Role.CUSTOMER, 'Customer'),
    (User.Role.VENDOR, 'Vendor'),
]



class UserProfileSerializer(serializers.ModelSerializer):
    avatar = Base64ImageField(required=False, allow_null=True)

    class Meta:
        model = UserProfile
        fields = ['id', 'phone_number', 'avatar', 'business_name', 'bio', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = ['id', 'email', 'first_name', 'last_name', 'role', 'is_active', 'profile', 'created_at', 'updated_at']
        read_only_fields = ['id', 'email', 'role', 'is_active', 'created_at', 'updated_at']


class RequestOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()
    role = serializers.ChoiceField(choices=PUBLIC_SIGNUP_ROLES, default=User.Role.CUSTOMER)
    is_login = serializers.BooleanField(default=False)

    def validate_email(self, value):
        return value.lower().strip()


class VerifyOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()
    otp = serializers.CharField(max_length=6, min_length=6)
    first_name = serializers.CharField(required=False, allow_blank=True, default='')
    last_name = serializers.CharField(required=False, allow_blank=True, default='')
    password = serializers.CharField(required=False, allow_blank=True, default='')
    role = serializers.ChoiceField(choices=PUBLIC_SIGNUP_ROLES, default=User.Role.CUSTOMER)
    business_name = serializers.CharField(required=False, allow_blank=True, default='')
    is_login = serializers.BooleanField(default=False)

    def validate_email(self, value):
        return value.lower().strip()



class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(required=False, allow_blank=True, default='')
    last_name = serializers.CharField(required=False, allow_blank=True, default='')
    role = serializers.ChoiceField(choices=PUBLIC_SIGNUP_ROLES, default=User.Role.CUSTOMER)
    business_name = serializers.CharField(required=False, allow_blank=True, default='')

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value.lower()

    def create(self, validated_data):
        business_name = validated_data.pop('business_name', '')
        user = User.objects.create_user(**validated_data)
        # Create profile automatically
        UserProfile.objects.create(user=user, business_name=business_name)
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs.get('email', '').lower()
        password = attrs.get('password', '')

        if email and password:
            user = authenticate(request=self.context.get('request'), username=email, password=password)
            if not user:
                raise serializers.ValidationError("Unable to log in with provided credentials.")
            if not user.is_active:
                raise serializers.ValidationError("User account is disabled.")
        else:
            raise serializers.ValidationError("Must include 'email' and 'password'.")

        attrs['user'] = user
        return attrs


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = [
            'id', 'title', 'full_name', 'street_address', 'apartment_suite',
            'city', 'state_province', 'postal_code', 'country', 'is_default',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class RequestPasswordResetOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        email = value.lower().strip()
        if not User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("No account found with this email address.")
        return email


class ResetPasswordWithOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()
    otp = serializers.CharField(max_length=6, min_length=6)
    new_password = serializers.CharField(min_length=8)

    def validate_email(self, value):
        return value.lower().strip()
