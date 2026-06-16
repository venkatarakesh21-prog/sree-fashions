"""
Sree Fashions - Users URL Configuration
"""

from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from apps.users import views

urlpatterns = [
    # ==========================================
    # AUTHENTICATION
    # ==========================================
    path(
        'register/',
        views.RegisterView.as_view(),
        name='user-register'
    ),
    path(
        'login/',
        views.LoginView.as_view(),
        name='user-login'
    ),
    path(
        'logout/',
        views.LogoutView.as_view(),
        name='user-logout'
    ),
    path(
        'token/refresh/',
        TokenRefreshView.as_view(),
        name='token-refresh'
    ),

    # ==========================================
    # EMAIL VERIFICATION
    # ==========================================
    path(
        'verify-email/',
        views.VerifyEmailView.as_view(),
        name='verify-email'
    ),
    path(
        'resend-otp/',
        views.ResendOTPView.as_view(),
        name='resend-otp'
    ),

    # ==========================================
    # PASSWORD
    # ==========================================
    path(
        'forgot-password/',
        views.ForgotPasswordView.as_view(),
        name='forgot-password'
    ),
    path(
        'reset-password/',
        views.ResetPasswordView.as_view(),
        name='reset-password'
    ),
    path(
        'change-password/',
        views.ChangePasswordView.as_view(),
        name='change-password'
    ),

    # ==========================================
    # PROFILE
    # ==========================================
    path(
        'profile/',
        views.UserProfileView.as_view(),
        name='user-profile'
    ),

    # ==========================================
    # ADDRESSES
    # ==========================================
    path(
        'addresses/',
        views.UserAddressListCreateView.as_view(),
        name='address-list-create'
    ),
    path(
        'addresses/<uuid:pk>/',
        views.UserAddressDetailView.as_view(),
        name='address-detail'
    ),
    path(
        'addresses/<uuid:pk>/set-default/',
        views.SetDefaultAddressView.as_view(),
        name='address-set-default'
    ),
]