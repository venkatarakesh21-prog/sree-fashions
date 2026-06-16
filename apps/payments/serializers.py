"""
Sree Fashions - Payments Serializers
"""

from rest_framework import serializers
from apps.payments.models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    """Serializer for payment details."""

    upi_payment_link = serializers.CharField(read_only=True)
    order_number = serializers.CharField(
        source='order.order_number',
        read_only=True
    )

    class Meta:
        model = Payment
        fields = [
            'id', 'order_number', 'upi_id',
            'amount', 'status', 'utr_number',
            'customer_upi_id', 'payment_app',
            'payment_screenshot', 'upi_payment_link',
            'submitted_at', 'verified_at', 'created_at'
        ]
        read_only_fields = [
            'id', 'upi_id', 'status',
            'verified_at', 'created_at'
        ]


class SubmitPaymentSerializer(serializers.Serializer):
    """Serializer for submitting payment proof."""

    utr_number = serializers.CharField(
        required=True,
        max_length=50,
        help_text='UTR/Transaction Reference Number'
    )
    payment_screenshot = serializers.ImageField(
        required=True,
        help_text='Screenshot of payment confirmation'
    )
    customer_upi_id = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=100,
        help_text='Your UPI ID used for payment'
    )
    payment_app = serializers.ChoiceField(
        required=False,
        allow_blank=True,
        choices=[
            ('gpay', 'Google Pay'),
            ('phonepe', 'PhonePe'),
            ('paytm', 'Paytm'),
            ('bhim', 'BHIM'),
            ('amazonpay', 'Amazon Pay'),
            ('other', 'Other'),
        ]
    )

    def validate_utr_number(self, value):
        if len(value) < 8:
            raise serializers.ValidationError(
                'Please enter a valid UTR/Transaction number.'
            )
        return value.strip()