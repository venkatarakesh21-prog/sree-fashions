"""
Sree Fashions - Payments URL Configuration
"""

from django.urls import path
from apps.payments import views

urlpatterns = [
    # ==========================================
    # UPI SETTINGS (Admin)
    # ==========================================
    path('upi-settings/',
        views.UPISettingsListView.as_view(),
        name='upi-settings-list'),
    path('upi-settings/create/',
        views.UPISettingsCreateView.as_view(),
        name='upi-settings-create'),
    path('upi-settings/<int:pk>/',
        views.UPISettingsDetailView.as_view(),
        name='upi-settings-detail'),
    path('upi-settings/<int:pk>/set-active/',
        views.UPISetActiveView.as_view(),
        name='upi-set-active'),

    # ==========================================
    # PAYMENTS
    # ==========================================
    path('<str:order_number>/',
        views.GetPaymentDetailsView.as_view(),
        name='payment-details'),
    path('<str:order_number>/submit/',
        views.SubmitPaymentView.as_view(),
        name='payment-submit'),
    path('<str:order_number>/status/',
        views.PaymentStatusView.as_view(),
        name='payment-status'),
    path('<str:order_number>/admin-verify/',
        views.AdminVerifyPaymentView.as_view(),
        name='payment-admin-verify'),
]