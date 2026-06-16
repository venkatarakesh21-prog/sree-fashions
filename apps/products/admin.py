"""
Sree Fashions - Products Admin
"""

from django.contrib import admin
from django.utils.html import format_html
from apps.products.models import (
    Category, Tag, Product, ProductImage,
    Size, Color, ProductVariant
)


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'parent', 'gender',
        'is_active', 'is_featured', 'display_order'
    ]
    list_filter = ['gender', 'is_active', 'is_featured', 'parent']
    search_fields = ['name', 'slug']
    prepopulated_fields = {'slug': ('name',)}
    list_editable = ['is_active', 'is_featured', 'display_order']
    ordering = ['display_order', 'name']


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug']
    prepopulated_fields = {'slug': ('name',)}
    search_fields = ['name']


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1
    fields = ['image', 'alt_text', 'is_primary', 'display_order']


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1
    fields = ['size', 'color', 'sku', 'stock', 'additional_price', 'is_active']


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'category', 'gender', 'price',
        'discount_price', 'is_active', 'is_featured',
        'is_new_arrival', 'is_best_seller', 'created_at'
    ]
    list_filter = [
        'gender', 'is_active', 'is_featured',
        'is_new_arrival', 'is_best_seller',
        'is_flash_sale', 'category'
    ]
    search_fields = ['name', 'slug', 'brand', 'description']
    prepopulated_fields = {'slug': ('name',)}
    list_editable = [
        'is_active', 'is_featured',
        'is_new_arrival', 'is_best_seller'
    ]
    inlines = [ProductImageInline, ProductVariantInline]
    filter_horizontal = ['tags']
    readonly_fields = ['created_at', 'updated_at', 'id']

    fieldsets = (
        ('Basic Info', {
            'fields': (
                'id', 'name', 'slug', 'category',
                'gender', 'brand', 'material'
            )
        }),
        ('Description', {
            'fields': ('short_description', 'description', 'care_instructions', 'tags')
        }),
        ('Pricing', {
            'fields': ('price', 'discount_price', 'tax_percentage')
        }),
        ('Status Flags', {
            'fields': (
                'is_active', 'is_featured', 'is_new_arrival',
                'is_best_seller', 'is_flash_sale', 'flash_sale_end'
            )
        }),
        ('SEO', {
            'fields': ('meta_title', 'meta_description'),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


@admin.register(Size)
class SizeAdmin(admin.ModelAdmin):
    list_display = ['name', 'size_type', 'display_order']
    list_editable = ['display_order']
    list_filter = ['size_type']


@admin.register(Color)
class ColorAdmin(admin.ModelAdmin):
    list_display = ['name', 'hex_code', 'display_order', 'color_preview']
    list_editable = ['display_order']

    def color_preview(self, obj):
        return format_html(
            '<div style="width:30px;height:30px;background:{};'
            'border-radius:50%;border:1px solid #ddd"></div>',
            obj.hex_code
        )
    color_preview.short_description = 'Preview'


@admin.register(ProductVariant)
class ProductVariantAdmin(admin.ModelAdmin):
    list_display = [
        'product', 'size', 'color',
        'sku', 'stock', 'is_active'
    ]
    list_filter = ['is_active', 'size', 'color']
    search_fields = ['sku', 'product__name']
    list_editable = ['stock', 'is_active']