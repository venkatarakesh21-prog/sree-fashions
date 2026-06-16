"""
Sree Fashions - Payments Admin
"""

from django.contrib import admin
from django.utils.html import format_html
from apps.payments.models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = [
        'order', 'user', 'amount', 'status',
        'utr_number', 'payment_app',
        'submitted_at', 'verified_at'
    ]
    list_filter = ['status', 'payment_app', 'submitted_at']
    search_fields = [
        'order__order_number', 'utr_number',
        'user__email', 'customer_upi_id'
    ]
    readonly_fields = [
        'id', 'created_at', 'updated_at',
        'submitted_at', 'screenshot_preview'
    ]
    list_editable = ['status']

    fieldsets = (
        ('Payment Info', {
            'fields': (
                'id', 'order', 'user',
                'upi_id', 'amount'
            )
        }),
        ('Customer Submission', {
            'fields': (
                'utr_number', 'payment_screenshot',
                'screenshot_preview', 'customer_upi_id',
                'payment_app'
            )
        }),
        ('Status', {
            'fields': (
                'status', 'verified_by',
                'verification_note', 'rejection_reason'
            )
        }),
        ('Timestamps', {
            'fields': (
                'submitted_at', 'verified_at',
                'created_at', 'updated_at'
            )
        }),
    )

    def screenshot_preview(self, obj):
        if obj.payment_screenshot:
            return format_html(
                '<img src="{}" style="max-width:300px;'
                'max-height:200px;border-radius:8px">',
                obj.payment_screenshot.url
            )
        return 'No screenshot'
    screenshot_preview.short_description = 'Screenshot Preview'

from apps.payments.upi_models import UPISettings


@admin.register(UPISettings)
class UPISettingsAdmin(admin.ModelAdmin):
    list_display = [
        'upi_id', 'payee_name', 'is_active',
        'updated_at'
    ]
    list_filter = ['is_active']
    search_fields = ['upi_id', 'payee_name']
    list_editable = ['is_active']
    readonly_fields = ['created_at', 'updated_at']

    fieldsets = (
        ('UPI Details', {
            'fields': ('upi_id', 'payee_name', 'is_active')
        }),
        ('Optional Custom QR', {
            'fields': ('qr_image',),
            'description': 'Upload custom QR if needed (auto-generated otherwise)'
        }),
        ('Notes', {
            'fields': ('notes',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at')
        }),
    )