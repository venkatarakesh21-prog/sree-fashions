"""
Sree Fashions - Core Views (Final Complete Version)
"""

from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import render
from apps.core.models import NewsletterSubscriber, ContactMessage


class NewsletterSubscribeView(APIView):
    """Newsletter Subscription API."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip().lower()

        if not email:
            return Response({
                'success': False,
                'message': 'Email is required.'
            }, status=status.HTTP_400_BAD_REQUEST)

        if '@' not in email or '.' not in email:
            return Response({
                'success': False,
                'message': 'Please enter a valid email address.'
            }, status=status.HTTP_400_BAD_REQUEST)

        subscriber, created = NewsletterSubscriber.objects.get_or_create(
            email=email
        )

        if created:
            # Send welcome email
            try:
                from django.core.mail import send_mail
                from django.conf import settings
                send_mail(
                    subject='Welcome to Sree Fashions! 🎉',
                    message=(
                        f'Hi!\n\n'
                        f'Thank you for subscribing to Sree Fashions!\n\n'
                        f'Use code WELCOME10 for 10% off your first order!\n\n'
                        f'Happy Shopping!\n'
                        f'Team Sree Fashions\n'
                        f'+91 7842747299'
                    ),
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[email],
                    fail_silently=True,
                )
            except Exception:
                pass

            return Response({
                'success': True,
                'message': (
                    'Subscribed successfully! '
                    'Check your email for a welcome message.'
                )
            })
        else:
            if not subscriber.is_active:
                subscriber.is_active = True
                subscriber.save()
                return Response({
                    'success': True,
                    'message': 'Welcome back! You have been re-subscribed.'
                })
            return Response({
                'success': False,
                'message': 'You are already subscribed!'
            }, status=status.HTTP_400_BAD_REQUEST)


class ContactMessageView(APIView):
    """Contact Form API."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        name = request.data.get('name', '').strip()
        email = request.data.get('email', '').strip()
        phone = request.data.get('phone', '').strip()
        subject = request.data.get('subject', '').strip()
        message = request.data.get('message', '').strip()

        if not all([name, email, subject, message]):
            return Response({
                'success': False,
                'message': 'Please fill all required fields.'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Save to database
        ContactMessage.objects.create(
            name=name,
            email=email,
            phone=phone,
            subject=subject,
            message=message,
        )

        # Send notification to admin
        try:
            from django.core.mail import send_mail
            from django.conf import settings
            send_mail(
                subject=f'New Contact: {subject}',
                message=(
                    f'From: {name} ({email})\n'
                    f'Phone: {phone}\n\n'
                    f'Message:\n{message}'
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[
                    settings.STORE_CONFIG.get(
                        'EMAIL', 'sreefashions@gmail.com'
                    )
                ],
                fail_silently=True,
            )
        except Exception:
            pass

        return Response({
            'success': True,
            'message': (
                'Message sent! We will get back to you within 24 hours.'
            )
        }, status=status.HTTP_201_CREATED)


def faq_view(request):
    """FAQ Page."""
    faq_list = [
        {
            'q': 'How do I place an order?',
            'a': (
                'Browse products, add to cart, checkout, '
                'enter delivery address, and place order. '
                'Then complete UPI payment to confirm.'
            )
        },
        {
            'q': 'What payment methods do you accept?',
            'a': (
                'We accept UPI payments - GPay, PhonePe, '
                'Paytm, BHIM, Amazon Pay. '
                'Pay to: 7842747299-2@ybl'
            )
        },
        {
            'q': 'How long does delivery take?',
            'a': (
                'Standard delivery takes 5-7 business days '
                'after order confirmation.'
            )
        },
        {
            'q': 'Is there free shipping?',
            'a': (
                'Yes! Free shipping on orders above ₹999. '
                'Shipping charge of ₹99 for orders below ₹999.'
            )
        },
        {
            'q': 'Can I return or exchange products?',
            'a': (
                '7-day return policy. Items must be unused '
                'with original tags. Contact us to initiate return.'
            )
        },
        {
            'q': 'How do I track my order?',
            'a': (
                'Track from My Orders section. '
                'You will also receive email with tracking details.'
            )
        },
        {
            'q': 'How long does payment verification take?',
            'a': (
                'Payment verification takes 2-24 hours. '
                'You will receive email confirmation once verified.'
            )
        },
        {
            'q': 'How do I use a coupon code?',
            'a': (
                'Add products to cart, then enter coupon code '
                'in the coupon field at checkout.'
            )
        },
        {
            'q': 'Are all products authentic?',
            'a': (
                'Yes! 100% authentic products sourced directly '
                'from trusted manufacturers and suppliers.'
            )
        },
        {
            'q': 'What if my payment is rejected?',
            'a': (
                'Contact us at sreefashions@gmail.com or '
                'WhatsApp +91 7842747299 with your UTR number.'
            )
        },
    ]
    return render(request, 'pages/faq.html', {'faq_list': faq_list})


def privacy_policy_view(request):
    return render(request, 'pages/privacy_policy.html')


def terms_view(request):
    return render(request, 'pages/terms.html')


def return_policy_view(request):
    return render(request, 'pages/return_policy.html')


def shipping_policy_view(request):
    return render(request, 'pages/shipping_policy.html')


def handler404(request, exception):
    return render(request, 'errors/404.html', status=404)


def handler500(request):
    return render(request, 'errors/500.html', status=500)