"""
Sree Fashions - Coupons Serializers
"""

from rest_framework import serializers
from apps.coupons.models import Coupon
from django.utils import timezone


class CouponSerializer(serializers.ModelSerializer):
    """Serializer for coupon details."""

    is_valid = serializers.SerializerMethodField()
    remaining_uses = serializers.SerializerMethodField()

    class Meta:
        model = Coupon
        fields = [
            'id',
            'code',
            'description',
            'discount_type',
            'discount_value',
            'min_order_value',
            'max_discount_amount',
            'max_uses',
            'used_count',
            'remaining_uses',
            'max_uses_per_user',
            'valid_from',
            'valid_to',
            'is_active',
            'is_valid',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'used_count',
            'created_at',
        ]

    def get_is_valid(self, obj):
        return obj.is_valid

    def get_remaining_uses(self, obj):
        return max(0, obj.max_uses - obj.used_count)


class CouponCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating coupons (Admin only)."""

    class Meta:
        model = Coupon
        fields = [
            'code',
            'description',
            'discount_type',
            'discount_value',
            'min_order_value',
            'max_discount_amount',
            'max_uses',
            'max_uses_per_user',
            'valid_from',
            'valid_to',
            'is_active',
        ]

    def validate_code(self, value):
        code = value.upper().strip()
        if Coupon.objects.filter(code=code).exists():
            raise serializers.ValidationError(
                'A coupon with this code already exists.'
            )
        return code

    def validate_discount_value(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                'Discount value must be greater than 0.'
            )
        return value

    def validate_valid_to(self, value):
        if value < timezone.now():
            raise serializers.ValidationError(
                'Expiry date must be in the future.'
            )
        return value

    def validate(self, attrs):
        discount_type = attrs.get('discount_type')
        discount_value = attrs.get('discount_value', 0)

        if discount_type == 'percentage' and discount_value > 100:
            raise serializers.ValidationError({
                'discount_value': (
                    'Percentage discount cannot exceed 100%.'
                )
            })

        valid_from = attrs.get('valid_from')
        valid_to = attrs.get('valid_to')

        if valid_from and valid_to and valid_from >= valid_to:
            raise serializers.ValidationError({
                'valid_to': (
                    'Expiry date must be after start date.'
                )
            })

        return attrs

    def create(self, validated_data):
        validated_data['code'] = validated_data['code'].upper()
        return super().create(validated_data)


class ValidateCouponSerializer(serializers.Serializer):
    """Serializer for validating a coupon code."""

    coupon_code = serializers.CharField(
        required=True,
        max_length=20
    )
    cart_total = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        required=False,
        default=0
    )

    def validate_coupon_code(self, value):
        return value.upper().strip()


class AppliedCouponSerializer(serializers.Serializer):
    """Serializer for applied coupon response."""

    code = serializers.CharField()
    description = serializers.CharField()
    discount_type = serializers.CharField()
    discount_value = serializers.DecimalField(
        max_digits=10,
        decimal_places=2
    )
    discount_amount = serializers.DecimalField(
        max_digits=10,
        decimal_places=2
    )
    min_order_value = serializers.DecimalField(
        max_digits=10,
        decimal_places=2
    )