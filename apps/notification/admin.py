"""
Sree Fashions - Notification Admin
"""

from django.contrib import admin
from apps.notification.models import Notification, EmailLog


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = [
        'user', 'notification_type', 'title',
        'is_read', 'created_at'
    ]
    list_filter = ['notification_type', 'is_read']
    search_fields = ['user__email', 'title', 'message']
    list_editable = ['is_read']
    readonly_fields = ['created_at', 'id']


@admin.register(EmailLog)
class EmailLogAdmin(admin.ModelAdmin):
    list_display = [
        'email_to', 'subject', 'status', 'sent_at'
    ]
    list_filter = ['status']
    search_fields = ['email_to', 'subject']
    readonly_fields = ['created_at', 'id']