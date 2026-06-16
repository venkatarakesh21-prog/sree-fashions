"""
Sree Fashions - Email Utility Functions
"""

from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from apps.notification.models import EmailLog


def send_order_confirmation_email(order):
    """Send order confirmation email to customer."""
    if not order.user or not order.user.email:
        return False

    subject = f'Order Confirmed - #{order.order_number} | Sree Fashions'

    items_html = '\n'.join([
        f'• {item.product_name} x {item.quantity} - ₹{item.total_price}'
        for item in order.items.all()
    ])

    message = f"""
Dear {order.user.get_full_name()},

🎉 Your order has been placed successfully!

ORDER DETAILS:
Order Number: #{order.order_number}
Order Date: {order.created_at.strftime('%d %B %Y')}

ITEMS ORDERED:
{items_html}

PRICE BREAKDOWN:
Subtotal: ₹{order.subtotal}
Shipping: ₹{order.shipping_charge if order.shipping_charge > 0 else 'FREE'}
Discount: -₹{order.discount_amount}
Total: ₹{order.total_amount}

DELIVERY ADDRESS:
{order.shipping_full_name}
{order.shipping_address_line1}
{order.shipping_city}, {order.shipping_state} - {order.shipping_pincode}
Phone: {order.shipping_phone}

PAYMENT:
Please complete your payment via UPI to confirm your order.
UPI ID: {settings.UPI_CONFIG['UPI_ID']}
Amount: ₹{order.total_amount}

After payment, visit: {settings.SITE_URL if hasattr(settings, 'SITE_URL') else 'http://localhost:8000'}/payment/{order.order_number}/
to submit your payment proof.

Thank you for shopping with Sree Fashions!

Best Regards,
Team Sree Fashions
📞 +91 7842747299
📧 sreefashions@gmail.com
"""

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[order.user.email],
            fail_silently=False,
        )
        EmailLog.objects.create(
            user=order.user,
            email_to=order.user.email,
            subject=subject,
            body=message,
            status='sent',
            sent_at=timezone.now(),
        )
        return True
    except Exception as e:
        EmailLog.objects.create(
            user=order.user,
            email_to=order.user.email,
            subject=subject,
            body=message,
            status='failed',
            error_message=str(e),
        )
        return False


def send_payment_verified_email(order):
    """Send payment verified & order confirmed email."""
    if not order.user or not order.user.email:
        return False

    subject = f'Payment Verified! Order Confirmed - #{order.order_number} | Sree Fashions'
    message = f"""
Dear {order.user.get_full_name()},

✅ Great news! Your payment has been verified and your order is confirmed!

Order Number: #{order.order_number}
Total Amount: ₹{order.total_amount}
Status: CONFIRMED

Your order is now being processed and will be shipped soon.
You will receive another email with tracking details once shipped.

Track your order at:
http://127.0.0.1:8000/orders/{order.order_number}/

Thank you for shopping with Sree Fashions!

Best Regards,
Team Sree Fashions
"""

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[order.user.email],
            fail_silently=True,
        )
        return True
    except Exception:
        return False


def send_order_shipped_email(order):
    """Send order shipped email."""
    if not order.user or not order.user.email:
        return False

    subject = f'Your Order is Shipped! - #{order.order_number} | Sree Fashions'
    message = f"""
Dear {order.user.get_full_name()},

🚚 Your order #{order.order_number} has been shipped!

{f'Tracking Number: {order.tracking_number}' if order.tracking_number else ''}
{f'Tracking URL: {order.tracking_url}' if order.tracking_url else ''}
{f'Expected Delivery: {order.estimated_delivery}' if order.estimated_delivery else ''}

Thank you for shopping with Sree Fashions!

Best Regards,
Team Sree Fashions
"""

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[order.user.email],
            fail_silently=True,
        )
        return True
    except Exception:
        return False