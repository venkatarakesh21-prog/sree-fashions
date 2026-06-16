"""
Sree Fashions - Reviews Admin
"""

from django.contrib import admin
from apps.reviews.models import Review, ReviewImage


class ReviewImageInline(admin.TabularInline):
    model = ReviewImage
    extra = 0
    readonly_fields = ['image']


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = [
        'product', 'user', 'rating',
        'title', 'is_approved',
        'is_verified_purchase', 'created_at'
    ]
    list_filter = ['rating', 'is_approved', 'is_verified_purchase']
    search_fields = ['product__name', 'user__email', 'comment']
    list_editable = ['is_approved']
    readonly_fields = ['created_at', 'updated_at', 'id']
    inlines = [ReviewImageInline]
    actions = ['approve_reviews', 'disapprove_reviews']

    def approve_reviews(self, request, queryset):
        queryset.update(is_approved=True)
        self.message_user(request, f'{queryset.count()} reviews approved.')
    approve_reviews.short_description = 'Approve selected reviews'

    def disapprove_reviews(self, request, queryset):
        queryset.update(is_approved=False)
        self.message_user(request, f'{queryset.count()} reviews disapproved.')
    disapprove_reviews.short_description = 'Disapprove selected reviews'