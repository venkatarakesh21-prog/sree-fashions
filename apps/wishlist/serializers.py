from rest_framework import serializers
from apps.wishlist.models import Wishlist, WishlistItem
from apps.products.serializers import ProductListSerializer


class WishlistItemSerializer(serializers.ModelSerializer):
    product_detail = ProductListSerializer(
        source='product',
        read_only=True
    )

    class Meta:
        model = WishlistItem
        fields = [
            'id', 'product', 'product_detail',
            'variant', 'added_at'
        ]


class WishlistSerializer(serializers.ModelSerializer):
    items = WishlistItemSerializer(many=True, read_only=True)
    total_items = serializers.SerializerMethodField()

    class Meta:
        model = Wishlist
        fields = ['id', 'name', 'items', 'total_items']

    def get_total_items(self, obj):
        return obj.items.count()