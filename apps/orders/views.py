"""
Sree Fashions - Orders & Cart API Views
"""

from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.conf import settings
from apps.notification.utils import send_order_confirmation_email
from apps.notification.utils import (
    send_payment_verified_email,
    send_order_shipped_email
)

from apps.orders.models import Cart, CartItem, Order, OrderItem, OrderStatusHistory
from apps.orders.serializers import (
    CartSerializer, CartItemSerializer,
    AddToCartSerializer, OrderSerializer,
    CreateOrderSerializer
)
from apps.users.models import UserAddress
from apps.products.models import Product, ProductVariant
from apps.coupons.models import Coupon


# ============================================================
# CART VIEWS
# ============================================================

class CartView(APIView):
    """Get user cart."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        cart, created = Cart.objects.get_or_create(
            user=request.user
        )
        serializer = CartSerializer(
            cart,
            context={'request': request}
        )
        return Response({
            'success': True,
            'cart': serializer.data,
        })


class AddToCartView(APIView):
    """Add item to cart."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = AddToCartSerializer(data=request.data)

        if serializer.is_valid():
            product = serializer.validated_data['product']
            variant = serializer.validated_data.get('variant')
            quantity = serializer.validated_data['quantity']

            cart, _ = Cart.objects.get_or_create(
                user=request.user
            )

            # Check if item already in cart
            cart_item, created = CartItem.objects.get_or_create(
                cart=cart,
                product=product,
                variant=variant,
                defaults={'quantity': quantity}
            )

            if not created:
                # Update quantity
                new_quantity = cart_item.quantity + quantity

                # Check stock
                if variant and variant.stock < new_quantity:
                    return Response({
                        'success': False,
                        'message': (
                            f'Only {variant.stock} items available.'
                        ),
                    }, status=status.HTTP_400_BAD_REQUEST)

                cart_item.quantity = new_quantity
                cart_item.save()

            # Return updated cart
            cart_serializer = CartSerializer(
                cart,
                context={'request': request}
            )
            return Response({
                'success': True,
                'message': 'Item added to cart!',
                'cart': cart_serializer.data,
            }, status=status.HTTP_200_OK)

        return Response({
            'success': False,
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)


class UpdateCartItemView(APIView):
    """Update cart item quantity."""

    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, item_id):
        quantity = request.data.get('quantity', 1)

        if not isinstance(quantity, int) or quantity < 1:
            return Response({
                'success': False,
                'message': 'Invalid quantity.',
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            cart_item = CartItem.objects.get(
                id=item_id,
                cart__user=request.user
            )

            # Check stock
            if cart_item.variant:
                if cart_item.variant.stock < quantity:
                    return Response({
                        'success': False,
                        'message': (
                            f'Only {cart_item.variant.stock} '
                            f'items available.'
                        ),
                    }, status=status.HTTP_400_BAD_REQUEST)

            cart_item.quantity = quantity
            cart_item.save()

            cart = cart_item.cart
            cart_serializer = CartSerializer(
                cart,
                context={'request': request}
            )
            return Response({
                'success': True,
                'message': 'Cart updated!',
                'cart': cart_serializer.data,
            })

        except CartItem.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Cart item not found.',
            }, status=status.HTTP_404_NOT_FOUND)


class RemoveFromCartView(APIView):
    """Remove item from cart."""

    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, item_id):
        try:
            cart_item = CartItem.objects.get(
                id=item_id,
                cart__user=request.user
            )
            cart = cart_item.cart
            cart_item.delete()

            cart_serializer = CartSerializer(
                cart,
                context={'request': request}
            )
            return Response({
                'success': True,
                'message': 'Item removed from cart!',
                'cart': cart_serializer.data,
            })

        except CartItem.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Cart item not found.',
            }, status=status.HTTP_404_NOT_FOUND)


class ClearCartView(APIView):
    """Clear all items from cart."""

    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        try:
            cart = Cart.objects.get(user=request.user)
            cart.items.all().delete()
            cart.coupon = None
            cart.save()

            return Response({
                'success': True,
                'message': 'Cart cleared successfully!',
            })
        except Cart.DoesNotExist:
            return Response({
                'success': True,
                'message': 'Cart is already empty.',
            })


