"""
Sree Fashions - Products URL Configuration
"""

from django.urls import path
from apps.products import views

urlpatterns = [
    # Categories
    path('categories/',
        views.CategoryListView.as_view(),
        name='category-list'),
    path('categories/<slug:slug>/',
        views.CategoryDetailView.as_view(),
        name='category-detail'),

    # Special Product Lists
    path('search/',
        views.SearchProductsView.as_view(),
        name='product-search'),
    path('featured/',
        views.FeaturedProductsView.as_view(),
        name='featured-products'),
    path('new-arrivals/',
        views.NewArrivalsView.as_view(),
        name='new-arrivals'),
    path('best-sellers/',
        views.BestSellersView.as_view(),
        name='best-sellers'),
    path('flash-sale/',
        views.FlashSaleView.as_view(),
        name='flash-sale'),
    path('recently-viewed/',
        views.RecentlyViewedView.as_view(),
        name='recently-viewed'),

    # Attributes
    path('attributes/sizes/',
        views.SizeListView.as_view(),
        name='size-list'),
    path('attributes/colors/',
        views.ColorListView.as_view(),
        name='color-list'),

    # Product CRUD - Admin
    path('',
        views.ProductListView.as_view(),
        name='product-list'),
    path('create/',
        views.ProductCreateView.as_view(),
        name='product-create'),
    path('<uuid:product_id>/update/',
        views.ProductUpdateView.as_view(),
        name='product-update'),
    path('<uuid:product_id>/delete/',
        views.ProductDeleteView.as_view(),
        name='product-delete'),
    path('<uuid:product_id>/images/',
        views.ProductImageUploadView.as_view(),
        name='product-images'),

    # Product Detail (MUST BE LAST)
    path('<slug:slug>/',
        views.ProductDetailView.as_view(),
        name='product-detail'),
]