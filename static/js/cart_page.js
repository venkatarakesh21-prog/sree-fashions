/**
 * Sree Fashions - Cart Page JavaScript
 */

const CartPage = {

    async init() {
        if (!SFToken.isLoggedIn()) {
            window.location.href = '/';
            SFAuth.openAuthModal('login');
            return;
        }
        await this.loadCart();
    },

    async loadCart() {
        const data = await SFAPI.get('/orders/cart/');
        const loading = document.getElementById('cartPageLoading');
        const empty = document.getElementById('cartPageEmpty');
        const content = document.getElementById('cartPageContent');

        if (loading) loading.style.display = 'none';

        if (!data.success || !data.cart?.items?.length) {
            empty?.classList.remove('d-none');
            return;
        }

        content?.classList.remove('d-none');
        this.renderCartItems(data.cart);
        this.renderSummary(data.cart);
    },

    renderCartItems(cart) {
        const container = document.getElementById('cartPageItems');
        const countEl = document.getElementById('cartPageCount');

        if (!container) return;

        const count = cart.total_items || cart.items.length;
        if (countEl) {
            countEl.textContent = `${count} Item${count !== 1 ? 's' : ''}`;
        }

        container.innerHTML = cart.items.map(item => `
            <div class="cart-item-card" id="cartCard-${item.id}">
                <div class="cart-item-img">
                    <a href="/product/${item.product_detail?.slug || '#'}/">
                        <img
                            src="${item.product_thumbnail}"
                            alt="${item.product_name}"
                            onerror="this.src='/static/images/product-placeholder.png'"
                        >
                    </a>
                </div>
                <div class="cart-item-details">
                    <div class="cart-item-category">
                        ${item.product_detail?.category_name || ''}
                    </div>
                    <div class="cart-item-title">
                        <a href="/product/${item.product_detail?.slug || '#'}/">
                            ${item.product_name}
                        </a>
                    </div>
                    <div class="cart-item-variant-tags">
                        ${item.variant_detail?.size_detail ? `
                            <span class="variant-tag">
                                Size: ${item.variant_detail.size_detail.name}
                            </span>
                        ` : ''}
                        ${item.variant_detail?.color_detail ? `
                            <span class="variant-tag">
                                <span style="display:inline-block;
                                    width:8px;height:8px;border-radius:50%;
                                    background:${item.variant_detail.color_detail.hex_code};
                                    margin-right:4px">
                                </span>
                                ${item.variant_detail.color_detail.name}
                            </span>
                        ` : ''}
                    </div>
                    <div class="cart-item-bottom">
                        <div>
                            <span class="cart-item-page-price">
                                ₹${parseFloat(item.total_price).toFixed(0)}
                            </span>
                            ${item.product_detail?.discount_price ? `
                                <span class="cart-item-original-price">
                                    ₹${(parseFloat(item.unit_price) *
                                        item.quantity).toFixed(0)}
                                </span>
                            ` : ''}
                        </div>
                        <div class="cart-item-controls">
                            <div class="page-qty-control">
                                <button class="page-qty-btn"
                                    onclick="CartPage.updateQty(
                                        '${item.id}',
                                        ${item.quantity - 1}
                                    )">
                                    −
                                </button>
                                <span class="page-qty-num">
                                    ${item.quantity}
                                </span>
                                <button class="page-qty-btn"
                                    onclick="CartPage.updateQty(
                                        '${item.id}',
                                        ${item.quantity + 1}
                                    )">
                                    +
                                </button>
                            </div>
                            <button class="page-remove-btn"
                                onclick="CartPage.removeItem('${item.id}')"
                                title="Remove item">
                                <i class="bi bi-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    },

    renderSummary(cart) {
        const subtotal = parseFloat(cart.subtotal || 0);
        const shipping = parseFloat(cart.shipping_charge || 0);
        const discount = parseFloat(cart.discount_amount || 0);
        const total = parseFloat(cart.total || 0);

        const set = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        set('summarySubtotal', `₹${subtotal.toFixed(0)}`);
        set('summaryShipping', shipping === 0 ? 'FREE ✓' : `₹${shipping}`);
        set('summaryTotal', `₹${total.toFixed(0)}`);

        const discountLine = document.getElementById('summaryDiscountLine');
        if (discount > 0 && discountLine) {
            discountLine.classList.remove('d-none');
            set('summaryDiscount', `-₹${discount.toFixed(0)}`);
        }

        const freeBar = document.getElementById('freeShippingBar');
        if (freeBar) {
            if (shipping === 0) {
                freeBar.style.display = 'block';
                freeBar.innerHTML = `
                    <i class="bi bi-check-circle-fill me-1"></i>
                    You've unlocked FREE shipping!
                `;
            } else {
                const remaining = (999 - subtotal).toFixed(0);
                if (remaining > 0) {
                    freeBar.style.display = 'block';
                    freeBar.innerHTML = `
                        Add ₹${remaining} more for FREE shipping
                    `;
                    freeBar.style.background = '#fffbeb';
                    freeBar.style.color = '#92400e';
                }
            }
        }

        // Coupon state
        const couponRow = document.getElementById('couponRow');
        const couponAppliedRow = document.getElementById('couponAppliedRow');
        const appliedCode = document.getElementById('appliedCouponCode');

        if (cart.coupon_code) {
            couponRow?.classList.add('d-none');
            couponAppliedRow?.classList.remove('d-none');
            if (appliedCode) appliedCode.textContent = cart.coupon_code;
        } else {
            couponRow?.classList.remove('d-none');
            couponAppliedRow?.classList.add('d-none');
        }
    },

    async updateQty(itemId, newQty) {
        if (newQty < 1) {
            await this.removeItem(itemId);
            return;
        }

        const data = await SFAPI.put(
            `/orders/cart/items/${itemId}/update/`,
            { quantity: newQty }
        );

        if (data.success) {
            this.renderCartItems(data.cart);
            this.renderSummary(data.cart);
            SFCart.updateBadge(data.cart.total_items);
        } else {
            SFApp.showToast(data.message || 'Failed to update', 'error');
        }
    },

    async removeItem(itemId) {
        const card = document.getElementById(`cartCard-${itemId}`);
        if (card) {
            card.style.opacity = '0.5';
            card.style.transform = 'translateX(20px)';
            card.style.transition = 'all 0.3s ease';
        }

        const data = await SFAPI.delete(
            `/orders/cart/items/${itemId}/remove/`
        );

        if (data.success) {
            if (!data.cart?.items?.length) {
                document.getElementById('cartPageContent')
                    ?.classList.add('d-none');
                document.getElementById('cartPageEmpty')
                    ?.classList.remove('d-none');
                SFCart.updateBadge(0);
            } else {
                this.renderCartItems(data.cart);
                this.renderSummary(data.cart);
                SFCart.updateBadge(data.cart.total_items);
            }
            SFApp.showToast('Item removed!', 'info');
        }
    },

    async clearCart() {
        if (!confirm('Clear all items from cart?')) return;

        const data = await SFAPI.delete('/orders/cart/clear/');
        if (data.success) {
            document.getElementById('cartPageContent')
                ?.classList.add('d-none');
            document.getElementById('cartPageEmpty')
                ?.classList.remove('d-none');
            SFCart.updateBadge(0);
            SFApp.showToast('Cart cleared!', 'info');
        }
    },

    async applyCoupon() {
        const code = document.getElementById('cartCouponInput')?.value
            ?.trim().toUpperCase();

        if (!code) {
            SFApp.showToast('Enter a coupon code', 'warning');
            return;
        }

        const data = await SFAPI.post('/orders/cart/apply-coupon/', {
            coupon_code: code
        });

        if (data.success) {
            this.renderSummary(data.cart);
            SFApp.showToast(data.message, 'success');
        } else {
            SFApp.showToast(data.message || 'Invalid coupon', 'error');
        }
    },

    async removeCoupon() {
        const data = await SFAPI.delete('/orders/cart/remove-coupon/');
        if (data.success) {
            await this.loadCart();
            SFApp.showToast('Coupon removed', 'info');
        }
    },
};

document.addEventListener('DOMContentLoaded', () => CartPage.init());