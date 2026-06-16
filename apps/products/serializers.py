"""
Sree Fashions - Products Serializers
"""

from django.utils.text import slugify
from rest_framework import serializers
from apps.products.models import (
    Category, Tag, Product, ProductImage,
    Size, Color, ProductVariant
)


class NullablePrimaryKeyRelatedField(serializers.PrimaryKeyRelatedField):
    """Allow empty or zero category values to resolve to None."""

    def to_internal_value(self, data):
        if data in [None, '', 0, '0']:
            return None
        return super().to_internal_value(data)


# ============================================================
# CATEGORY SERIALIZERS
# ============================================================

class CategoryChildSerializer(serializers.ModelSerializer):
    """Serializer for child categories."""

    class Meta:
        model = Category
        fields = [
            'id', 'name', 'slug', 'gender',
            'image', 'icon', 'is_featured'
        ]


class CategorySerializer(serializers.ModelSerializer):
    """Serializer for categories with children."""

    children = CategoryChildSerializer(many=True, read_only=True)
    product_count = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            'id', 'name', 'slug', 'description',
            'parent', 'gender', 'image', 'image_url',
            'icon', 'is_active', 'is_featured',
            'display_order', 'children', 'product_count'
        ]

    def get_product_count(self, obj):
        return obj.products.filter(is_active=True).count()

    def get_image_url(self, obj):
        request = self.context.get('request')
        if obj.image:
            if request:
                return request.build_absolute_uri(obj.image.url)
            return obj.image.url
        return '/static/images/category-placeholder.png'


class CategoryCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating categories."""

    class Meta:
        model = Category
        fields = [
            'name', 'slug', 'description', 'parent',
            'gender', 'image', 'icon', 'is_active',
            'is_featured', 'display_order'
        ]

    def validate_slug(self, value):
        instance = self.instance
        if Category.objects.filter(
            slug=value
        ).exclude(
            pk=instance.pk if instance else None
        ).exists():
            raise serializers.ValidationError(
                "Category with this slug already exists."
            )
        return value


# ============================================================
# TAG SERIALIZERS
# ============================================================

class TagSerializer(serializers.ModelSerializer):
    """Serializer for tags."""

    class Meta:
        model = Tag
        fields = ['id', 'name', 'slug']


# ============================================================
# SIZE & COLOR SERIALIZERS
# ============================================================

class SizeSerializer(serializers.ModelSerializer):
    """Serializer for sizes."""

    class Meta:
        model = Size
        fields = ['id', 'name', 'size_type', 'display_order']


class ColorSerializer(serializers.ModelSerializer):
    """Serializer for colors."""

    class Meta:
        model = Color
        fields = ['id', 'name', 'hex_code', 'display_order']


# ============================================================
# PRODUCT IMAGE SERIALIZERS
# ============================================================

class ProductImageSerializer(serializers.ModelSerializer):
    """Serializer for product images."""

    image_url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = [
            'id', 'image', 'image_url',
            'alt_text', 'is_primary', 'display_order'
        ]

    def get_image_url(self, obj):
        request = self.context.get('request')
        if obj.image:
            if request:
                return request.build_absolute_uri(obj.image.url)
            return obj.image.url
        return '/static/images/product-placeholder.png'


# ============================================================
# PRODUCT VARIANT SERIALIZERS
# ============================================================

class ProductVariantSerializer(serializers.ModelSerializer):
    """Serializer for product variants."""

    size_detail = SizeSerializer(source='size', read_only=True)
    color_detail = ColorSerializer(source='color', read_only=True)
    is_in_stock = serializers.BooleanField(read_only=True)
    total_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    variant_image_url = serializers.SerializerMethodField()

    class Meta:
        model = ProductVariant
        fields = [
            'id', 'size', 'size_detail', 'color',
            'color_detail', 'sku', 'stock',
            'additional_price', 'total_price',
            'variant_image', 'variant_image_url',
            'is_active', 'is_in_stock'
        ]

    def get_variant_image_url(self, obj):
        request = self.context.get('request')
        if obj.variant_image:
            if request:
                return request.build_absolute_uri(
                    obj.variant_image.url
                )
            return obj.variant_image.url
        return None


class ProductVariantCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating product variants."""

    class Meta:
        model = ProductVariant
        fields = [
            'size', 'color', 'sku', 'stock',
            'additional_price', 'variant_image', 'is_active'
        ]

    def validate_sku(self, value):
        instance = self.instance
        if ProductVariant.objects.filter(
            sku=value
        ).exclude(
            pk=instance.pk if instance else None
        ).exists():
            raise serializers.ValidationError(
                "Variant with this SKU already exists."
            )
        return value


