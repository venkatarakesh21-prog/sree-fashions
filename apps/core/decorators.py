"""
Sree Fashions - Custom Decorators
"""

from django.contrib.auth.decorators import user_passes_test
from django.shortcuts import redirect
from django.http import HttpResponseForbidden
from django.contrib import messages
from functools import wraps


def admin_required(view_func):
    """Decorator to ensure user is admin/staff."""

    @wraps(view_func)
    def _wrapped_view(request, *args, **kwargs):
        if not request.user.is_authenticated:
            messages.error(request, 'Please login to access this page.')
            return redirect('/?login_required=1')

        if not request.user.is_staff:
            messages.error(request, 'Admin access required.')
            return redirect('/?access_denied=1')

        return view_func(request, *args, **kwargs)

    return _wrapped_view


def superuser_required(view_func):
    """Decorator to ensure user is superuser."""

    @wraps(view_func)
    def _wrapped_view(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return redirect('/?login_required=1')

        if not request.user.is_superuser:
            return HttpResponseForbidden(
                '<h1>403 Forbidden</h1>'
                '<p>You do not have permission to access this page.</p>'
                '<a href="/">Go Home</a>'
            )

        return view_func(request, *args, **kwargs)

    return _wrapped_view