class ApplyCouponView(APIView):
    """Apply coupon to cart."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        coupon_code = request.data.get('coupon_code', '').upper()

        if not coupon_code:
            return Response({
                'success': False,
                'message': 'Please enter a coupon code.',
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            coupon = Coupon.objects.get(
                code=coupon_code,
                is_active=True
            )

            if not coupon.is_valid:
                return Response({
                    'success': False,
                    'message': (
                        'This coupon has expired or is no longer valid.'
                    ),
                }, status=status.HTTP_400_BAD_REQUEST)

            cart, _ = Cart.objects.get_or_create(user=request.user)

            if cart.subtotal < coupon.min_order_value:
                return Response({
                    'success': False,
                    'message': (
                        f'Minimum order value of '
                        f'₹{coupon.min_order_value} '
                        f'required for this coupon.'
                    ),
                }, status=status.HTTP_400_BAD_REQUEST)

            cart.coupon = coupon
            cart.save()

            discount = coupon.get_discount_amount(cart.subtotal)

            cart_serializer = CartSerializer(
                cart,
                context={'request': request}
            )
            return Response({
                'success': True,
                'message': (
                    f'Coupon applied! You save ₹{discount:.2f}'
                ),
                'cart': cart_serializer.data,
            })

        except Coupon.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Invalid coupon code.',
            }, status=status.HTTP_404_NOT_FOUND)


class RemoveCouponView(APIView):
    """Remove coupon from cart."""

    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        try:
            cart = Cart.objects.get(user=request.user)
            cart.coupon = None
            cart.save()

            return Response({
                'success': True,
                'message': 'Coupon removed.',
            })
        except Cart.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Cart not found.',
            }, status=status.HTTP_404_NOT_FOUND)


# ============================================================
# ORDER VIEWS
# ============================================================

class CreateOrderView(APIView):
    """Create order from cart."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = CreateOrderSerializer(
            data=request.data,
            context={'request': request}
        )

        if not serializer.is_valid():
            return Response({
                'success': False,
                'errors': serializer.errors,
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            cart = Cart.objects.get(user=request.user)

            if not cart.items.exists():
                return Response({
                    'success': False,
                    'message': 'Your cart is empty.',
                }, status=status.HTTP_400_BAD_REQUEST)

            address = UserAddress.objects.get(
                id=serializer.validated_data['address_id'],
                user=request.user
            )

            # Get payment method
            payment_method = serializer.validated_data.get(
                'payment_method', 'upi'
            )

            # Calculate totals
            subtotal = cart.subtotal
            discount_amount = 0
            coupon_code = ''
            cod_charge = 0

            if cart.coupon and cart.coupon.is_valid:
                discount_amount = cart.coupon.get_discount_amount(subtotal)
                coupon_code = cart.coupon.code
                cart.coupon.used_count += 1
                cart.coupon.save()

            shipping_charge = cart.shipping_charge

            # Add COD charge if COD selected
            if payment_method == 'cod':
                from django.conf import settings as dj_settings
                cod_config = getattr(dj_settings, 'COD_CONFIG', {
                    'ENABLED': True,
                    'CHARGE': 50,
                    'MIN_ORDER': 200,
                    'MAX_ORDER': 10000,
                })

                if not cod_config.get('ENABLED', True):
                    return Response({
                        'success': False,
                        'message': 'COD is currently not available.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                min_order = cod_config.get('MIN_ORDER', 0)
                max_order = cod_config.get('MAX_ORDER', 999999)

                if subtotal < min_order:
                    return Response({
                        'success': False,
                        'message': f'Minimum order ₹{min_order} required for COD.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                if subtotal > max_order:
                    return Response({
                        'success': False,
                        'message': f'COD not available for orders above ₹{max_order}.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                cod_charge = cod_config.get('CHARGE', 50)

            total_amount = (
                subtotal - discount_amount + shipping_charge + cod_charge
            )

            # Determine initial status based on payment method
            if payment_method == 'cod':
                initial_status = 'confirmed'
                initial_payment_status = 'pending'
                confirmed_at = timezone.now()
            else:
                initial_status = 'pending'
                initial_payment_status = 'pending'
                confirmed_at = None

            # Create order
            order = Order.objects.create(
                user=request.user,
                shipping_full_name=address.full_name,
                shipping_phone=address.phone,
                shipping_address_line1=address.address_line1,
                shipping_address_line2=address.address_line2,
                shipping_landmark=address.landmark,
                shipping_city=address.city,
                shipping_state=address.state,
                shipping_pincode=address.pincode,
                shipping_country=address.country,
                subtotal=subtotal,
                discount_amount=discount_amount,
                shipping_charge=shipping_charge,
                cod_charge=cod_charge,
                total_amount=total_amount,
                coupon=cart.coupon,
                coupon_code=coupon_code,
                payment_method=payment_method,
                status=initial_status,
                payment_status=initial_payment_status,
                confirmed_at=confirmed_at,
                customer_note=serializer.validated_data.get(
                    'customer_note', ''
                ),
            )

            # Create order items
            for cart_item in cart.items.all():
                OrderItem.objects.create(
                    order=order,
                    product=cart_item.product,
                    variant=cart_item.variant,
                    product_name=cart_item.product.name,
                    product_sku=(
                        cart_item.variant.sku
                        if cart_item.variant else ''
                    ),
                    size=(
                        cart_item.variant.size.name
                        if cart_item.variant and cart_item.variant.size
                        else ''
                    ),
                    color=(
                        cart_item.variant.color.name
                        if cart_item.variant and cart_item.variant.color
                        else ''
                    ),
                    quantity=cart_item.quantity,
                    unit_price=cart_item.unit_price,
                    total_price=cart_item.total_price,
                    product_image=cart_item.product.thumbnail,
                )

                # Update stock
                if cart_item.variant:
                    cart_item.variant.stock -= cart_item.quantity
                    cart_item.variant.save()

            # Create payment record (ONLY for UPI)
            if payment_method == 'upi':
                from apps.payments.models import Payment
                Payment.objects.create(
                    order=order,
                    user=request.user,
                    amount=total_amount,
                    upi_id=settings.UPI_CONFIG['UPI_ID'],
                )

            # Create status history
            history_message = (
                'Order placed - Cash on Delivery'
                if payment_method == 'cod'
                else 'Order placed successfully.'
            )
            OrderStatusHistory.objects.create(
                order=order,
                status=initial_status,
                message=history_message,
            )

            # Create notification
            try:
                from apps.notification.models import Notification
                notif_title = (
                    'Order Confirmed (COD)'
                    if payment_method == 'cod'
                    else 'Order Placed Successfully!'
                )
                notif_message = (
                    f'Your COD order #{order.order_number} is confirmed! '
                    f'Pay ₹{total_amount} on delivery.'
                    if payment_method == 'cod'
                    else (
                        f'Your order #{order.order_number} has been placed. '
                        f'Please complete the payment.'
                    )
                )
                Notification.objects.create(
                    user=request.user,
                    notification_type='order_placed',
                    title=notif_title,
                    message=notif_message,
                    related_order=order,
                )
            except Exception as e:
                print(f"Notification error: {e}")

            # Send confirmation email
            try:
                from apps.notification.utils import (
                    send_order_confirmation_email
                )
                send_order_confirmation_email(order)
            except Exception as e:
                print(f"Email error: {e}")

            # Clear cart
            cart.items.all().delete()
            cart.coupon = None
            cart.save()

            order_serializer = OrderSerializer(
                order,
                context={'request': request}
            )

            success_message = (
                'Order placed successfully! You will pay on delivery.'
                if payment_method == 'cod'
                else 'Order placed successfully! Please complete the payment.'
            )

            return Response({
                'success': True,
                'message': success_message,
                'order': order_serializer.data,
            }, status=status.HTTP_201_CREATED)

        except Cart.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Cart not found.',
            }, status=status.HTTP_404_NOT_FOUND)
        except UserAddress.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Address not found.',
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            print(f"Order creation error: {e}")
            return Response({
                'success': False,
                'message': f'Order creation failed: {str(e)}',
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class OrderListView(generics.ListAPIView):
    """List orders - own for users, all for admins."""

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        # Admin sees ALL orders
        if user.is_staff or user.is_superuser:
            return Order.objects.all().prefetch_related(
                'items', 'status_history'
            ).order_by('-created_at')

        # Regular user sees only their own orders
        return Order.objects.filter(
            user=user
        ).prefetch_related(
            'items', 'status_history'
        ).order_by('-created_at')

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
            'orders': serializer.data,
        })


class OrderDetailView(generics.RetrieveAPIView):
    """Get single order details."""

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        order_number = self.kwargs['order_number']
        user = self.request.user

        # Admin can see any order
        if user.is_staff or user.is_superuser:
            return get_object_or_404(
                Order,
                order_number=order_number
            )

        # Regular users only see their own
        return get_object_or_404(
            Order,
            order_number=order_number,
            user=user
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(
            instance,
            context={'request': request}
        )
        return Response({
            'success': True,
            'order': serializer.data,
        })


class CancelOrderView(APIView):
    """Cancel an order."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, order_number):
        try:
            order = Order.objects.get(
                order_number=order_number,
                user=request.user
            )

            cancellable_statuses = ['pending', 'payment_verification']
            if order.status not in cancellable_statuses:
                return Response({
                    'success': False,
                    'message': (
                        f'Order cannot be cancelled. '
                        f'Current status: {order.status}'
                    ),
                }, status=status.HTTP_400_BAD_REQUEST)

            order.status = 'cancelled'
            order.save()

            # Restore stock
            for item in order.items.all():
                if item.variant:
                    item.variant.stock += item.quantity
                    item.variant.save()

            OrderStatusHistory.objects.create(
                order=order,
                status='cancelled',
                message='Order cancelled by customer.',
                changed_by=request.user,
            )

            return Response({
                'success': True,
                'message': 'Order cancelled successfully.',
            })

        except Order.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Order not found.',
            }, status=status.HTTP_404_NOT_FOUND)
        
class AdminUpdateOrderStatusView(APIView):
    """Admin: Update Order Status."""

    permission_classes = [permissions.IsAdminUser]

    def post(self, request, order_number):
        try:
            order = Order.objects.get(order_number=order_number)
            new_status = request.data.get('status')
            tracking_number = request.data.get('tracking_number', '')
            admin_note = request.data.get('admin_note', '')

            if not new_status:
                return Response({
                    'success': False,
                    'message': 'Status is required.'
                }, status=status.HTTP_400_BAD_REQUEST)

            old_status = order.status
            order.status = new_status

            if tracking_number:
                order.tracking_number = tracking_number
            if admin_note:
                order.admin_note = admin_note

            from django.utils import timezone
            if new_status == 'confirmed':
                order.confirmed_at = timezone.now()
            elif new_status == 'shipped':
                order.shipped_at = timezone.now()
            elif new_status == 'delivered':
                order.delivered_at = timezone.now()

            order.save()

            if new_status == 'shipped':
                try:
                    send_order_shipped_email(order)
                except Exception:
                    pass

            OrderStatusHistory.objects.create(
                order=order,
                status=new_status,
                message=admin_note or f'Status updated to {new_status}',
                changed_by=request.user,
            )

            # Send notification to customer
            try:
                from apps.notification.models import Notification
                status_messages = {
                    'confirmed': 'Your order has been confirmed! 🎉',
                    'shipped': 'Your order has been shipped! 🚚',
                    'out_for_delivery': 'Your order is out for delivery! 📦',
                    'delivered': 'Your order has been delivered! ✅',
                    'cancelled': 'Your order has been cancelled.',
                }
                if new_status in status_messages and order.user:
                    Notification.objects.create(
                        user=order.user,
                        notification_type=f'order_{new_status}',
                        title=f'Order {new_status.replace("_", " ").title()}',
                        message=f'Order #{order.order_number}: {status_messages[new_status]}',
                        related_order=order,
                    )
            except Exception:
                pass

            return Response({
                'success': True,
                'message': f'Order status updated to {new_status}',
            })

        except Order.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Order not found.'
            }, status=status.HTTP_404_NOT_FOUND)