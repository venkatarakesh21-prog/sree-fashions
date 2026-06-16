"""
Sree Fashions - Products API Views
"""

from rest_framework import status, generics, permissions, filters
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q, Avg, Count
from django.utils import timezone

from apps.products.models import (
    Category, Product, ProductImage,
    ProductVariant, Size, Color, Tag
)
from apps.products.serializers import (
    CategorySerializer, CategoryCreateSerializer,
    ProductListSerializer, ProductDetailSerializer,
    ProductCreateUpdateSerializer, ProductImageSerializer,
    ProductVariantSerializer, ProductVariantCreateSerializer,
    SizeSerializer, ColorSerializer, TagSerializer
)
from apps.products.filters import ProductFilter


# ============================================================
# PERMISSION CLASSES
# ============================================================

class IsAdminOrReadOnly(permissions.BasePermission):
    """Allow read to all, write to admin only."""

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user and request.user.is_staff


# ============================================================
# CATEGORY VIEWS
# ============================================================

class CategoryListView(generics.ListAPIView):
    """List all active categories."""

    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        queryset = Category.objects.filter(
            is_active=True,
            parent=None
        ).prefetch_related('children')

        gender = self.request.query_params.get('gender')
        if gender:
            queryset = queryset.filter(
                Q(gender=gender) | Q(gender='unisex')
            )
        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(
            queryset,
            many=True,
            context={'request': request}
        )
        return Response({
            'success': True,
            'count': queryset.count(),
            'categories': serializer.data,
        })


class CategoryDetailView(generics.RetrieveAPIView):
    """Get single category details."""

    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = 'slug'
    queryset = Category.objects.filter(is_active=True)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(
            instance,
            context={'request': request}
        )
        return Response({
            'success': True,
            'category': serializer.data,
        })


# ============================================================
# PRODUCT VIEWS
# ============================================================

class ProductListView(generics.ListCreateAPIView):
    """List all active products with filtering and create new products."""

    serializer_class = ProductListSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_class = ProductFilter
    search_fields = [
        'name', 'description', 'brand',
        'category__name', 'tags__name'
    ]
    ordering_fields = [
        'price', 'created_at',
        'discount_price', 'name'
    ]
    ordering = ['-created_at']

    def get_queryset(self):
        return Product.objects.filter(
            is_active=True
        ).select_related(
            'category'
        ).prefetch_related(
            'images', 'variants', 'tags', 'reviews'
        )

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)

        if page is not None:
            serializer = self.get_serializer(
                page,
                many=True,
                context={'request': request}
            )
            paginated_response = self.get_paginated_response(
                serializer.data
            )
            return Response({
                'success': True,
                'count': paginated_response.data['count'],
                'next': paginated_response.data['next'],
                'previous': paginated_response.data['previous'],
                'products': paginated_response.data['results'],
            })

        serializer = self.get_serializer(
            queryset,
            many=True,
            context={'request': request}
        )
        return Response({
            'success': True,
            'count': queryset.count(),
            'products': serializer.data,
        })

    def create(self, request, *args, **kwargs):
        serializer = ProductCreateUpdateSerializer(data=request.data)
        if serializer.is_valid():
            product = serializer.save()
            detail_serializer = ProductDetailSerializer(
                product,
                context={'request': request}
            )
            return Response({
                'success': True,
                'message': 'Product created successfully!',
                'id': str(product.id),
                'product': detail_serializer.data,
            }, status=status.HTTP_201_CREATED)

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)