# ============================================================
# PRODUCT SERIALIZERS
# ============================================================

class ProductListSerializer(serializers.ModelSerializer):
    """Serializer for product listing (minimal data)."""

    category_name = serializers.SerializerMethodField(
        source='category.name',
        read_only=True
    )
    thumbnail = serializers.SerializerMethodField()
    effective_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    discount_percentage = serializers.IntegerField(read_only=True)
    average_rating = serializers.FloatField(read_only=True)
    review_count = serializers.IntegerField(read_only=True)
    is_in_stock = serializers.BooleanField(read_only=True)
    available_colors = serializers.SerializerMethodField()
    available_sizes = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'short_description',
            'category', 'category_name', 'gender',
            'brand', 'price', 'discount_price',
            'effective_price', 'discount_percentage',
            'thumbnail', 'is_active', 'is_featured',
            'is_new_arrival', 'is_best_seller',
            'is_flash_sale', 'flash_sale_end',
            'average_rating', 'review_count',
            'is_in_stock', 'available_colors',
            'available_sizes', 'created_at'
        ]

    def get_thumbnail(self, obj):
        request = self.context.get('request')
        image = obj.images.filter(is_primary=True).first()
        if not image:
            image = obj.images.first()
        if image:
            if request:
                return request.build_absolute_uri(image.image.url)
            return image.image.url
        return '/static/images/product-placeholder.png'

    def get_available_colors(self, obj):
        colors = Color.objects.filter(
            variants__product=obj,
            variants__is_active=True,
            variants__stock__gt=0
        ).distinct()
        return ColorSerializer(colors, many=True).data

    def get_available_sizes(self, obj):
        sizes = Size.objects.filter(
            variants__product=obj,
            variants__is_active=True,
            variants__stock__gt=0
        ).distinct()
        return SizeSerializer(sizes, many=True).data
    def get_category_name(self, obj):
        if obj.category:
            return obj.category.name
        return None


class ProductDetailSerializer(serializers.ModelSerializer):
    """Serializer for product detail (full data)."""

    category_detail = CategorySerializer(
        source='category',
        read_only=True
    )
    tags = TagSerializer(many=True, read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    effective_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    discount_percentage = serializers.IntegerField(read_only=True)
    average_rating = serializers.FloatField(read_only=True)
    review_count = serializers.IntegerField(read_only=True)
    is_in_stock = serializers.BooleanField(read_only=True)
    thumbnail = serializers.SerializerMethodField()
    related_products = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'description',
            'short_description', 'category', 'category_detail',
            'gender', 'brand', 'material', 'care_instructions',
            'tags', 'price', 'discount_price', 'effective_price',
            'discount_percentage', 'tax_percentage',
            'is_active', 'is_featured', 'is_new_arrival',
            'is_best_seller', 'is_flash_sale', 'flash_sale_end',
            'images', 'thumbnail', 'variants',
            'average_rating', 'review_count', 'is_in_stock',
            'related_products', 'created_at', 'updated_at'
        ]

    def get_thumbnail(self, obj):
        request = self.context.get('request')
        image = obj.images.filter(is_primary=True).first()
        if not image:
            image = obj.images.first()
        if image:
            if request:
                return request.build_absolute_uri(image.image.url)
            return image.image.url
        return '/static/images/product-placeholder.png'

    def get_related_products(self, obj):
        related = Product.objects.filter(
            category=obj.category,
            is_active=True
        ).exclude(id=obj.id)[:4]
        return ProductListSerializer(
            related,
            many=True,
            context=self.context
        ).data


class ProductCreateUpdateSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating products (Admin)."""

    slug = serializers.CharField(required=False, allow_blank=True)
    category = NullablePrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        allow_null=True,
        required=False
    )
    tag_names = serializers.ListField(
        child=serializers.CharField(),
        write_only=True,
        required=False
    )
    variants_data = serializers.ListField(
        child=serializers.DictField(),
        write_only=True,
        required=False
    )

    class Meta:
        model = Product
        fields = [
            'name', 'slug', 'description', 'short_description',
            'category', 'gender', 'brand', 'material',
            'care_instructions', 'tag_names', 'price',
            'discount_price', 'tax_percentage', 'is_active',
            'is_featured', 'is_new_arrival', 'is_best_seller',
            'is_flash_sale', 'flash_sale_end', 'variants_data',
        ]

    def validate(self, attrs):
        price = attrs.get('price')
        discount_price = attrs.get('discount_price')
        if discount_price and price and discount_price >= price:
            raise serializers.ValidationError({
                'discount_price': (
                    'Discount price must be less than original price.'
                )
            })

        if not attrs.get('slug'):
            name = attrs.get('name') or (
                self.instance.name if self.instance else None
            )
            if name:
                attrs['slug'] = self._generate_unique_slug(name)

        return attrs

    def _generate_unique_slug(self, name):
        base_slug = slugify(name)
        slug = base_slug
        suffix = 1
        while Product.objects.filter(
            slug=slug
        ).exclude(
            pk=self.instance.pk if self.instance else None
        ).exists():
            suffix += 1
            slug = f"{base_slug}-{suffix}"
        return slug

    def _create_variants(self, product, variants_data):
        """Create variants for the product."""
        for variant_data in variants_data:
            try:
                size_name = variant_data.get('size_name', '').strip()
                color_name = variant_data.get('color_name', '').strip()
                color_hex = variant_data.get('color_hex', '').strip()
                sku = variant_data.get('sku', '').strip()
                stock = int(variant_data.get('stock', 0))
                additional_price = float(
                    variant_data.get('additional_price', 0)
                )

                if not sku:
                    continue

                # Get or create size
                size_obj = None
                if size_name:
                    size_obj, _ = Size.objects.get_or_create(
                        name=size_name,
                        defaults={
                            'size_type': 'clothing',
                            'display_order': 99
                        }
                    )

                # Get or create color
                color_obj = None
                if color_name:
                    color_obj, _ = Color.objects.get_or_create(
                        name=color_name,
                        defaults={
                            'hex_code': color_hex or '#000000',
                            'display_order': 99
                        }
                    )

                # Create variant
                ProductVariant.objects.create(
                    product=product,
                    size=size_obj,
                    color=color_obj,
                    sku=sku,
                    stock=stock,
                    additional_price=additional_price,
                    is_active=True,
                )
            except Exception as e:
                print(f"Variant creation error: {e}")
                continue

    def create(self, validated_data):
        tag_names = validated_data.pop('tag_names', [])
        variants_data = validated_data.pop('variants_data', [])

        product = Product.objects.create(**validated_data)

        # Create tags
        for tag_name in tag_names:
            tag, _ = Tag.objects.get_or_create(
                name=tag_name.strip().lower()
            )
            product.tags.add(tag)

        # Create variants
        if variants_data:
            self._create_variants(product, variants_data)

        return product

    def update(self, instance, validated_data):
        tag_names = validated_data.pop('tag_names', None)
        variants_data = validated_data.pop('variants_data', None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if tag_names is not None:
            instance.tags.clear()
            for tag_name in tag_names:
                tag, _ = Tag.objects.get_or_create(
                    name=tag_name.strip().lower()
                )
                instance.tags.add(tag)

        # Add new variants if provided
        if variants_data:
            self._create_variants(instance, variants_data)

        return instance