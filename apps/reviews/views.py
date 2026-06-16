from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from apps.reviews.models import Review, ReviewImage
from apps.reviews.serializers import ReviewSerializer, CreateReviewSerializer
from apps.products.models import Product
from apps.orders.models import OrderItem


class ProductReviewsView(generics.ListAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Review.objects.filter(
            product__slug=self.kwargs['slug'],
            is_approved=True
        ).select_related('user').prefetch_related('images')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)

        # Rating breakdown
        ratings = {i: 0 for i in range(1, 6)}
        for review in queryset:
            ratings[review.rating] += 1

        avg = (
            sum(r.rating for r in queryset) / queryset.count()
            if queryset.count() > 0 else 0
        )

        return Response({
            'success': True,
            'count': queryset.count(),
            'average_rating': round(avg, 1),
            'rating_breakdown': ratings,
            'reviews': serializer.data,
        })


class CreateReviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request, slug):
        try:
            product = Product.objects.get(
                slug=slug,
                is_active=True
            )
        except Product.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Product not found.',
            }, status=status.HTTP_404_NOT_FOUND)

        if Review.objects.filter(
            product=product,
            user=request.user
        ).exists():
            return Response({
                'success': False,
                'message': 'You have already reviewed this product.',
            }, status=status.HTTP_400_BAD_REQUEST)

        serializer = CreateReviewSerializer(data=request.data)

        if serializer.is_valid():
            # Check verified purchase
            is_verified = OrderItem.objects.filter(
                product=product,
                order__user=request.user,
                order__status='delivered'
            ).exists()

            review = Review.objects.create(
                product=product,
                user=request.user,
                is_verified_purchase=is_verified,
                **serializer.validated_data
            )

            # Handle review images
            images = request.FILES.getlist('images')
            for image in images[:5]:
                ReviewImage.objects.create(
                    review=review,
                    image=image
                )

            return Response({
                'success': True,
                'message': (
                    'Review submitted! '
                    'It will be visible after approval.'
                ),
            }, status=status.HTTP_201_CREATED)

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)