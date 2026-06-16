from django.urls import path
from apps.analytics import views

urlpatterns = [
    path('dashboard/', views.DashboardStatsView.as_view(), name='analytics-dashboard'),
    path('sales/', views.SalesReportView.as_view(), name='analytics-sales'),
]