"""
Sree Fashions - Users Admin
"""

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.utils.html import format_html
from apps.users.models import CustomUser, UserAddress, OTPVerification


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    list_display = [
        'email', 'get_full_name', 'phone',
        'is_verified', 'is_staff', 'social_provider',
        'date_joined'
    ]
    list_filter = [
        'is_active', 'is_staff', 'is_verified',
        'social_provider', 'gender'
    ]
    search_fields = ['email', 'first_name', 'last_name', 'phone']
    ordering = ['-date_joined']
    readonly_fields = ['date_joined', 'last_login', 'id']

    fieldsets = (
        ('Account', {
            'fields': ('id', 'email', 'password')
        }),
        ('Personal Info', {
            'fields': (
                'first_name', 'last_name', 'phone',
                'gender', 'date_of_birth', 'avatar'
            )
        }),
        ('Status', {
            'fields': (
                'is_active', 'is_staff', 'is_superuser',
                'is_verified', 'newsletter_subscribed'
            )
        }),
        ('Social Auth', {
            'fields': ('social_provider', 'social_avatar_url')
        }),
        ('Timestamps', {
            'fields': ('date_joined', 'last_login')
        }),
    )

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': (
                'email', 'first_name', 'last_name',
                'password1', 'password2'
            ),
        }),
    )

    def get_full_name(self, obj):
        return obj.get_full_name()
    get_full_name.short_description = 'Full Name'


@admin.register(UserAddress)
class UserAddressAdmin(admin.ModelAdmin):
    list_display = [
        'full_name', 'user', 'city',
        'state', 'pincode', 'is_default'
    ]
    list_filter = ['state', 'is_default', 'address_type']
    search_fields = ['full_name', 'city', 'pincode', 'user__email']
    raw_id_fields = ['user']


@admin.register(OTPVerification)
class OTPVerificationAdmin(admin.ModelAdmin):
    list_display = [
        'user', 'otp_type', 'otp_code',
        'is_used', 'expires_at', 'created_at'
    ]
    list_filter = ['otp_type', 'is_used']
    search_fields = ['user__email', 'otp_code']
    readonly_fields = ['created_at']