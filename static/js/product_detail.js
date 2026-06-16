/**
 * Sree Fashions - Product Detail Page JavaScript
 */

const ProductDetail = {
    product: null,
    selectedVariant: null,
    selectedColor: null,
    selectedSize: null,
    selectedRating: 0,
    quantity: 1,

    async init() {
        const slug = window.location.pathname
            .split('/product/')[1]
            ?.replace('/', '');

        if (!slug) {
            window.location.href = '/shop/';
            return;
        }

        await this.loadProduct(slug);
    },

    async loadProduct(slug) {
        const data = await SFAPI.get(`/products/${slug}/`);

        if (!data.success) {
            window.location.href = '/shop/';
            return;
        }

        this.product = data.product;
        this.renderProduct();
        await this.loadReviews();
    },

    renderProduct() {
        const p = this.product;

        document.getElementById('pdLoading')?.classList.add('d-none');
        document.getElementById('pdContent')?.classList.remove('d-none');

        // Title & SEO
        document.title = `${p.name} - Sree Fashions`;
        document.getElementById('pdTitle').textContent = p.name;
        document.getElementById('pdBreadcrumbProduct').textContent = p.name;

        // Category & Brand
        const categoryEl = document.getElementById('pdCategory');
        const brandEl = document.getElementById('pdBrand');
        if (categoryEl && p.category_detail) {
            categoryEl.textContent = p.category_detail.name;
        }
        if (brandEl && p.brand) {
            brandEl.textContent = p.brand;
            brandEl.style.display = 'block';
        }

        // Breadcrumb
        if (p.category_detail) {
            const catBread = document.getElementById('pdBreadcrumbCategory');
            if (catBread) {
                catBread.textContent = p.category_detail.name;
                catBread.href = `/shop/?category=${p.category_detail.slug}`;
            }
        }

        // Rating
        if (p.review_count > 0) {
            const starsEl = document.getElementById('pdStars');
            const ratingNum = document.getElementById('pdRatingNum');
            const reviewCount = document.getElementById('pdReviewCount');
            if (starsEl) {
                starsEl.innerHTML = SFApp.generateStars(p.average_rating);
            }
            if (ratingNum) ratingNum.textContent = p.average_rating;
            if (reviewCount) {
                reviewCount.textContent = `${p.review_count} reviews`;
            }
            const reviewBadge = document.getElementById('reviewTabBadge');
            if (reviewBadge) reviewBadge.textContent = p.review_count;
        }

        // Price
        const currentPriceEl = document.getElementById('pdCurrentPrice');
        const originalPriceEl = document.getElementById('pdOriginalPrice');
        const discountBadgeEl = document.getElementById('pdDiscountBadge');

        if (currentPriceEl) {
            currentPriceEl.textContent = `₹${parseFloat(
                p.effective_price
            ).toFixed(0)}`;
        }

        if (p.discount_price && originalPriceEl && discountBadgeEl) {
            originalPriceEl.textContent = `₹${parseFloat(p.price).toFixed(0)}`;
            originalPriceEl.classList.remove('d-none');
            discountBadgeEl.textContent = `${p.discount_percentage}% OFF`;
            discountBadgeEl.classList.remove('d-none');
        }

        // Short Description
        const shortDescEl = document.getElementById('pdShortDesc');
        if (shortDescEl && p.short_description) {
            shortDescEl.textContent = p.short_description;
        }

        // Stock Status
        this.updateStockStatus();

        // Badges
        const badgesEl = document.getElementById('pdImageBadges');
        if (badgesEl) {
            let badges = '';
            if (p.is_new_arrival) {
                badges += '<span class="product-badge badge-new">New</span>';
            }
            if (p.discount_percentage > 0) {
                badges += `<span class="product-badge badge-sale">
                    ${p.discount_percentage}% Off
                </span>`;
            }
            if (p.is_flash_sale) {
                badges += '<span class="product-badge badge-flash">Flash</span>';
            }
            badgesEl.innerHTML = badges;
        }

        // Images
        this.renderImages();

        // Variants
        this.renderVariants();

        // Description Tab
        const descEl = document.getElementById('pdDescription');
        if (descEl) {
            descEl.innerHTML = p.description || 'No description available.';
        }

        // Details Tab
        this.renderDetailsTable();

        // Related Products
        if (p.related_products?.length) {
            const relatedEl = document.getElementById('relatedProducts');
            if (relatedEl) {
                relatedEl.innerHTML = p.related_products.map(rp => `
                    <div class="col-6 col-md-4 col-lg-3">
                        ${SFApp.renderProductCard(rp)}
                    </div>
                `).join('');
            }
        }

        // Wishlist state
        if (SFWishlist.isWishlisted(p.id)) {
            const wishBtn = document.getElementById('pdWishlistBtn');
            const wishIcon = document.getElementById('pdWishlistIcon');
            if (wishBtn) wishBtn.classList.add('active');
            if (wishIcon) {
                wishIcon.className = 'bi bi-heart-fill';
            }
        }
    },

    renderImages() {
        const p = this.product;
        const mainEl = document.getElementById('pdMainImage');
        const thumbsEl = document.getElementById('pdThumbnails');

        if (!mainEl || !p.images?.length) return;

        const primaryImage = p.images.find(img => img.is_primary)
            || p.images[0];

        if (primaryImage) {
            mainEl.innerHTML = `
                <img src="${primaryImage.image_url}"
                    alt="${p.name}"
                    id="pdMainImg"
                    onclick="ProductDetail.openZoom('${primaryImage.image_url}')"
                    onerror="this.src='/static/images/product-placeholder.png'"
                >
                <div class="pd-image-badges" id="pdImageBadges"></div>
                <div class="pd-zoom-hint">
                    <i class="bi bi-zoom-in"></i> Click to zoom
                </div>
            `;
        }

        if (thumbsEl && p.images.length > 1) {
            thumbsEl.innerHTML = p.images.map((img, i) => `
                <div class="pd-thumb ${i === 0 ? 'active' : ''}"
                    onclick="ProductDetail.switchImage(
                        '${img.image_url}', this
                    )">
                    <img src="${img.image_url}"
                        alt="${p.name} ${i + 1}"
                        onerror="this.src='/static/images/product-placeholder.png'"
                    >
                </div>
            `).join('');
        }
    },

    switchImage(url, thumbEl) {
        const mainImg = document.getElementById('pdMainImg');
        if (mainImg) mainImg.src = url;

        document.querySelectorAll('.pd-thumb').forEach(t =>
            t.classList.remove('active')
        );
        thumbEl?.classList.add('active');
    },

    renderVariants() {
        const p = this.product;
        const colorSection = document.getElementById('pdColorSection');
        const sizeSection = document.getElementById('pdSizeSection');

        if (!p.variants?.length) return;

        // Get unique colors and sizes
        const colors = {};
        const sizes = {};

        p.variants.forEach(v => {
            if (v.color_detail) {
                colors[v.color_detail.id] = v.color_detail;
            }
            if (v.size_detail) {
                sizes[v.size_detail.id] = v.size_detail;
            }
        });

        // Render colors
        if (Object.keys(colors).length > 0 && colorSection) {
            colorSection.classList.remove('d-none');
            const colorsEl = document.getElementById('pdColorOptions');
            if (colorsEl) {
                colorsEl.innerHTML = Object.values(colors).map(c => `
                    <div class="pd-color-option"
                        style="background: ${c.hex_code}"
                        title="${c.name}"
                        data-color-id="${c.id}"
                        data-color-name="${c.name}"
                        onclick="ProductDetail.selectColor(
                            '${c.id}', '${c.name}', this
                        )"
                    ></div>
                `).join('');
            }
        }

        // Render sizes
        if (Object.keys(sizes).length > 0 && sizeSection) {
            sizeSection.classList.remove('d-none');
            const sizesEl = document.getElementById('pdSizeOptions');
            if (sizesEl) {
                sizesEl.innerHTML = Object.values(sizes).map(s => {
                    const hasStock = p.variants.some(v =>
                        v.size_detail?.id === s.id && v.stock > 0
                    );
                    return `
                        <button class="pd-size-option"
                            data-size-id="${s.id}"
                            data-size-name="${s.name}"
                            ${!hasStock ? 'disabled' : ''}
                            onclick="ProductDetail.selectSize(
                                '${s.id}', '${s.name}', this
                            )"
                        >
                            ${s.name}
                            ${!hasStock ? '<br><small>OOS</small>' : ''}
                        </button>
                    `;
                }).join('');
            }
        }
    },

    selectColor(colorId, colorName, el) {
        this.selectedColor = colorId;
        document.getElementById('selectedColorName').textContent = colorName;

        document.querySelectorAll('.pd-color-option').forEach(e =>
            e.classList.remove('active')
        );
        el.classList.add('active');

        this.findVariant();
    },

    selectSize(sizeId, sizeName, el) {
        this.selectedSize = sizeId;
        document.getElementById('selectedSizeName').textContent = sizeName;

        document.querySelectorAll('.pd-size-option').forEach(e =>
            e.classList.remove('active')
        );
        el.classList.add('active');

        this.findVariant();
    },

    findVariant() {
        const p = this.product;
        if (!p.variants?.length) return;

        this.selectedVariant = p.variants.find(v => {
            const colorMatch = !this.selectedColor ||
                v.color_detail?.id.toString() === this.selectedColor.toString();
            const sizeMatch = !this.selectedSize ||
                v.size_detail?.id.toString() === this.selectedSize.toString();
            return colorMatch && sizeMatch;
        });

        if (this.selectedVariant) {
            const totalPrice = parseFloat(this.selectedVariant.total_price);
            const priceEl = document.getElementById('pdCurrentPrice');
            if (priceEl) priceEl.textContent = `₹${totalPrice.toFixed(0)}`;

            this.updateStockStatus();
        }
    },

    updateStockStatus() {
        const statusEl = document.getElementById('pdStockStatus');
        if (!statusEl) return;

        const p = this.product;
        const variant = this.selectedVariant;

        if (variant) {
            if (variant.stock <= 0) {
                statusEl.innerHTML = `
                    <span class="stock-out">
                        <i class="bi bi-x-circle"></i>
                        Out of Stock
                    </span>
                `;
            } else if (variant.stock <= 5) {
                statusEl.innerHTML = `
                    <span class="stock-low">
                        <i class="bi bi-exclamation-circle"></i>
                        Only ${variant.stock} left!
                    </span>
                `;
            } else {
                statusEl.innerHTML = `
                    <span class="stock-in">
                        <i class="bi bi-check-circle"></i>
                        In Stock
                    </span>
                `;
            }
        } else if (p.is_in_stock) {
            statusEl.innerHTML = `
                <span class="stock-in">
                    <i class="bi bi-check-circle"></i>
                    In Stock
                </span>
            `;
        } else {
            statusEl.innerHTML = `
                <span class="stock-out">
                    <i class="bi bi-x-circle"></i>
                    Out of Stock
                </span>
            `;
        }
    },

    renderDetailsTable() {
        const container = document.getElementById('pdDetailsTable');
        if (!container) return;

        const p = this.product;
        const details = [];

        if (p.brand) details.push({ label: 'Brand', value: p.brand });
        if (p.material) details.push({ label: 'Material', value: p.material });
        if (p.gender) details.push({
            label: 'For',
            value: p.gender.charAt(0).toUpperCase() + p.gender.slice(1)
        });
        if (p.category_detail?.name) {
            details.push({
                label: 'Category',
                value: p.category_detail.name
            });
        }

        if (!details.length) {
            container.innerHTML = '<p class="text-muted">No details available.</p>';
            return;
        }

        container.innerHTML = details.map(d => `
            <div class="detail-row">
                <span class="detail-label">${d.label}</span>
                <span class="detail-value">${d.value}</span>
            </div>
        `).join('');
    },

    async loadReviews() {
        const slug = this.product.slug;
        const data = await SFAPI.get(`/reviews/${slug}/`);

        if (!data.success) return;

        this.renderReviewsSummary(data);
        this.renderReviewsList(data.reviews);
    },

    renderReviewsSummary(data) {
        const container = document.getElementById('reviewsSummary');
        if (!container) return;

        const avg = data.average_rating || 0;
        const count = data.count || 0;
        const breakdown = data.rating_breakdown || {};

        if (count === 0) {
            container.innerHTML = `
                <p class="text-muted text-center py-3">
                    No reviews yet. Be the first to review!
                </p>
            `;
            return;
        }

        const starsHtml = SFApp.generateStars(avg);

        container.innerHTML = `
            <div class="rating-overview">
                <div class="rating-big">
                    <span class="rating-big-num">${avg}</span>
                    <div class="rating-big-stars">${starsHtml}</div>
                    <span class="rating-total-count">${count} reviews</span>
                </div>
                <div class="rating-breakdown">
                    ${[5,4,3,2,1].map(star => {
                        const starCount = breakdown[star] || 0;
                        const pct = count > 0
                            ? Math.round((starCount / count) * 100) : 0;
                        return `
                            <div class="rating-bar-row">
                                <span class="rating-bar-label">
                                    ${star}
                                    <i class="bi bi-star-fill"
                                        style="color:#f59e0b;font-size:0.6rem">
                                    </i>
                                </span>
                                <div class="rating-bar-track">
                                    <div class="rating-bar-fill"
                                        style="width:${pct}%"></div>
                                </div>
                                <span class="rating-bar-count">
                                    ${starCount}
                                </span>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    },

    renderReviewsList(reviews) {
        const container = document.getElementById('reviewsList');
        if (!container || !reviews?.length) {
            if (container) {
                container.innerHTML = `
                    <p class="text-center text-muted py-4">
                        No reviews yet.
                    </p>
                `;
            }
            return;
        }

        container.innerHTML = reviews.map(r => `
            <div class="review-card">
                <div class="review-card-header">
                    <div class="reviewer-info">
                        <div class="reviewer-avatar">
                            ${r.user_avatar && !r.user_avatar.includes('default')
                                ? `<img src="${r.user_avatar}" alt="${r.user_name}">`
                                : r.user_name.charAt(0).toUpperCase()
                            }
                        </div>
                        <div>
                            <div class="reviewer-name">${r.user_name}</div>
                            <div class="review-date">
                                ${new Date(r.created_at).toLocaleDateString(
                                    'en-IN',
                                    { year: 'numeric', month: 'long', day: 'numeric' }
                                )}
                            </div>
                        </div>
                    </div>
                    <div style="text-align:right">
                        <div class="review-stars">
                            ${SFApp.generateStars(r.rating)}
                        </div>
                        ${r.is_verified_purchase ? `
                            <div class="verified-badge mt-1">
                                <i class="bi bi-patch-check-fill"></i>
                                Verified Purchase
                            </div>
                        ` : ''}
                    </div>
                </div>
                ${r.title ? `
                    <div class="review-title">${r.title}</div>
                ` : ''}
                <div class="review-comment">${r.comment}</div>
            </div>
        `).join('');
    },

    setRating(rating) {
        this.selectedRating = rating;
        document.querySelectorAll('.star-input-btn').forEach((btn, i) => {
            btn.classList.toggle('active', i < rating);
            btn.querySelector('i').className = i < rating
                ? 'bi bi-star-fill'
                : 'bi bi-star';
        });
    },

    async submitReview() {
        if (!SFToken.isLoggedIn()) {
            SFAuth.openAuthModal('login');
            return;
        }

        if (!this.selectedRating) {
            SFApp.showToast('Please select a rating', 'warning');
            return;
        }

        const title = document.getElementById('reviewTitle')?.value;
        const comment = document.getElementById('reviewComment')?.value;

        if (!comment?.trim()) {
            SFApp.showToast('Please write a review', 'warning');
            return;
        }

        const data = await SFAPI.post(
            `/reviews/${this.product.slug}/create/`,
            {
                rating: this.selectedRating,
                title: title || '',
                comment,
            }
        );

        if (data.success) {
            SFApp.showToast(data.message, 'success');
            document.getElementById('reviewTitle').value = '';
            document.getElementById('reviewComment').value = '';
            this.setRating(0);
            await this.loadReviews();
        } else {
            SFApp.showToast(data.message || 'Failed to submit review', 'error');
        }
    },

    switchTab(tab, btn) {
        document.querySelectorAll('.pd-tab').forEach(t =>
            t.classList.remove('active')
        );
        document.querySelectorAll('.pd-tab-content').forEach(c =>
            c.classList.add('d-none')
        );

        btn?.classList.add('active');
        const content = document.getElementById(`tab-${tab}`);
        if (content) content.classList.remove('d-none');
    },

    changeQty(delta) {
        const input = document.getElementById('pdQtyInput');
        if (!input) return;
        const current = parseInt(input.value) || 1;
        const maxStock = this.selectedVariant?.stock || 10;
        const newQty = Math.max(1, Math.min(current + delta, maxStock));
        input.value = newQty;
        this.quantity = newQty;
    },

    async addToCart() {
        if (!SFToken.isLoggedIn()) {
            SFAuth.openAuthModal('login');
            return;
        }

        const p = this.product;
        const qty = parseInt(document.getElementById('pdQtyInput')?.value) || 1;

        const payload = {
            product_id: p.id,
            quantity: qty,
        };

        if (this.selectedVariant) {
            payload.variant_id = this.selectedVariant.id;
        }

        const btn = document.getElementById('pdAddCartBtn');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<div class="btn-spinner"></div> Adding...';
        }

        const data = await SFAPI.post('/orders/cart/add/', payload);

        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="bi bi-bag-plus me-2"></i>Add to Cart';
        }

        if (data.success) {
            SFApp.showToast('Added to cart! 🛍️', 'success');
            SFCart.openSidebar();
        } else {
            SFApp.showToast(data.message || 'Failed to add to cart', 'error');
        }
    },

    async buyNow() {
        await this.addToCart();
        setTimeout(() => {
            window.location.href = '/checkout/';
        }, 500);
    },

    async toggleWishlist() {
        const btn = document.getElementById('pdWishlistBtn');
        const icon = document.getElementById('pdWishlistIcon');
        await SFWishlist.toggle(this.product.id, {
            innerHTML: icon?.className.includes('fill') ? '' : '',
            classList: { remove: () => {}, add: () => {} }
        });

        const isWishlisted = SFWishlist.isWishlisted(this.product.id);
        if (btn) btn.classList.toggle('active', isWishlisted);
        if (icon) {
            icon.className = isWishlisted
                ? 'bi bi-heart-fill'
                : 'bi bi-heart';
        }
    },

    openZoom(url) {
        const modal = document.getElementById('imageZoomModal');
        const img = document.getElementById('zoomImage');
        if (modal && img) {
            img.src = url;
            modal.classList.remove('d-none');
            document.body.style.overflow = 'hidden';
        }
    },

    closeZoom() {
        const modal = document.getElementById('imageZoomModal');
        if (modal) {
            modal.classList.add('d-none');
            document.body.style.overflow = '';
        }
    },

    share(platform) {
        const url = encodeURIComponent(window.location.href);
        const title = encodeURIComponent(this.product?.name || 'Check this product');
        const urls = {
            whatsapp: `https://wa.me/?text=${title}%20${url}`,
            facebook: `https://facebook.com/sharer/sharer.php?u=${url}`,
            twitter: `https://twitter.com/intent/tweet?text=${title}&url=${url}`,
        };
        window.open(urls[platform], '_blank', 'width=600,height=400');
    },

    copyLink() {
        navigator.clipboard.writeText(window.location.href).then(() => {
            SFApp.showToast('Link copied to clipboard!', 'success');
        });
    },
};

document.addEventListener('DOMContentLoaded', () => {
    ProductDetail.init();
});