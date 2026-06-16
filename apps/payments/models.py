from django.db import models
from django.conf import settings
import uuid


class Payment(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("submitted", "Submitted - Awaiting Verification"),
        ("verified", "Verified & Approved"),
        ("rejected", "Rejected"),
        ("refunded", "Refunded"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.OneToOneField(
        "orders.Order", on_delete=models.CASCADE, related_name="payment"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="payments",
    )
    upi_id = models.CharField(max_length=100, default="7842747299-2@ybl")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    utr_number = models.CharField(max_length=50, blank=True)
    payment_screenshot = models.ImageField(
        upload_to="payments/screenshots/", null=True, blank=True
    )
    customer_upi_id = models.CharField(max_length=100, blank=True)
    payment_app = models.CharField(max_length=50, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="verified_payments",
    )
    verification_note = models.TextField(blank=True)
    rejection_reason = models.TextField(blank=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "payments"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Payment for Order #{self.order.order_number} - {self.status}"

    @property
    def upi_payment_link(self):
        name = "Sree+Fashions"
        note = f"Order+{self.order.order_number}"
        return (
            f"upi://pay?pa={self.upi_id}"
            f"&pn={name}"
            f"&am={self.amount}"
            f"&cu=INR"
            f"&tn={note}"
        )

# Import UPI Settings model
from apps.payments.upi_models import UPISettings  # noqa