class ProductDetailView(generics.RetrieveAPIView):
    """Get single product details."""

    serializer_class = ProductDetailSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = 'slug'

    def get_queryset(self):
        return Product.objects.filter(
            is_active=True
        ).select_related(
            'category'
        ).prefetch_related(
            'images', 'variants__size',
            'variants__color', 'tags',
            'reviews'
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()

        # Track recently viewed
        if request.user.is_authenticated:
            recently_viewed = request.user.recently_viewed or []
            product_id = str(instance.id)
            if product_id in recently_viewed:
                recently_viewed.remove(product_id)
            recently_viewed.insert(0, product_id)
            request.user.recently_viewed = recently_viewed[:10]
            request.user.save(update_fields=['recently_viewed'])

        # Track product view in analytics
        try:
            from apps.analytics.models import ProductView
            ProductView.objects.create(
                product=instance,
                user=request.user if request.user.is_authenticated else None,
                session_key=request.session.session_key or '',
                ip_address=request.META.get('REMOTE_ADDR'),
                user_agent=request.META.get('HTTP_USER_AGENT', '')[:500]
            )
        except Exception:
            pass

        serializer = self.get_serializer(
            instance,
            context={'request': request}
        )
        return Response({
            'success': True,
            'product': serializer.data,
        })


class FeaturedProductsView(generics.ListAPIView):
    """Get featured products."""

    serializer_class = ProductListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Product.objects.filter(
            is_active=True,
            is_featured=True
        ).prefetch_related('images', 'variants')[:12]

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(
            queryset,
            many=True,
            context={'request': request}
        )
        return Response({
            'success': True,
            'products': serializer.data,
        })


class NewArrivalsView(generics.ListAPIView):
    """Get new arrival products."""

    serializer_class = ProductListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Product.objects.filter(
            is_active=True,
            is_new_arrival=True
        ).prefetch_related('images', 'variants')[:12]

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(
            queryset,
            many=True,
            context={'request': request}
        )
        return Response({
            'success': True,
            'products': serializer.data,
        })


class BestSellersView(generics.ListAPIView):
    """Get best seller products."""

    serializer_class = ProductListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Product.objects.filter(
            is_active=True,
            is_best_seller=True
        ).prefetch_related('images', 'variants')[:12]

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(
            queryset,
            many=True,
            context={'request': request}
        )
        return Response({
            'success': True,
            'products': serializer.data,
        })


class FlashSaleView(generics.ListAPIView):
    """Get flash sale products."""

    serializer_class = ProductListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Product.objects.filter(
            is_active=True,
            is_flash_sale=True,
            flash_sale_end__gt=timezone.now()
        ).prefetch_related('images', 'variants')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(
            queryset,
            many=True,
            context={'request': request}
        )
        return Response({
            'success': True,
            'products': serializer.data,
        })


class SearchProductsView(generics.ListAPIView):
    """Search products."""

    serializer_class = ProductListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        query = self.request.query_params.get('q', '')
        if not query:
            return Product.objects.none()

        return Product.objects.filter(
            is_active=True
        ).filter(
            Q(name__icontains=query) |
            Q(description__icontains=query) |
            Q(brand__icontains=query) |
            Q(category__name__icontains=query) |
            Q(tags__name__icontains=query)
        ).distinct().prefetch_related('images', 'variants')

    def list(self, request, *args, **kwargs):
        query = request.query_params.get('q', '')
        queryset = self.get_queryset()
        serializer = self.get_serializer(
            queryset,
            many=True,
            context={'request': request}
        )
        return Response({
            'success': True,
            'query': query,
            'count': queryset.count(),
            'products': serializer.data,
        })


class RecentlyViewedView(APIView):
    """Get recently viewed products."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        recently_viewed_ids = request.user.recently_viewed or []
        products = []

        for product_id in recently_viewed_ids[:10]:
            try:
                product = Product.objects.get(
                    id=product_id,
                    is_active=True
                )
                products.append(product)
            except Product.DoesNotExist:
                continue

        serializer = ProductListSerializer(
            products,
            many=True,
            context={'request': request}
        )
        return Response({
            'success': True,
            'products': serializer.data,
        })


# ============================================================
# PRODUCT IMAGE VIEWS
# ============================================================

class ProductImageUploadView(APIView):
    """Upload product images (Admin only)."""

    permission_classes = [permissions.IsAdminUser]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, product_id):
        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Product not found.',
            }, status=status.HTTP_404_NOT_FOUND)

        images = request.FILES.getlist('images')
        if not images:
            return Response({
                'success': False,
                'message': 'No images provided.',
            }, status=status.HTTP_400_BAD_REQUEST)

        created_images = []
        for index, image in enumerate(images):
            is_primary = (
                index == 0 and
                not product.images.filter(is_primary=True).exists()
            )
            product_image = ProductImage.objects.create(
                product=product,
                image=image,
                alt_text=f"{product.name} - Image {index + 1}",
                is_primary=is_primary,
                display_order=product.images.count() + index
            )
            created_images.append(product_image)

        serializer = ProductImageSerializer(
            created_images,
            many=True,
            context={'request': request}
        )
        return Response({
            'success': True,
            'message': f'{len(created_images)} image(s) uploaded!',
            'images': serializer.data,
        }, status=status.HTTP_201_CREATED)

    def delete(self, request, product_id):
        image_id = request.data.get('image_id')
        try:
            image = ProductImage.objects.get(
                id=image_id,
                product_id=product_id
            )
            image.delete()
            return Response({
                'success': True,
                'message': 'Image deleted successfully!',
            })
        except ProductImage.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Image not found.',
            }, status=status.HTTP_404_NOT_FOUND)


# ============================================================
# SIZE & COLOR VIEWS
# ============================================================

class SizeListView(generics.ListAPIView):
    """List all sizes."""

    serializer_class = SizeSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        queryset = Size.objects.all()
        size_type = self.request.query_params.get('type')
        if size_type:
            queryset = queryset.filter(size_type=size_type)
        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'success': True,
            'sizes': serializer.data,
        })


class ColorListView(generics.ListAPIView):
    """List all colors."""

    serializer_class = ColorSerializer
    permission_classes = [permissions.AllowAny]
    queryset = Color.objects.all()

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'success': True,
            'colors': serializer.data,
        })
    
class ProductCreateView(APIView):
    """Create Product (Admin only)."""

    permission_classes = [permissions.IsAdminUser]
    parser_classes = [JSONParser, FormParser, MultiPartParser]

    def post(self, request):
        serializer = ProductCreateUpdateSerializer(data=request.data)
        if serializer.is_valid():
            product = serializer.save()
            return Response({
                'success': True,
                'message': 'Product created successfully!',
                'id': str(product.id),
                'product': ProductDetailSerializer(
                    product,
                    context={'request': request}
                ).data,
            }, status=status.HTTP_201_CREATED)

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)
    
class ProductUpdateView(APIView):
    """Update Product (Admin only)."""

    permission_classes = [permissions.IsAdminUser]
    parser_classes = [JSONParser, FormParser, MultiPartParser]

    def put(self, request, product_id):
        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Product not found.',
            }, status=status.HTTP_404_NOT_FOUND)

        serializer = ProductCreateUpdateSerializer(
            product,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            product = serializer.save()
            return Response({
                'success': True,
                'message': 'Product updated successfully!',
                'id': str(product.id),
                'product': ProductDetailSerializer(
                    product,
                    context={'request': request}
                ).data,
            })

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)


class ProductDeleteView(APIView):
    """Delete Product (Admin only)."""

    permission_classes = [permissions.IsAdminUser]

    def delete(self, request, product_id):
        try:
            product = Product.objects.get(id=product_id)
            name = product.name
            product.delete()
            return Response({
                'success': True,
                'message': f'Product "{name}" deleted successfully.',
            })
        except Product.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Product not found.',
            }, status=status.HTTP_404_NOT_FOUND)