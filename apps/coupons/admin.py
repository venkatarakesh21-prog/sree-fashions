"""
Sree Fashions - Coupons Admin
"""

from django.contrib import admin
from apps.coupons.models import Coupon


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = [
        'code', 'discount_type', 'discount_value',
        'min_order_value', 'used_count', 'max_uses',
        'valid_from', 'valid_to', 'is_active', 'is_valid'
    ]
    list_filter = ['discount_type', 'is_active']
    search_fields = ['code', 'description']
    list_editable = ['is_active']
    readonly_fields = ['used_count', 'created_at', 'id']

    fieldsets = (
        ('Coupon Details', {
            'fields': ('id', 'code', 'description')
        }),
        ('Discount', {
            'fields': (
                'discount_type', 'discount_value',
                'min_order_value', 'max_discount_amount'
            )
        }),
        ('Usage Limits', {
            'fields': (
                'max_uses', 'used_count', 'max_uses_per_user'
            )
        }),
        ('Validity', {
            'fields': ('valid_from', 'valid_to', 'is_active')
        }),
        ('Meta', {
            'fields': ('created_at',)
        }),
    )

    def is_valid(self, obj):
        return obj.is_valid
    is_valid.boolean = True
    is_valid.short_description = 'Valid?'