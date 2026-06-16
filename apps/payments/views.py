"""
Sree Fashions - Payments API Views
"""

from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.utils import timezone
from django.conf import settings

from apps.payments.models import Payment
from apps.payments.serializers import PaymentSerializer, SubmitPaymentSerializer
from apps.orders.models import Order, OrderStatusHistory


class GetPaymentDetailsView(APIView):
    """Get payment details for an order."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, order_number):
        try:
            order = Order.objects.get(
                order_number=order_number,
                user=request.user
            )

            # Get active UPI settings
            from apps.payments.upi_models import UPISettings
            upi_settings = UPISettings.get_active()
            active_upi_id = upi_settings['upi_id']
            payee_name = upi_settings['payee_name']

            payment, created = Payment.objects.get_or_create(
                order=order,
                defaults={
                    'user': request.user,
                    'amount': order.total_amount,
                    'upi_id': active_upi_id,
                }
            )

            # Update UPI ID if it changed
            if payment.upi_id != active_upi_id and payment.status == 'pending':
                payment.upi_id = active_upi_id
                payment.save()

            serializer = PaymentSerializer(payment)

            qr_data = {
                'upi_id': active_upi_id,
                'payee_name': payee_name,
                'amount': str(payment.amount),
                'transaction_note': f"Order {order.order_number}",
                'currency': 'INR',
                'upi_link': payment.upi_payment_link,
                'custom_qr_image': upi_settings.get('qr_image'),
            }

            return Response({
                'success': True,
                'payment': serializer.data,
                'qr_data': qr_data,
                'store_upi_id': active_upi_id,
                'payee_name': payee_name,
                'amount': str(order.total_amount),
                'custom_qr_image': upi_settings.get('qr_image'),
            })

        except Order.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Order not found.',
            }, status=status.HTTP_404_NOT_FOUND)


class SubmitPaymentView(APIView):
    """Submit payment proof (UTR + Screenshot)."""

    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, order_number):
        try:
            order = Order.objects.get(
                order_number=order_number,
                user=request.user
            )

            if order.payment_status in ['verified']:
                return Response({
                    'success': False,
                    'message': 'Payment already verified.',
                }, status=status.HTTP_400_BAD_REQUEST)

            serializer = SubmitPaymentSerializer(data=request.data)

            if serializer.is_valid():
                payment, _ = Payment.objects.get_or_create(
                    order=order,
                    defaults={
                        'user': request.user,
                        'amount': order.total_amount,
                        'upi_id': settings.UPI_CONFIG['UPI_ID'],
                    }
                )

                # Update payment
                payment.utr_number = serializer.validated_data[
                    'utr_number'
                ]
                payment.payment_screenshot = serializer.validated_data[
                    'payment_screenshot'
                ]
                payment.customer_upi_id = serializer.validated_data.get(
                    'customer_upi_id', ''
                )
                payment.payment_app = serializer.validated_data.get(
                    'payment_app', ''
                )
                payment.status = 'submitted'
                payment.submitted_at = timezone.now()
                payment.save()

                # Update order status
                order.status = 'payment_verification'
                order.payment_status = 'submitted'
                order.save()

                OrderStatusHistory.objects.create(
                    order=order,
                    status='payment_verification',
                    message=(
                        f'Payment submitted. '
                        f'UTR: {payment.utr_number}'
                    ),
                )

                # Send notification to user
                try:
                    from apps.notification.models import Notification
                    Notification.objects.create(
                        user=request.user,
                        notification_type='general',
                        title='Payment Submitted!',
                        message=(
                            f'Your payment for order '
                            f'#{order.order_number} is under '
                            f'verification. We will confirm '
                            f'within 24 hours.'
                        ),
                        related_order=order,
                    )
                except Exception:
                    pass

                return Response({
                    'success': True,
                    'message': (
                        'Payment proof submitted successfully! '
                        'We will verify and confirm your order '
                        'within 24 hours.'
                    ),
                    'order_number': order.order_number,
                    'utr_number': payment.utr_number,
                })

            return Response({
                'success': False,
                'errors': serializer.errors,
            }, status=status.HTTP_400_BAD_REQUEST)

        except Order.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Order not found.',
            }, status=status.HTTP_404_NOT_FOUND)


class PaymentStatusView(APIView):
    """Check payment status."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, order_number):
        try:
            order = Order.objects.get(
                order_number=order_number,
                user=request.user
            )
            payment = order.payment

            return Response({
                'success': True,
                'order_number': order.order_number,
                'order_status': order.status,
                'payment_status': payment.status,
                'utr_number': payment.utr_number,
                'submitted_at': payment.submitted_at,
                'verified_at': payment.verified_at,
            })

        except Order.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Order not found.',
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception:
            return Response({
                'success': False,
                'message': 'Payment details not found.',
            }, status=status.HTTP_404_NOT_FOUND)
        
