"""
Sree Fashions - Users Serializers
"""

from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from apps.users.models import UserAddress, OTPVerification

User = get_user_model()


# ============================================================
# USER SERIALIZERS
# ============================================================

class UserRegisterSerializer(serializers.ModelSerializer):
    """Serializer for user registration."""

    password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )
    password2 = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'},
        label='Confirm Password'
    )

    class Meta:
        model = User
        fields = [
            'email',
            'first_name',
            'last_name',
            'phone',
            'password',
            'password2',
        ]
        extra_kwargs = {
            'first_name': {'required': True},
            'last_name': {'required': True},
            'email': {'required': True},
        }

    def validate_email(self, value):
        if User.objects.filter(email=value.lower()).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )
        return value.lower()

    def validate_phone(self, value):
        if value and User.objects.filter(phone=value).exists():
            raise serializers.ValidationError(
                "An account with this phone number already exists."
            )
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({
                'password': "Passwords do not match."
            })
        try:
            validate_password(attrs['password'])
        except ValidationError as e:
            raise serializers.ValidationError({
                'password': list(e.messages)
            })
        return attrs

    def create(self, validated_data):
        validated_data.pop('password2')
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class UserLoginSerializer(serializers.Serializer):
    """Serializer for user login."""

    email = serializers.EmailField(required=True)
    password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'}
    )


class UserProfileSerializer(serializers.ModelSerializer):
    """Serializer for user profile - read."""

    full_name = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()
    total_orders = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'email',
            'first_name',
            'last_name',
            'full_name',
            'phone',
            'gender',
            'date_of_birth',
            'avatar',
            'avatar_url',
            'is_verified',
            'is_staff',           
            'is_superuser',
            'social_provider',
            'newsletter_subscribed',
            'date_joined',
            'total_orders',
        ]
        read_only_fields = [
            'id',
            'email',
            'is_verified',
            'is_staff',           
            'is_superuser',
            'social_provider',
            'date_joined',
        ]

    def get_full_name(self, obj):
        return obj.get_full_name()

    def get_avatar_url(self, obj):
        request = self.context.get('request')
        if obj.avatar:
            if request:
                return request.build_absolute_uri(obj.avatar.url)
            return obj.avatar.url
        elif obj.social_avatar_url:
            return obj.social_avatar_url
        return '/static/images/default-avatar.png'

    def get_total_orders(self, obj):
        return obj.orders.count()


class UserProfileUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating user profile."""

    class Meta:
        model = User
        fields = [
            'first_name',
            'last_name',
            'phone',
            'gender',
            'date_of_birth',
            'avatar',
            'newsletter_subscribed',
        ]

    def validate_phone(self, value):
        user = self.context['request'].user
        if value and User.objects.filter(
            phone=value
        ).exclude(id=user.id).exists():
            raise serializers.ValidationError(
                "This phone number is already in use."
            )
        return value


class ChangePasswordSerializer(serializers.Serializer):
    """Serializer for changing password."""

    old_password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'}
    )
    new_password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'}
    )
    confirm_password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'}
    )

    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError(
                "Current password is incorrect."
            )
        return value

    def validate(self, attrs):
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError({
                'new_password': "New passwords do not match."
            })
        try:
            validate_password(attrs['new_password'])
        except ValidationError as e:
            raise serializers.ValidationError({
                'new_password': list(e.messages)
            })
        return attrs

    def save(self):
        user = self.context['request'].user
        user.set_password(self.validated_data['new_password'])
        user.save()
        return user


class ForgotPasswordSerializer(serializers.Serializer):
    """Serializer for forgot password."""

    email = serializers.EmailField(required=True)

    def validate_email(self, value):
        if not User.objects.filter(email=value.lower()).exists():
            raise serializers.ValidationError(
                "No account found with this email address."
            )
        return value.lower()


class ResetPasswordSerializer(serializers.Serializer):
    """Serializer for reset password with OTP."""

    email = serializers.EmailField(required=True)
    otp_code = serializers.CharField(required=True, max_length=6)
    new_password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'}
    )
    confirm_password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'}
    )

    def validate(self, attrs):
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError({
                'new_password': "Passwords do not match."
            })
        try:
            validate_password(attrs['new_password'])
        except ValidationError as e:
            raise serializers.ValidationError({
                'new_password': list(e.messages)
            })
        return attrs


# ============================================================
# ADDRESS SERIALIZERS
# ============================================================

class UserAddressSerializer(serializers.ModelSerializer):
    """Serializer for user addresses."""

    class Meta:
        model = UserAddress
        fields = [
            'id',
            'address_type',
            'full_name',
            'phone',
            'address_line1',
            'address_line2',
            'landmark',
            'city',
            'state',
            'pincode',
            'country',
            'is_default',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate_pincode(self, value):
        if not value.isdigit() or len(value) != 6:
            raise serializers.ValidationError(
                "Enter a valid 6-digit pincode."
            )
        return value

    def validate_phone(self, value):
        if not value.isdigit() or len(value) not in [10, 12]:
            raise serializers.ValidationError(
                "Enter a valid phone number."
            )
        return value

    def create(self, validated_data):
        user = self.context['request'].user
        address = UserAddress.objects.create(user=user, **validated_data)
        return address