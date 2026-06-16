"""
Sree Fashions - Orders Admin
"""

from django.contrib import admin
from apps.orders.models import Cart, CartItem, Order, OrderItem, OrderStatusHistory


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = [
        'product', 'variant', 'product_name',
        'product_sku', 'size', 'color',
        'quantity', 'unit_price', 'total_price'
    ]
    can_delete = False


class OrderStatusHistoryInline(admin.TabularInline):
    model = OrderStatusHistory
    extra = 0
    readonly_fields = ['status', 'message', 'changed_by', 'created_at']
    can_delete = False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = [
        'order_number', 'user', 'shipping_full_name',
        'total_amount', 'status', 'payment_status',
        'created_at'
    ]
    list_filter = ['status', 'payment_status', 'created_at']
    search_fields = [
        'order_number', 'shipping_full_name',
        'shipping_phone', 'user__email'
    ]
    readonly_fields = [
        'id', 'order_number', 'created_at',
        'updated_at', 'confirmed_at', 'shipped_at', 'delivered_at'
    ]
    list_editable = ['status', 'payment_status']
    inlines = [OrderItemInline, OrderStatusHistoryInline]

    fieldsets = (
        ('Order Info', {
            'fields': ('id', 'order_number', 'user', 'coupon', 'coupon_code')
        }),
        ('Shipping Address', {
            'fields': (
                'shipping_full_name', 'shipping_phone',
                'shipping_address_line1', 'shipping_address_line2',
                'shipping_landmark', 'shipping_city',
                'shipping_state', 'shipping_pincode', 'shipping_country'
            )
        }),
        ('Pricing', {
            'fields': (
                'subtotal', 'discount_amount',
                'shipping_charge', 'total_amount'
            )
        }),
        ('Status', {
            'fields': (
                'status', 'payment_status',
                'tracking_number', 'tracking_url',
                'estimated_delivery'
            )
        }),
        ('Notes', {
            'fields': ('customer_note', 'admin_note')
        }),
        ('Timestamps', {
            'fields': (
                'created_at', 'updated_at',
                'confirmed_at', 'shipped_at', 'delivered_at'
            )
        }),
    )


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ['user', 'coupon', 'created_at']
    search_fields = ['user__email']