"""
UPI Settings Model
"""

from django.db import models


class UPISettings(models.Model):
    """UPI Payment Settings - Manage from admin panel."""

    upi_id = models.CharField(
        max_length=100,
        help_text='Your UPI ID (e.g., 7842747299-2@ybl)'
    )
    payee_name = models.CharField(
        max_length=100,
        default='Sree Fashions',
        help_text='Name shown in UPI app'
    )
    qr_image = models.ImageField(
        upload_to='upi/',
        null=True,
        blank=True,
        help_text='Custom QR code image (optional)'
    )
    is_active = models.BooleanField(
        default=True,
        help_text='Active UPI ID for payments'
    )
    notes = models.TextField(
        blank=True,
        help_text='Internal notes'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'UPI Setting'
        verbose_name_plural = 'UPI Settings'
        db_table = 'upi_settings'
        ordering = ['-is_active', '-updated_at']

    def __str__(self):
        return f"{self.upi_id} ({'Active' if self.is_active else 'Inactive'})"

    def save(self, *args, **kwargs):
        # Only one active UPI ID at a time
        if self.is_active:
            UPISettings.objects.filter(
                is_active=True
            ).exclude(pk=self.pk).update(is_active=False)
        super().save(*args, **kwargs)

    @classmethod
    def get_active(cls):
        """Get currently active UPI settings."""
        from django.conf import settings
        active = cls.objects.filter(is_active=True).first()
        if active:
            return {
                'upi_id': active.upi_id,
                'payee_name': active.payee_name,
                'qr_image': active.qr_image.url if active.qr_image else None,
            }
        # Fallback to settings
        return {
            'upi_id': settings.UPI_CONFIG.get('UPI_ID', ''),
            'payee_name': settings.UPI_CONFIG.get('PAYEE_NAME', 'Sree Fashions'),
            'qr_image': None,
        }