class AdminVerifyPaymentView(APIView):
    """Admin: Verify or Reject UPI Payment."""

    permission_classes = [permissions.IsAdminUser]

    def post(self, request, order_number):
        try:
            order = Order.objects.get(order_number=order_number)
            payment = order.payment
            action = request.data.get('action')
            note = request.data.get('note', '')

            from django.utils import timezone

            if action == 'approve':
                payment.status = 'verified'
                payment.verified_by = request.user
                payment.verified_at = timezone.now()
                payment.verification_note = note
                payment.save()

                order.payment_status = 'verified'
                order.status = 'confirmed'
                order.confirmed_at = timezone.now()
                order.save()

                from apps.orders.models import OrderStatusHistory
                OrderStatusHistory.objects.create(
                    order=order,
                    status='confirmed',
                    message=f'Payment verified. {note}',
                    changed_by=request.user,
                )

                # Notify customer
                try:
                    from apps.notification.models import Notification
                    if order.user:
                        Notification.objects.create(
                            user=order.user,
                            notification_type='payment_verified',
                            title='Payment Verified! Order Confirmed 🎉',
                            message=(
                                f'Your payment for order #{order.order_number} '
                                f'has been verified. Your order is now confirmed!'
                            ),
                            related_order=order,
                        )
                except Exception:
                    pass

                return Response({
                    'success': True,
                    'message': f'Payment for order #{order_number} approved!'
                })

            elif action == 'reject':
                payment.status = 'rejected'
                payment.rejection_reason = note
                payment.save()

                order.payment_status = 'failed'
                order.save()

                return Response({
                    'success': True,
                    'message': f'Payment for order #{order_number} rejected.'
                })

            return Response({
                'success': False,
                'message': 'Invalid action.'
            }, status=status.HTTP_400_BAD_REQUEST)

        except (Order.DoesNotExist, Exception) as e:
            return Response({
                'success': False,
                'message': str(e)
            }, status=status.HTTP_404_NOT_FOUND)
        

class UPISettingsListView(APIView):
    """List all UPI settings (Admin only)."""

    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        from apps.payments.upi_models import UPISettings

        settings_list = UPISettings.objects.all()
        data = []
        for s in settings_list:
            qr_url = None
            if s.qr_image:
                qr_url = request.build_absolute_uri(s.qr_image.url)

            data.append({
                'id': s.id,
                'upi_id': s.upi_id,
                'payee_name': s.payee_name,
                'qr_image': qr_url,
                'is_active': s.is_active,
                'notes': s.notes,
                'created_at': s.created_at,
                'updated_at': s.updated_at,
            })

        return Response({
            'success': True,
            'count': len(data),
            'settings': data
        })


class UPISettingsCreateView(APIView):
    """Create new UPI settings (Admin only)."""

    permission_classes = [permissions.IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        from apps.payments.upi_models import UPISettings

        upi_id = request.data.get('upi_id', '').strip()
        payee_name = request.data.get(
            'payee_name', 'Sree Fashions'
        ).strip()
        is_active = request.data.get('is_active', 'true')
        notes = request.data.get('notes', '').strip()
        qr_image = request.FILES.get('qr_image')

        if not upi_id:
            return Response({
                'success': False,
                'message': 'UPI ID is required.'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate UPI ID format
        if '@' not in upi_id:
            return Response({
                'success': False,
                'message': 'Invalid UPI ID format (must contain @).'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Convert string boolean
        if isinstance(is_active, str):
            is_active = is_active.lower() in ['true', '1', 'on', 'yes']

        try:
            upi = UPISettings.objects.create(
                upi_id=upi_id,
                payee_name=payee_name,
                is_active=is_active,
                notes=notes,
            )
            if qr_image:
                upi.qr_image = qr_image
                upi.save()

            return Response({
                'success': True,
                'message': 'UPI ID added successfully!',
                'id': upi.id,
            }, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({
                'success': False,
                'message': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)


class UPISettingsDetailView(APIView):
    """Update/Delete UPI settings (Admin only)."""

    permission_classes = [permissions.IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def put(self, request, pk):
        from apps.payments.upi_models import UPISettings

        try:
            upi = UPISettings.objects.get(id=pk)
        except UPISettings.DoesNotExist:
            return Response({
                'success': False,
                'message': 'UPI setting not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        upi_id = request.data.get('upi_id', upi.upi_id).strip()
        payee_name = request.data.get('payee_name', upi.payee_name).strip()
        is_active = request.data.get('is_active', upi.is_active)
        notes = request.data.get('notes', upi.notes).strip()
        qr_image = request.FILES.get('qr_image')

        # Convert string boolean
        if isinstance(is_active, str):
            is_active = is_active.lower() in ['true', '1', 'on', 'yes']

        upi.upi_id = upi_id
        upi.payee_name = payee_name
        upi.is_active = is_active
        upi.notes = notes
        if qr_image:
            upi.qr_image = qr_image
        upi.save()

        return Response({
            'success': True,
            'message': 'UPI settings updated!'
        })

    def delete(self, request, pk):
        from apps.payments.upi_models import UPISettings

        try:
            upi = UPISettings.objects.get(id=pk)
            if upi.is_active:
                return Response({
                    'success': False,
                    'message': (
                        'Cannot delete active UPI ID. '
                        'Set another UPI as active first.'
                    )
                }, status=status.HTTP_400_BAD_REQUEST)
            upi.delete()
            return Response({
                'success': True,
                'message': 'UPI ID deleted!'
            })
        except UPISettings.DoesNotExist:
            return Response({
                'success': False,
                'message': 'UPI setting not found.'
            }, status=status.HTTP_404_NOT_FOUND)


class UPISetActiveView(APIView):
    """Set UPI as active (Admin only)."""

    permission_classes = [permissions.IsAdminUser]

    def post(self, request, pk):
        from apps.payments.upi_models import UPISettings

        try:
            upi = UPISettings.objects.get(id=pk)
            upi.is_active = True
            upi.save()  # Auto-deactivates others
            return Response({
                'success': True,
                'message': f'UPI ID {upi.upi_id} is now active!'
            })
        except UPISettings.DoesNotExist:
            return Response({
                'success': False,
                'message': 'UPI setting not found.'
            }, status=status.HTTP_404_NOT_FOUND)