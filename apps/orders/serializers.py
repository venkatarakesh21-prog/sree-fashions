"""
Sree Fashions - Orders Serializers
"""

from rest_framework import serializers
from apps.orders.models import Cart, CartItem, Order, OrderItem, OrderStatusHistory
from apps.products.serializers import ProductListSerializer, ProductVariantSerializer


class CartItemSerializer(serializers.ModelSerializer):
    """Serializer for cart items."""

    product_detail = ProductListSerializer(
        source='product',
        read_only=True
    )
    variant_detail = ProductVariantSerializer(
        source='variant',
        read_only=True
    )
    unit_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    total_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    product_name = serializers.CharField(
        source='product.name',
        read_only=True
    )
    product_thumbnail = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = [
            'id', 'product', 'product_name',
            'product_thumbnail', 'product_detail',
            'variant', 'variant_detail',
            'quantity', 'unit_price', 'total_price',
            'added_at'
        ]
        read_only_fields = ['id', 'added_at']

    def get_product_thumbnail(self, obj):
        request = self.context.get('request')
        image = obj.product.images.filter(is_primary=True).first()
        if not image:
            image = obj.product.images.first()
        if image and request:
            return request.build_absolute_uri(image.image.url)
        return '/static/images/product-placeholder.png'


class AddToCartSerializer(serializers.Serializer):
    """Serializer for adding items to cart."""

    product_id = serializers.UUIDField(required=True)
    variant_id = serializers.UUIDField(required=False, allow_null=True)
    quantity = serializers.IntegerField(min_value=1, default=1)

    def validate(self, attrs):
        from apps.products.models import Product, ProductVariant

        try:
            product = Product.objects.get(
                id=attrs['product_id'],
                is_active=True
            )
            attrs['product'] = product
        except Product.DoesNotExist:
            raise serializers.ValidationError({
                'product_id': 'Product not found.'
            })

        variant_id = attrs.get('variant_id')
        if variant_id:
            try:
                variant = ProductVariant.objects.get(
                    id=variant_id,
                    product=product,
                    is_active=True
                )
                if variant.stock < attrs['quantity']:
                    raise serializers.ValidationError({
                        'quantity': (
                            f'Only {variant.stock} items available in stock.'
                        )
                    })
                attrs['variant'] = variant
            except ProductVariant.DoesNotExist:
                raise serializers.ValidationError({
                    'variant_id': 'Product variant not found.'
                })

        return attrs


class CartSerializer(serializers.ModelSerializer):
    """Serializer for cart."""

    items = CartItemSerializer(many=True, read_only=True)
    total_items = serializers.IntegerField(read_only=True)
    subtotal = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    shipping_charge = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    total = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    coupon_code = serializers.SerializerMethodField()
    discount_amount = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = [
            'id', 'items', 'total_items',
            'subtotal', 'discount_amount',
            'shipping_charge', 'total',
            'coupon_code', 'updated_at'
        ]

    def get_coupon_code(self, obj):
        if obj.coupon:
            return obj.coupon.code
        return None

    def get_discount_amount(self, obj):
        if obj.coupon and obj.coupon.is_valid:
            return float(
                obj.coupon.get_discount_amount(obj.subtotal)
            )
        return 0


class OrderItemSerializer(serializers.ModelSerializer):
    """Serializer for order items."""

    class Meta:
        model = OrderItem
        fields = [
            'id', 'product', 'product_name',
            'product_sku', 'size', 'color',
            'quantity', 'unit_price', 'total_price',
            'product_image'
        ]


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    """Serializer for order status history."""

    class Meta:
        model = OrderStatusHistory
        fields = ['id', 'status', 'message', 'created_at']


class OrderSerializer(serializers.ModelSerializer):
    """Serializer for orders."""

    items = OrderItemSerializer(many=True, read_only=True)
    status_history = OrderStatusHistorySerializer(
        many=True,
        read_only=True
    )
    payment_info = serializers.SerializerMethodField()
    payment_method_display = serializers.CharField(
        source='get_payment_method_display',
        read_only=True
    )
    status_display = serializers.CharField(
        source='get_status_display',
        read_only=True
    )
    payment_status_display = serializers.CharField(
        source='get_payment_status_display',
        read_only=True
    )

    class Meta:
        model = Order
        fields = [
            'id',
            'order_number',
            'status',
            'status_display',
            'payment_status',
            'payment_status_display',
            'payment_method',
            'payment_method_display',
            'cod_charge',
            'shipping_full_name',
            'shipping_phone',
            'shipping_address_line1',
            'shipping_address_line2',
            'shipping_landmark',
            'shipping_city',
            'shipping_state',
            'shipping_pincode',
            'shipping_country',
            'subtotal',
            'discount_amount',
            'shipping_charge',
            'total_amount',
            'coupon_code',
            'tracking_number',
            'tracking_url',
            'estimated_delivery',
            'customer_note',
            'admin_note',
            'items',
            'status_history',
            'payment_info',
            'created_at',
            'updated_at',
            'confirmed_at',
            'shipped_at',
            'delivered_at',
        ]

    def get_payment_info(self, obj):
        try:
            payment = obj.payment
            return {
                'status': payment.status,
                'utr_number': payment.utr_number,
                'submitted_at': payment.submitted_at,
                'verified_at': payment.verified_at,
            }
        except Exception:
            return None


class CreateOrderSerializer(serializers.Serializer):
    """Serializer for creating an order from cart."""

    address_id = serializers.UUIDField(required=True)
    payment_method = serializers.ChoiceField(
        choices=[
            ('upi', 'UPI Payment'),
            ('cod', 'Cash on Delivery')
        ],
        default='upi',
        required=False
    )
    customer_note = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=500
    )

    def validate_address_id(self, value):
        from apps.users.models import UserAddress
        user = self.context['request'].user
        try:
            UserAddress.objects.get(
                id=value,
                user=user
            )
            return value
        except UserAddress.DoesNotExist:
            raise serializers.ValidationError(
                'Address not found.'
            )

    def validate_payment_method(self, value):
        if value not in ['upi', 'cod']:
            raise serializers.ValidationError(
                'Invalid payment method.'
            )
        return value