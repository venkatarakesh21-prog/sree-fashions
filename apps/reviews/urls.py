from django.urls import path
from apps.reviews import views

urlpatterns = [
    path(
        '<slug:slug>/',
        views.ProductReviewsView.as_view(),
        name='product-reviews'
    ),
    path(
        '<slug:slug>/create/',
        views.CreateReviewView.as_view(),
        name='create-review'
    ),
]