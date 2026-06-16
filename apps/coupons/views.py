"""
Sree Fashions - Coupons API Views
"""

from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from apps.coupons.models import Coupon


class ValidateCouponView(APIView):
    """Validate a coupon code."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        code = request.data.get('coupon_code', '').upper().strip()

        if not code:
            return Response({
                'success': False,
                'message': 'Please enter a coupon code.'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            coupon = Coupon.objects.get(code=code)
        except Coupon.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Invalid coupon code.'
            }, status=status.HTTP_404_NOT_FOUND)

        if not coupon.is_valid:
            if not coupon.is_active:
                msg = 'This coupon is no longer active.'
            elif timezone.now() > coupon.valid_to:
                msg = 'This coupon has expired.'
            elif coupon.used_count >= coupon.max_uses:
                msg = 'This coupon has reached its usage limit.'
            else:
                msg = 'This coupon is not valid.'

            return Response({
                'success': False,
                'message': msg
            }, status=status.HTTP_400_BAD_REQUEST)

        return Response({
            'success': True,
            'message': 'Coupon is valid!',
            'coupon': {
                'code': coupon.code,
                'description': coupon.description,
                'discount_type': coupon.discount_type,
                'discount_value': str(coupon.discount_value),
                'min_order_value': str(coupon.min_order_value),
                'max_discount_amount': str(coupon.max_discount_amount) if coupon.max_discount_amount else None,
                'valid_to': coupon.valid_to,
            }
        })


class CouponListView(APIView):
    """List all active coupons (Admin only)."""

    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        coupons = Coupon.objects.all().order_by('-created_at')
        data = []
        for c in coupons:
            data.append({
                'id': str(c.id),
                'code': c.code,
                'description': c.description,
                'discount_type': c.discount_type,
                'discount_value': str(c.discount_value),
                'min_order_value': str(c.min_order_value),
                'used_count': c.used_count,
                'max_uses': c.max_uses,
                'valid_from': c.valid_from,
                'valid_to': c.valid_to,
                'is_active': c.is_active,
                'is_valid': c.is_valid,
            })
        return Response({
            'success': True,
            'count': len(data),
            'coupons': data
        })

    def post(self, request):
        """Create a new coupon."""
        try:
            coupon = Coupon.objects.create(
                code=request.data.get('code', '').upper(),
                description=request.data.get('description', ''),
                discount_type=request.data.get('discount_type'),
                discount_value=request.data.get('discount_value', 0),
                min_order_value=request.data.get('min_order_value', 0),
                max_discount_amount=request.data.get('max_discount_amount'),
                max_uses=request.data.get('max_uses', 100),
                max_uses_per_user=request.data.get('max_uses_per_user', 1),
                valid_from=request.data.get('valid_from'),
                valid_to=request.data.get('valid_to'),
                is_active=request.data.get('is_active', True),
            )
            return Response({
                'success': True,
                'message': 'Coupon created!',
                'coupon_id': str(coupon.id)
            }, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({
                'success': False,
                'message': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)


class CouponDetailView(APIView):
    """Update/Delete coupon (Admin only)."""

    permission_classes = [permissions.IsAdminUser]

    def put(self, request, pk):
        try:
            coupon = Coupon.objects.get(id=pk)
            for field in ['description', 'discount_value', 'min_order_value',
                         'max_uses', 'is_active', 'valid_from', 'valid_to']:
                if field in request.data:
                    setattr(coupon, field, request.data[field])
            coupon.save()
            return Response({'success': True, 'message': 'Coupon updated!'})
        except Coupon.DoesNotExist:
            return Response({'success': False, 'message': 'Not found.'}, status=404)

    def delete(self, request, pk):
        try:
            Coupon.objects.get(id=pk).delete()
            return Response({'success': True, 'message': 'Coupon deleted!'})
        except Coupon.DoesNotExist:
            return Response({'success': False, 'message': 'Not found.'}, status=404)