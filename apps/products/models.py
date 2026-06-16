from django.db import models
from django.utils.translation import gettext_lazy as _
from django.utils.text import slugify
import uuid


class Category(models.Model):
    GENDER_CHOICES = [
        ("men", "Men"),
        ("women", "Women"),
        ("kids", "Kids"),
        ("unisex", "Unisex"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(_("Category Name"), max_length=100)
    slug = models.SlugField(_("Slug"), unique=True, max_length=120)
    description = models.TextField(_("Description"), blank=True)
    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="children",
    )
    gender = models.CharField(
        _("Gender"), max_length=10, choices=GENDER_CHOICES, default="unisex"
    )
    image = models.ImageField(
        _("Category Image"), upload_to="categories/", null=True, blank=True
    )
    icon = models.CharField(_("Icon Class"), max_length=50, blank=True)
    is_active = models.BooleanField(_("Active"), default=True)
    is_featured = models.BooleanField(_("Featured"), default=False)
    display_order = models.PositiveIntegerField(_("Display Order"), default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("Category")
        verbose_name_plural = _("Categories")
        db_table = "categories"
        ordering = ["display_order", "name"]

    def __str__(self):
        if self.parent:
            return f"{self.parent.name} > {self.name}"
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)


class Tag(models.Model):
    name = models.CharField(max_length=50, unique=True)
    slug = models.SlugField(unique=True)

    class Meta:
        db_table = "tags"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)


class Product(models.Model):
    GENDER_CHOICES = [
        ("men", "Men"),
        ("women", "Women"),
        ("kids", "Kids"),
        ("unisex", "Unisex"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(_("Product Name"), max_length=200)
    slug = models.SlugField(_("Slug"), unique=True, max_length=220)
    description = models.TextField(_("Description"))
    short_description = models.CharField(
        _("Short Description"), max_length=500, blank=True
    )
    category = models.ForeignKey(
        Category, on_delete=models.SET_NULL, null=True, related_name="products"
    )
    gender = models.CharField(
        _("Gender"), max_length=10, choices=GENDER_CHOICES, default="unisex"
    )
    brand = models.CharField(_("Brand"), max_length=100, blank=True)
    material = models.CharField(_("Material"), max_length=200, blank=True)
    care_instructions = models.TextField(_("Care Instructions"), blank=True)
    tags = models.ManyToManyField(Tag, blank=True, related_name="products")
    price = models.DecimalField(_("Price"), max_digits=10, decimal_places=2)
    discount_price = models.DecimalField(
        _("Discount Price"), max_digits=10, decimal_places=2, null=True, blank=True
    )
    tax_percentage = models.DecimalField(
        _("Tax Percentage"), max_digits=5, decimal_places=2, default=0.00
    )
    is_active = models.BooleanField(_("Active"), default=True)
    is_featured = models.BooleanField(_("Featured"), default=False)
    is_new_arrival = models.BooleanField(_("New Arrival"), default=False)
    is_best_seller = models.BooleanField(_("Best Seller"), default=False)
    is_flash_sale = models.BooleanField(_("Flash Sale"), default=False)
    flash_sale_end = models.DateTimeField(_("Flash Sale End"), null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("Product")
        verbose_name_plural = _("Products")
        db_table = "products"
        ordering = ["-created_at"]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    @property
    def effective_price(self):
        return self.discount_price if self.discount_price else self.price

    @property
    def discount_percentage(self):
        if self.discount_price and self.price > 0:
            discount = ((self.price - self.discount_price) / self.price) * 100
            return round(discount, 0)
        return 0

    @property
    def is_in_stock(self):
        return self.variants.filter(stock__gt=0).exists()

    @property
    def thumbnail(self):
        image = self.images.filter(is_primary=True).first()
        if not image:
            image = self.images.first()
        if image:
            return image.image.url
        return "/static/images/product-placeholder.png"


class ProductImage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="images"
    )
    image = models.ImageField(_("Image"), upload_to="products/images/")
    alt_text = models.CharField(_("Alt Text"), max_length=200, blank=True)
    is_primary = models.BooleanField(_("Primary Image"), default=False)
    display_order = models.PositiveIntegerField(_("Display Order"), default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = _("Product Image")
        verbose_name_plural = _("Product Images")
        db_table = "product_images"
        ordering = ["display_order", "-is_primary"]

    def __str__(self):
        return f"{self.product.name} - Image {self.display_order}"

    def save(self, *args, **kwargs):
        if self.is_primary:
            ProductImage.objects.filter(
                product=self.product, is_primary=True
            ).exclude(pk=self.pk).update(is_primary=False)
        super().save(*args, **kwargs)


class Size(models.Model):
    SIZE_TYPE_CHOICES = [
        ("clothing", "Clothing"),
        ("footwear", "Footwear"),
        ("kids", "Kids"),
    ]

    name = models.CharField(_("Size"), max_length=20)
    size_type = models.CharField(
        max_length=10, choices=SIZE_TYPE_CHOICES, default="clothing"
    )
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "sizes"
        ordering = ["size_type", "display_order"]

    def __str__(self):
        return f"{self.name} ({self.size_type})"


class Color(models.Model):
    name = models.CharField(_("Color Name"), max_length=50)
    hex_code = models.CharField(_("Hex Code"), max_length=7)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "colors"
        ordering = ["display_order", "name"]

    def __str__(self):
        return self.name


class ProductVariant(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="variants"
    )
    size = models.ForeignKey(
        Size, on_delete=models.SET_NULL, null=True, blank=True, related_name="variants"
    )
    color = models.ForeignKey(
        Color,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="variants",
    )
    sku = models.CharField(_("SKU"), max_length=100, unique=True)
    stock = models.PositiveIntegerField(_("Stock"), default=0)
    additional_price = models.DecimalField(
        _("Additional Price"), max_digits=10, decimal_places=2, default=0.00
    )
    variant_image = models.ImageField(
        _("Variant Image"), upload_to="products/variants/", null=True, blank=True
    )
    is_active = models.BooleanField(_("Active"), default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("Product Variant")
        verbose_name_plural = _("Product Variants")
        db_table = "product_variants"
        unique_together = ["product", "size", "color"]

    def __str__(self):
        parts = [self.product.name]
        if self.size:
            parts.append(f"Size: {self.size.name}")
        if self.color:
            parts.append(f"Color: {self.color.name}")
        return " | ".join(parts)

    @property
    def is_in_stock(self):
        return self.stock > 0

    @property
    def total_price(self):
        return self.product.effective_price + self.additional_price
