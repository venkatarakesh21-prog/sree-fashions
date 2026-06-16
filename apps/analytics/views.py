"""
Sree Fashions - Analytics API Views
"""

from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Sum, Count, Avg
from django.utils import timezone
from datetime import timedelta
from apps.orders.models import Order, OrderItem
from apps.products.models import Product
from apps.users.models import CustomUser


class DashboardStatsView(APIView):
    """Admin Dashboard Statistics."""

    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        now = timezone.now()
        today = now.date()
        this_month_start = now.replace(day=1, hour=0, minute=0, second=0)
        last_month_start = (this_month_start - timedelta(days=1)).replace(day=1)

        # Total stats
        total_orders = Order.objects.count()
        total_revenue = Order.objects.filter(
            payment_status='verified'
        ).aggregate(
            total=Sum('total_amount')
        )['total'] or 0

        total_customers = CustomUser.objects.filter(
            is_staff=False
        ).count()

        total_products = Product.objects.filter(is_active=True).count()

        # Today's stats
        today_orders = Order.objects.filter(
            created_at__date=today
        ).count()

        today_revenue = Order.objects.filter(
            created_at__date=today,
            payment_status='verified'
        ).aggregate(
            total=Sum('total_amount')
        )['total'] or 0

        # This month
        month_orders = Order.objects.filter(
            created_at__gte=this_month_start
        ).count()

        month_revenue = Order.objects.filter(
            created_at__gte=this_month_start,
            payment_status='verified'
        ).aggregate(
            total=Sum('total_amount')
        )['total'] or 0

        # Pending
        pending_orders = Order.objects.filter(status='pending').count()
        pending_payments = Order.objects.filter(
            payment_status='submitted'
        ).count()

        # Order status breakdown
        status_breakdown = {}
        for s in ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']:
            status_breakdown[s] = Order.objects.filter(status=s).count()

        # Last 7 days revenue
        daily_revenue = []
        for i in range(6, -1, -1):
            day = today - timedelta(days=i)
            rev = Order.objects.filter(
                created_at__date=day,
                payment_status='verified'
            ).aggregate(total=Sum('total_amount'))['total'] or 0
            daily_revenue.append({
                'date': day.strftime('%d %b'),
                'revenue': float(rev),
                'orders': Order.objects.filter(created_at__date=day).count()
            })

        # Top products
        top_products = Product.objects.filter(
            is_active=True
        ).order_by('-created_at')[:5]

        top_products_data = [{
            'id': str(p.id),
            'name': p.name,
            'price': float(p.effective_price),
            'category': p.category.name if p.category else '-',
        } for p in top_products]

        # New customers this month
        new_customers_month = CustomUser.objects.filter(
            is_staff=False,
            date_joined__gte=this_month_start
        ).count()

        return Response({
            'success': True,
            'stats': {
                'total_orders': total_orders,
                'total_revenue': float(total_revenue),
                'total_customers': total_customers,
                'total_products': total_products,
                'today_orders': today_orders,
                'today_revenue': float(today_revenue),
                'month_orders': month_orders,
                'month_revenue': float(month_revenue),
                'pending_orders': pending_orders,
                'pending_payments': pending_payments,
                'new_customers_month': new_customers_month,
            },
            'status_breakdown': status_breakdown,
            'daily_revenue': daily_revenue,
            'top_products': top_products_data,
        })


class SalesReportView(APIView):
    """Sales report by date range."""

    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        days = int(request.query_params.get('days', 30))
        end_date = timezone.now()
        start_date = end_date - timedelta(days=days)

        orders = Order.objects.filter(
            created_at__gte=start_date,
            payment_status='verified'
        )

        total_revenue = orders.aggregate(
            total=Sum('total_amount')
        )['total'] or 0

        return Response({
            'success': True,
            'period': f'Last {days} days',
            'total_orders': orders.count(),
            'total_revenue': float(total_revenue),
            'average_order_value': float(total_revenue / orders.count()) if orders.count() > 0 else 0,
        })