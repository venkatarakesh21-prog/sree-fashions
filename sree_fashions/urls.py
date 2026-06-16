"""
Sree Fashions - Main URL Configuration
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from apps.core import views as core_views

urlpatterns = [
    # Django Admin
    path('admin/', admin.site.urls),

    # Frontend Pages & Core APIs
    path('', include('apps.core.urls')),

    # API Routes v1
    path('api/v1/', include([
        # Authentication
        path('auth/', include('apps.users.urls')),

        # Products & Categories
        path('products/', include('apps.products.urls')),

        # Orders & Cart
        path('orders/', include('apps.orders.urls')),

        # Payments (UPI)
        path('payments/', include('apps.payments.urls')),

        # Wishlist
        path('wishlist/', include('apps.wishlist.urls')),

        # Reviews
        path('reviews/', include('apps.reviews.urls')),

        # Coupons
        path('coupons/', include('apps.coupons.urls')),

        # Analytics
        path('analytics/', include('apps.analytics.urls')),

        # Notifications
        path('notifications/', include('apps.notification.urls')),

        # Core APIs
        path('core/newsletter/subscribe/',
            core_views.NewsletterSubscribeView.as_view(),
            name='api-newsletter'),
        path('core/contact/',
            core_views.ContactMessageView.as_view(),
            name='api-contact'),
    ])),

    # Social Auth
    path('accounts/', include('allauth.urls')),

    # PWA
    path('', include('pwa.urls')),
]

# Serve media and static files in development
if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )
    urlpatterns += static(
        settings.STATIC_URL,
        document_root=settings.STATIC_ROOT
    )

# Error Handlers
handler404 = 'apps.core.views.handler404'
handler500 = 'apps.core.views.handler500'

# Admin customization
admin.site.site_header = "Sree Fashions Admin"
admin.site.site_title = "Sree Fashions"
admin.site.index_title = "Welcome to Sree Fashions Dashboard"
