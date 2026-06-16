"""
Sree Fashions - Core URL Configuration (With Admin Protection)
"""

from django.urls import path
from django.views.generic import TemplateView
from apps.core import views, admin_views

urlpatterns = [

    # ==========================================
    # STORE PAGES (Public)
    # ==========================================
    path('',
        TemplateView.as_view(template_name='index.html'),
        name='home'),
    path('shop/',
        TemplateView.as_view(template_name='pages/shop.html'),
        name='shop'),
    path('search/',
        TemplateView.as_view(template_name='pages/search.html'),
        name='search'),
    path('product/<slug:slug>/',
        TemplateView.as_view(template_name='pages/product_detail.html'),
        name='product-detail'),
    path('cart/',
        TemplateView.as_view(template_name='pages/cart.html'),
        name='cart-page'),
    path('checkout/',
        TemplateView.as_view(template_name='pages/checkout.html'),
        name='checkout'),
    path('payment/<str:order_number>/',
        TemplateView.as_view(template_name='pages/payment.html'),
        name='payment'),
    path('orders/',
        TemplateView.as_view(template_name='pages/orders.html'),
        name='orders'),
    path('orders/<str:order_number>/',
        TemplateView.as_view(template_name='pages/order_detail.html'),
        name='order-detail'),
    path('profile/',
        TemplateView.as_view(template_name='pages/profile.html'),
        name='profile'),
    path('wishlist/',
        TemplateView.as_view(template_name='pages/wishlist.html'),
        name='wishlist-page'),
    path('compare/',
        TemplateView.as_view(template_name='pages/compare.html'),
        name='compare'),
    path('about/',
        TemplateView.as_view(template_name='pages/about.html'),
        name='about'),
    path('contact/',
        TemplateView.as_view(template_name='pages/contact.html'),
        name='contact'),
    path('offline/',
        TemplateView.as_view(template_name='pages/offline.html'),
        name='offline'),

    # ==========================================
    # POLICY PAGES (Public)
    # ==========================================
    path('faq/', views.faq_view, name='faq'),
    path('privacy-policy/',
        views.privacy_policy_view, name='privacy-policy'),
    path('terms/', views.terms_view, name='terms'),
    path('return-policy/',
        views.return_policy_view, name='return-policy'),
    path('shipping-policy/',
        views.shipping_policy_view, name='shipping-policy'),

    # ==========================================
    # ADMIN DASHBOARD (Protected - Staff Only)
    # ==========================================
    path('admin-panel/',
        admin_views.admin_dashboard,
        name='admin-dashboard'),
    path('admin-panel/orders/',
        admin_views.admin_orders,
        name='admin-orders'),
    path('admin-panel/payments/',
        admin_views.admin_payments,
        name='admin-payments'),
    path('admin-panel/products/',
        admin_views.admin_products,
        name='admin-products'),
    path('admin-panel/products/add/',
        admin_views.admin_add_product,
        name='admin-add-product'),
    path('admin-panel/upi-settings/',
        admin_views.admin_upi_settings,
        name='admin-upi-settings'),

    # NEW: Edit product URL
    path('admin-panel/products/edit/<uuid:product_id>/',
        admin_views.admin_edit_product,
        name='admin-edit-product'),

    path('admin-panel/categories/',
        admin_views.admin_categories,
        name='admin-categories'),
    path('admin-panel/coupons/',
        admin_views.admin_coupons,
        name='admin-coupons'),
    path('admin-panel/reviews/',
        admin_views.admin_reviews,
        name='admin-reviews'),
    path('admin-panel/users/',
        admin_views.admin_users,
        name='admin-users'),
    path('admin-panel/analytics/',
        admin_views.admin_analytics,
        name='admin-analytics'), ]