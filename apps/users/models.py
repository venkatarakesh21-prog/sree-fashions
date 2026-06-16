from django.contrib.auth.models import (
    AbstractBaseUser,
    PermissionsMixin,
    BaseUserManager
)
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
import uuid


class CustomUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError(_("Email address is required"))
        email = self.normalize_email(email)
        extra_fields.setdefault("is_active", True)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("is_verified", True)
        return self.create_user(email, password, **extra_fields)


class CustomUser(AbstractBaseUser, PermissionsMixin):
    GENDER_CHOICES = [
        ("M", "Male"),
        ("F", "Female"),
        ("O", "Other"),
        ("P", "Prefer not to say"),
    ]
    SOCIAL_PROVIDER_CHOICES = [
        ("email", "Email"),
        ("google", "Google"),
        ("facebook", "Facebook"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(_("Email Address"), unique=True)
    username = models.CharField(
        _("Username"), max_length=50, unique=True, null=True, blank=True
    )
    first_name = models.CharField(_("First Name"), max_length=50)
    last_name = models.CharField(_("Last Name"), max_length=50)
    phone = models.CharField(_("Phone Number"), max_length=15, null=True, blank=True)
    gender = models.CharField(
        _("Gender"), max_length=1, choices=GENDER_CHOICES, null=True, blank=True
    )
    date_of_birth = models.DateField(_("Date of Birth"), null=True, blank=True)
    avatar = models.ImageField(
        _("Profile Picture"), upload_to="users/avatars/", null=True, blank=True
    )
    is_active = models.BooleanField(_("Active"), default=True)
    is_staff = models.BooleanField(_("Staff Status"), default=False)
    is_verified = models.BooleanField(_("Email Verified"), default=False)
    social_provider = models.CharField(
        _("Social Provider"),
        max_length=20,
        choices=SOCIAL_PROVIDER_CHOICES,
        default="email",
    )
    social_avatar_url = models.URLField(
        _("Social Avatar URL"), null=True, blank=True
    )
    newsletter_subscribed = models.BooleanField(
        _("Newsletter Subscribed"), default=False
    )
    date_joined = models.DateTimeField(_("Date Joined"), default=timezone.now)
    updated_at = models.DateTimeField(_("Updated At"), auto_now=True)
    recently_viewed = models.JSONField(
        _("Recently Viewed"), default=list, blank=True
    )

    objects = CustomUserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["first_name", "last_name"]

    class Meta:
        verbose_name = _("User")
        verbose_name_plural = _("Users")
        db_table = "users"
        ordering = ["-date_joined"]

    def __str__(self):
        return f"{self.get_full_name()} ({self.email})"

    def get_full_name(self):
        return f"{self.first_name} {self.last_name}".strip()

    def get_short_name(self):
        return self.first_name

    @property
    def avatar_url(self):
        if self.avatar:
            return self.avatar.url
        elif self.social_avatar_url:
            return self.social_avatar_url
        return "/static/images/default-avatar.png"


class UserAddress(models.Model):
    ADDRESS_TYPE_CHOICES = [
        ("home", "Home"),
        ("work", "Work"),
        ("other", "Other"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        CustomUser, on_delete=models.CASCADE, related_name="addresses"
    )
    address_type = models.CharField(
        max_length=10, choices=ADDRESS_TYPE_CHOICES, default="home"
    )
    full_name = models.CharField(_("Full Name"), max_length=100)
    phone = models.CharField(_("Phone Number"), max_length=15)
    address_line1 = models.CharField(_("Address Line 1"), max_length=255)
    address_line2 = models.CharField(_("Address Line 2"), max_length=255, blank=True)
    landmark = models.CharField(_("Landmark"), max_length=100, blank=True)
    city = models.CharField(_("City"), max_length=100)
    state = models.CharField(_("State"), max_length=100)
    pincode = models.CharField(_("Pincode"), max_length=10)
    country = models.CharField(_("Country"), max_length=50, default="India")
    is_default = models.BooleanField(_("Default Address"), default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("User Address")
        verbose_name_plural = _("User Addresses")
        db_table = "user_addresses"
        ordering = ["-is_default", "-created_at"]

    def __str__(self):
        return f"{self.full_name} - {self.city}, {self.state}"

    def save(self, *args, **kwargs):
        if self.is_default:
            UserAddress.objects.filter(
                user=self.user, is_default=True
            ).exclude(pk=self.pk).update(is_default=False)
        super().save(*args, **kwargs)


class OTPVerification(models.Model):
    OTP_TYPE_CHOICES = [
        ("email_verify", "Email Verification"),
        ("password_reset", "Password Reset"),
        ("phone_verify", "Phone Verification"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        CustomUser, on_delete=models.CASCADE, related_name="otps"
    )
    otp_type = models.CharField(max_length=20, choices=OTP_TYPE_CHOICES)
    otp_code = models.CharField(max_length=6)
    is_used = models.BooleanField(default=False)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "otp_verifications"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.email} - {self.otp_type}"

    @property
    def is_expired(self):
        return timezone.now() > self.expires_at
