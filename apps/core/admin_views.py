"""
Sree Fashions - Admin Dashboard Views
Note: Authentication check is done on frontend via JWT
"""

from django.shortcuts import render


def admin_dashboard(request):
    return render(request, 'admin_dashboard/dashboard.html')


def admin_orders(request):
    return render(request, 'admin_dashboard/orders.html')


def admin_payments(request):
    return render(request, 'admin_dashboard/payments.html')


def admin_products(request):
    return render(request, 'admin_dashboard/products.html')


def admin_add_product(request):
    return render(request, 'admin_dashboard/add_product.html')


def admin_edit_product(request, product_id):
    return render(
        request,
        'admin_dashboard/edit_product.html',
        {'product_id': product_id}
    )


def admin_categories(request):
    return render(request, 'admin_dashboard/categories.html')


def admin_coupons(request):
    return render(request, 'admin_dashboard/coupons.html')


def admin_reviews(request):
    return render(request, 'admin_dashboard/reviews.html')


def admin_users(request):
    return render(request, 'admin_dashboard/users.html')


def admin_analytics(request):
    return render(request, 'admin_dashboard/analytics.html')

def admin_upi_settings(request):
    return render(request, 'admin_dashboard/upi_settings.html')