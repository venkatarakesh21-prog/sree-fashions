from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response

from apps.wishlist.models import Wishlist, WishlistItem
from apps.wishlist.serializers import WishlistSerializer
from apps.products.models import Product


class WishlistView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        wishlist, _ = Wishlist.objects.get_or_create(
            user=request.user,
            is_default=True,
            defaults={'name': 'My Wishlist'}
        )
        serializer = WishlistSerializer(
            wishlist,
            context={'request': request}
        )
        return Response({
            'success': True,
            'wishlist': serializer.data,
        })

    def post(self, request):
        product_id = request.data.get('product_id')

        try:
            product = Product.objects.get(
                id=product_id,
                is_active=True
            )
        except Product.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Product not found.',
            }, status=status.HTTP_404_NOT_FOUND)

        wishlist, _ = Wishlist.objects.get_or_create(
            user=request.user,
            is_default=True,
            defaults={'name': 'My Wishlist'}
        )

        item, created = WishlistItem.objects.get_or_create(
            wishlist=wishlist,
            product=product,
        )

        if not created:
            return Response({
                'success': False,
                'message': 'Product already in wishlist.',
            }, status=status.HTTP_400_BAD_REQUEST)

        return Response({
            'success': True,
            'message': 'Added to wishlist!',
            'total_items': wishlist.items.count(),
        }, status=status.HTTP_201_CREATED)

    def delete(self, request):
        product_id = request.data.get('product_id')

        try:
            wishlist = Wishlist.objects.get(
                user=request.user,
                is_default=True
            )
            item = WishlistItem.objects.get(
                wishlist=wishlist,
                product_id=product_id
            )
            item.delete()

            return Response({
                'success': True,
                'message': 'Removed from wishlist!',
                'total_items': wishlist.items.count(),
            })
        except (Wishlist.DoesNotExist, WishlistItem.DoesNotExist):
            return Response({
                'success': False,
                'message': 'Item not found in wishlist.',
            }, status=status.HTTP_404_NOT_FOUND)