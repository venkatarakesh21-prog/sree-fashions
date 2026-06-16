"""
Sree Fashions - Users API Views
"""

from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from django.contrib.auth import get_user_model, authenticate
from django.utils import timezone
from datetime import timedelta
import random
import string

from apps.users.models import UserAddress, OTPVerification
from apps.users.serializers import (
    UserRegisterSerializer,
    UserLoginSerializer,
    UserProfileSerializer,
    UserProfileUpdateSerializer,
    ChangePasswordSerializer,
    ForgotPasswordSerializer,
    ResetPasswordSerializer,
    UserAddressSerializer,
)

User = get_user_model()


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def get_tokens_for_user(user):
    """Generate JWT tokens for user."""
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


def generate_otp():
    """Generate 6 digit OTP."""
    return ''.join(random.choices(string.digits, k=6))


def send_otp_email(user, otp_code, otp_type):
    """Send OTP email to user."""
    from django.core.mail import send_mail
    from django.conf import settings

    subjects = {
        'email_verify': 'Verify Your Email - Sree Fashions',
        'password_reset': 'Reset Your Password - Sree Fashions',
    }

    messages = {
        'email_verify': f'''
Hi {user.get_full_name()},

Welcome to Sree Fashions! 🎉

Your email verification OTP is: {otp_code}

This OTP is valid for 10 minutes.

If you did not create an account, please ignore this email.

Best Regards,
Team Sree Fashions
        ''',
        'password_reset': f'''
Hi {user.get_full_name()},

Your password reset OTP is: {otp_code}

This OTP is valid for 10 minutes.

If you did not request a password reset, please ignore this email.

Best Regards,
Team Sree Fashions
        ''',
    }

    try:
        send_mail(
            subject=subjects.get(otp_type, 'OTP - Sree Fashions'),
            message=messages.get(otp_type, f'Your OTP is: {otp_code}'),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )
        return True
    except Exception as e:
        print(f"Email sending failed: {e}")
        return False


# ============================================================
# AUTHENTICATION VIEWS
# ============================================================

class RegisterView(APIView):
    """User Registration API."""

    permission_classes = [permissions.AllowAny]
    parser_classes = [JSONParser, FormParser, MultiPartParser]

    def post(self, request):
        serializer = UserRegisterSerializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()

            # Generate OTP for email verification
            otp_code = generate_otp()
            OTPVerification.objects.create(
                user=user,
                otp_type='email_verify',
                otp_code=otp_code,
                expires_at=timezone.now() + timedelta(minutes=10)
            )

            # Send verification email
            send_otp_email(user, otp_code, 'email_verify')

            # Generate tokens
            tokens = get_tokens_for_user(user)

            return Response({
                'success': True,
                'message': (
                    'Account created successfully! '
                    'Please verify your email.'
                ),
                'user': UserProfileSerializer(
                    user,
                    context={'request': request}
                ).data,
                'tokens': tokens,
            }, status=status.HTTP_201_CREATED)

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    """User Login API."""

    permission_classes = [permissions.AllowAny]
    parser_classes = [JSONParser, FormParser]

    def post(self, request):
        serializer = UserLoginSerializer(data=request.data)

        if serializer.is_valid():
            email = serializer.validated_data['email']
            password = serializer.validated_data['password']

            user = authenticate(
                request,
                username=email,
                password=password
            )

            if user:
                if not user.is_active:
                    return Response({
                        'success': False,
                        'message': 'Your account has been deactivated.',
                    }, status=status.HTTP_403_FORBIDDEN)

                # Update last login
                user.last_login = timezone.now()
                user.save(update_fields=['last_login'])

                tokens = get_tokens_for_user(user)

                return Response({
                    'success': True,
                    'message': f'Welcome back, {user.get_short_name()}!',
                    'user': UserProfileSerializer(
                        user,
                        context={'request': request}
                    ).data,
                    'tokens': tokens,
                }, status=status.HTTP_200_OK)

            return Response({
                'success': False,
                'message': 'Invalid email or password.',
            }, status=status.HTTP_401_UNAUTHORIZED)

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)


class LogoutView(APIView):
    """User Logout API."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get('refresh_token')
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()

            return Response({
                'success': True,
                'message': 'Logged out successfully.',
            }, status=status.HTTP_200_OK)

        except TokenError:
            return Response({
                'success': False,
                'message': 'Invalid or expired token.',
            }, status=status.HTTP_400_BAD_REQUEST)


class VerifyEmailView(APIView):
    """Email Verification with OTP."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        otp_code = request.data.get('otp_code')

        if not otp_code:
            return Response({
                'success': False,
                'message': 'OTP code is required.',
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            otp = OTPVerification.objects.filter(
                user=request.user,
                otp_type='email_verify',
                otp_code=otp_code,
                is_used=False,
            ).latest('created_at')

            if otp.is_expired:
                return Response({
                    'success': False,
                    'message': 'OTP has expired. Please request a new one.',
                }, status=status.HTTP_400_BAD_REQUEST)

            # Mark OTP as used
            otp.is_used = True
            otp.save()

            # Verify user
            request.user.is_verified = True
            request.user.save(update_fields=['is_verified'])

            return Response({
                'success': True,
                'message': 'Email verified successfully!',
            }, status=status.HTTP_200_OK)

        except OTPVerification.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Invalid OTP code.',
            }, status=status.HTTP_400_BAD_REQUEST)


