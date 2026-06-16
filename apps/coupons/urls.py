from django.urls import path
from apps.coupons import views

urlpatterns = [
    path('validate/', views.ValidateCouponView.as_view(), name='coupon-validate'),
    path('', views.CouponListView.as_view(), name='coupon-list'),
    path('<uuid:pk>/', views.CouponDetailView.as_view(), name='coupon-detail'),
]