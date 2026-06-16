from django.urls import path
from apps.notification import views

urlpatterns = [
    path('', views.NotificationListView.as_view(), name='notification-list'),
    path('unread-count/', views.UnreadCountView.as_view(), name='notification-unread'),
    path('mark-read/', views.MarkNotificationReadView.as_view(), name='notification-mark-all-read'),
    path('<uuid:pk>/mark-read/', views.MarkNotificationReadView.as_view(), name='notification-mark-read'),
]