class ResendOTPView(APIView):
    """Resend OTP for email verification."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if request.user.is_verified:
            return Response({
                'success': False,
                'message': 'Email is already verified.',
            }, status=status.HTTP_400_BAD_REQUEST)

        otp_code = generate_otp()
        OTPVerification.objects.create(
            user=request.user,
            otp_type='email_verify',
            otp_code=otp_code,
            expires_at=timezone.now() + timedelta(minutes=10)
        )

        send_otp_email(request.user, otp_code, 'email_verify')

        return Response({
            'success': True,
            'message': 'OTP sent to your email address.',
        }, status=status.HTTP_200_OK)


class ForgotPasswordView(APIView):
    """Forgot Password - Send OTP."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)

        if serializer.is_valid():
            email = serializer.validated_data['email']
            user = User.objects.get(email=email)

            otp_code = generate_otp()
            OTPVerification.objects.create(
                user=user,
                otp_type='password_reset',
                otp_code=otp_code,
                expires_at=timezone.now() + timedelta(minutes=10)
            )

            send_otp_email(user, otp_code, 'password_reset')

            return Response({
                'success': True,
                'message': (
                    'Password reset OTP sent to your email.'
                ),
            }, status=status.HTTP_200_OK)

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)


class ResetPasswordView(APIView):
    """Reset Password with OTP."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)

        if serializer.is_valid():
            email = serializer.validated_data['email']
            otp_code = serializer.validated_data['otp_code']
            new_password = serializer.validated_data['new_password']

            try:
                user = User.objects.get(email=email)
                otp = OTPVerification.objects.filter(
                    user=user,
                    otp_type='password_reset',
                    otp_code=otp_code,
                    is_used=False,
                ).latest('created_at')

                if otp.is_expired:
                    return Response({
                        'success': False,
                        'message': 'OTP has expired.',
                    }, status=status.HTTP_400_BAD_REQUEST)

                otp.is_used = True
                otp.save()

                user.set_password(new_password)
                user.save()

                return Response({
                    'success': True,
                    'message': (
                        'Password reset successfully! '
                        'Please login with your new password.'
                    ),
                }, status=status.HTTP_200_OK)

            except (User.DoesNotExist, OTPVerification.DoesNotExist):
                return Response({
                    'success': False,
                    'message': 'Invalid email or OTP.',
                }, status=status.HTTP_400_BAD_REQUEST)

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)


# ============================================================
# PROFILE VIEWS
# ============================================================

class UserProfileView(APIView):
    """Get & Update User Profile."""

    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        serializer = UserProfileSerializer(
            request.user,
            context={'request': request}
        )
        return Response({
            'success': True,
            'user': serializer.data,
        }, status=status.HTTP_200_OK)

    def put(self, request):
        serializer = UserProfileUpdateSerializer(
            request.user,
            data=request.data,
            partial=True,
            context={'request': request}
        )

        if serializer.is_valid():
            serializer.save()
            return Response({
                'success': True,
                'message': 'Profile updated successfully!',
                'user': UserProfileSerializer(
                    request.user,
                    context={'request': request}
                ).data,
            }, status=status.HTTP_200_OK)

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)


class ChangePasswordView(APIView):
    """Change Password for Logged-in User."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():
            serializer.save()
            return Response({
                'success': True,
                'message': (
                    'Password changed successfully! '
                    'Please login again.'
                ),
            }, status=status.HTTP_200_OK)

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)


# ============================================================
# ADDRESS VIEWS
# ============================================================

class UserAddressListCreateView(generics.ListCreateAPIView):
    """List & Create User Addresses."""

    serializer_class = UserAddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return UserAddress.objects.filter(user=self.request.user)

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'success': True,
            'count': queryset.count(),
            'addresses': serializer.data,
        })

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response({
                'success': True,
                'message': 'Address added successfully!',
                'address': serializer.data,
            }, status=status.HTTP_201_CREATED)

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)


class UserAddressDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Get, Update & Delete User Address."""

    serializer_class = UserAddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return UserAddress.objects.filter(user=self.request.user)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', True)
        instance = self.get_object()
        serializer = self.get_serializer(
            instance,
            data=request.data,
            partial=partial
        )

        if serializer.is_valid():
            serializer.save()
            return Response({
                'success': True,
                'message': 'Address updated successfully!',
                'address': serializer.data,
            })

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response({
            'success': True,
            'message': 'Address deleted successfully!',
        }, status=status.HTTP_200_OK)


class SetDefaultAddressView(APIView):
    """Set an address as default."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            address = UserAddress.objects.get(
                id=pk,
                user=request.user
            )
            address.is_default = True
            address.save()

            return Response({
                'success': True,
                'message': 'Default address updated!',
            }, status=status.HTTP_200_OK)

        except UserAddress.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Address not found.',
            }, status=status.HTTP_404_NOT_FOUND)