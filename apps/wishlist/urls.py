from django.urls import path
from apps.wishlist import views

urlpatterns = [
    path('', views.WishlistView.as_view(), name='wishlist'),
]