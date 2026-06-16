"""
Sree Fashions - Products Filters
"""

import django_filters
from django.db.models import Q
from apps.products.models import Product, Category


class ProductFilter(django_filters.FilterSet):
    """Advanced Product Filtering."""

    # Price Range
    min_price = django_filters.NumberFilter(
        field_name='price',
        lookup_expr='gte',
        label='Min Price'
    )
    max_price = django_filters.NumberFilter(
        field_name='price',
        lookup_expr='lte',
        label='Max Price'
    )

    # Category
    category = django_filters.CharFilter(
        field_name='category__slug',
        lookup_expr='exact',
        label='Category Slug'
    )

    # Gender
    gender = django_filters.ChoiceFilter(
        choices=[
            ('men', 'Men'),
            ('women', 'Women'),
            ('kids', 'Kids'),
            ('unisex', 'Unisex'),
        ]
    )

    # Size Filter
    size = django_filters.CharFilter(
        method='filter_by_size',
        label='Size'
    )

    # Color Filter
    color = django_filters.CharFilter(
        method='filter_by_color',
        label='Color'
    )

    # Brand
    brand = django_filters.CharFilter(
        field_name='brand',
        lookup_expr='icontains'
    )

    # Status Flags
    is_featured = django_filters.BooleanFilter()
    is_new_arrival = django_filters.BooleanFilter()
    is_best_seller = django_filters.BooleanFilter()
    is_flash_sale = django_filters.BooleanFilter()
    in_stock = django_filters.BooleanFilter(
        method='filter_in_stock',
        label='In Stock'
    )

    class Meta:
        model = Product
        fields = [
            'gender', 'brand', 'is_featured',
            'is_new_arrival', 'is_best_seller', 'is_flash_sale'
        ]

    def filter_by_size(self, queryset, name, value):
        return queryset.filter(
            variants__size__name__iexact=value,
            variants__is_active=True,
            variants__stock__gt=0
        ).distinct()

    def filter_by_color(self, queryset, name, value):
        return queryset.filter(
            variants__color__name__icontains=value,
            variants__is_active=True
        ).distinct()

    def filter_in_stock(self, queryset, name, value):
        if value:
            return queryset.filter(
                variants__stock__gt=0,
                variants__is_active=True
            ).distinct()
        return queryset