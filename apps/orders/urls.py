"""
Sree Fashions - Orders URL Configuration
"""

from django.urls import path
from apps.orders import views

urlpatterns = [
    # Cart
    path(
        'cart/',
        views.CartView.as_view(),
        name='cart'
    ),
    path(
        'cart/add/',
        views.AddToCartView.as_view(),
        name='cart-add'
    ),
    path(
        'cart/items/<uuid:item_id>/update/',
        views.UpdateCartItemView.as_view(),
        name='cart-item-update'
    ),
    path(
        'cart/items/<uuid:item_id>/remove/',
        views.RemoveFromCartView.as_view(),
        name='cart-item-remove'
    ),
    path(
        'cart/clear/',
        views.ClearCartView.as_view(),
        name='cart-clear'
    ),
    path(
        'cart/apply-coupon/',
        views.ApplyCouponView.as_view(),
        name='cart-apply-coupon'
    ),
    path(
        'cart/remove-coupon/',
        views.RemoveCouponView.as_view(),
        name='cart-remove-coupon'
    ),

    # Orders
    path(
        '',
        views.OrderListView.as_view(),
        name='order-list'
    ),
    path(
        'create/',
        views.CreateOrderView.as_view(),
        name='order-create'
    ),
    path(
        '<str:order_number>/cancel/',
        views.CancelOrderView.as_view(),
        name='order-cancel'
    ),
    path(
        '<str:order_number>/update-status/',
        views.AdminUpdateOrderStatusView.as_view(),
        name='order-update-status'
    ),
    path(
        '<str:order_number>/',
        views.OrderDetailView.as_view(),
        name='order-detail'
    ),
]
