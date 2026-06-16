"""
Sree Fashions - Notification API Views
"""

from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from apps.notification.models import Notification


class NotificationListView(APIView):
    """List user notifications."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        notifications = Notification.objects.filter(
            user=request.user
        ).order_by('-created_at')[:50]

        unread_count = notifications.filter(is_read=False).count()

        data = []
        for n in notifications:
            data.append({
                'id': str(n.id),
                'type': n.notification_type,
                'title': n.title,
                'message': n.message,
                'is_read': n.is_read,
                'order_number': n.related_order.order_number if n.related_order else None,
                'created_at': n.created_at,
            })

        return Response({
            'success': True,
            'unread_count': unread_count,
            'notifications': data
        })


class MarkNotificationReadView(APIView):
    """Mark notification as read."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk=None):
        if pk:
            # Mark single notification
            try:
                notif = Notification.objects.get(
                    id=pk,
                    user=request.user
                )
                notif.is_read = True
                notif.save()
            except Notification.DoesNotExist:
                pass
        else:
            # Mark all as read
            Notification.objects.filter(
                user=request.user,
                is_read=False
            ).update(is_read=True)

        return Response({
            'success': True,
            'message': 'Marked as read.'
        })


class UnreadCountView(APIView):
    """Get unread notification count."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        count = Notification.objects.filter(
            user=request.user,
            is_read=False
        ).count()
        return Response({
            'success': True,
            'unread_count': count
        })