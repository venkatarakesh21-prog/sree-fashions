"""
Sree Fashions - Core Admin
"""

from django.contrib import admin
from apps.core.models import Banner, NewsletterSubscriber, ContactMessage


@admin.register(Banner)
class BannerAdmin(admin.ModelAdmin):
    list_display = [
        'title', 'banner_type', 'is_active',
        'display_order', 'created_at'
    ]
    list_filter = ['banner_type', 'is_active']
    list_editable = ['is_active', 'display_order']
    search_fields = ['title']


@admin.register(NewsletterSubscriber)
class NewsletterSubscriberAdmin(admin.ModelAdmin):
    list_display = ['email', 'is_active', 'subscribed_at']
    list_filter = ['is_active']
    search_fields = ['email']
    list_editable = ['is_active']
    readonly_fields = ['subscribed_at']


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'email', 'subject',
        'status', 'created_at'
    ]
    list_filter = ['status']
    search_fields = ['name', 'email', 'subject']
    list_editable = ['status']
    readonly_fields = ['created_at', 'id']