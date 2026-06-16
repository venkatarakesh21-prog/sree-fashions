/**
 * Sree Fashions - Cart JavaScript
 */

const SFCart = {

    async initBadge() {
        if (!SFToken.isLoggedIn()) {
            this.updateBadge(0);
            return;
        }
        const data = await SFAPI.get("/orders/cart/");
        if (data.success && data.cart) {
            this.updateBadge(data.cart.total_items || 0);
        }
    },

    updateBadge(count) {
        const badges = document.querySelectorAll(
            "#cartBadge, #mobileCartBadge"
        );
        badges.forEach(badge => {
            badge.textContent = count;
            badge.style.display = count > 0 ? "flex" : "none";
        });
    },

    async openSidebar() {
        if (!SFToken.isLoggedIn()) {
            SFAuth.openAuthModal("login");
            return;
        }

        const sidebar = document.getElementById("sfCartSidebar");
        if (sidebar) {
            sidebar.classList.add("open");
            document.body.style.overflow = "hidden";
            await this.loadCartData();
        }
    },

    closeSidebar() {
        const sidebar = document.getElementById("sfCartSidebar");
        if (sidebar) {
            sidebar.classList.remove("open");
            document.body.style.overflow = "";
        }
    },

    async loadCartData() {
        const data = await SFAPI.get("/orders/cart/");
        if (data.success) {
            this.renderCart(data.cart);
        }
    },

    renderCart(cart) {
        const emptyState = document.getElementById("cartEmptyState");
        const itemsList = document.getElementById("cartItemsList");
        const footer = document.getElementById("cartFooter");
        const countEl = document.getElementById("cartSidebarCount");

        if (!cart || !cart.items || cart.items.length === 0) {
            if (emptyState) emptyState.style.display = "flex";
            if (itemsList) itemsList.innerHTML = "";
            if (footer) footer.style.display = "none";
            if (countEl) countEl.textContent = "0 items";
            this.updateBadge(0);
            return;
        }

        if (emptyState) emptyState.style.display = "none";
        if (footer) footer.style.display = "block";

        const count = cart.total_items || cart.items.length;
        if (countEl) countEl.textContent = `${count} item${count !== 1 ? "s" : ""}`;
        this.updateBadge(count);

        if (itemsList) {
            itemsList.innerHTML = cart.items.map(item => `
                <div class="cart-item" id="cartItem-${item.id}">
                    <div class="cart-item-image">
                        <img
                            src="${item.product_thumbnail}"
                            alt="${item.product_name}"
                            onerror="this.src='/static/images/product-placeholder.png'"
                        >
                    </div>
                    <div class="cart-item-info">
                        <div class="cart-item-name">${item.product_name}</div>
                        <div class="cart-item-variant">
                            ${item.variant_detail ? `
                                ${item.variant_detail.size_detail ? "Size: " + item.variant_detail.size_detail.name : ""}
                                ${item.variant_detail.color_detail ? " | Color: " + item.variant_detail.color_detail.name : ""}
                            ` : ""}
                        </div>
                        <div class="cart-item-price-row">
                            <span class="cart-item-price">
                                ₹${parseFloat(item.total_price).toFixed(0)}
                            </span>
                            <div class="cart-qty-control">
                                <button class="cart-qty-btn"
                                    onclick="SFCart.updateQty('${item.id}', ${item.quantity - 1})">
                                    −
                                </button>
                                <span class="cart-qty-num">${item.quantity}</span>
                                <button class="cart-qty-btn"
                                    onclick="SFCart.updateQty('${item.id}', ${item.quantity + 1})">
                                    +
                                </button>
                            </div>
                            <button class="cart-remove-btn"
                                onclick="SFCart.removeItem('${item.id}')">
                                <i class="bi bi-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `).join("");
        }

        // Update summary
        const subtotal = parseFloat(cart.subtotal || 0);
        const shipping = parseFloat(cart.shipping_charge || 0);
        const discount = parseFloat(cart.discount_amount || 0);
        const total = parseFloat(cart.total || 0);

        const subtotalEl = document.getElementById("cartSubtotal");
        const shippingEl = document.getElementById("cartShipping");
        const totalEl = document.getElementById("cartTotal");
        const discountRow = document.getElementById("discountRow");
        const discountEl = document.getElementById("cartDiscount");
        const freeShippingEl = document.getElementById("freeShippingInfo");
        const couponApplied = document.getElementById("couponApplied");
        const couponCode = document.getElementById("couponAppliedCode");
        const couponInput = document.getElementById("couponInputGroup");

        if (subtotalEl) subtotalEl.textContent = `₹${subtotal.toFixed(0)}`;
        if (shippingEl) shippingEl.textContent = shipping === 0 ? "FREE" : `₹${shipping.toFixed(0)}`;
        if (totalEl) totalEl.textContent = `₹${total.toFixed(0)}`;

        if (discount > 0) {
            if (discountRow) discountRow.classList.remove("d-none");
            if (discountEl) discountEl.textContent = `-₹${discount.toFixed(0)}`;
        }

        if (cart.coupon_code) {
            if (couponApplied) couponApplied.classList.remove("d-none");
            if (couponInput) couponInput.classList.add("d-none");
            if (couponCode) couponCode.textContent = cart.coupon_code;
        } else {
            if (couponApplied) couponApplied.classList.add("d-none");
            if (couponInput) couponInput.classList.remove("d-none");
        }

        const remaining = 999 - subtotal;
        if (freeShippingEl) {
            if (shipping === 0) {
                freeShippingEl.innerHTML = `
                    <i class="bi bi-check-circle-fill me-1"></i>
                    You got FREE shipping!
                `;
            } else if (remaining > 0) {
                freeShippingEl.innerHTML = `
                    Add ₹${remaining.toFixed(0)} more for FREE shipping
                `;
            }
        }
    },

    async quickAdd(productId, slug) {
        if (!SFToken.isLoggedIn()) {
            SFAuth.openAuthModal("login");
            return;
        }

        const data = await SFAPI.post("/orders/cart/add/", {
            product_id: productId,
            quantity: 1,
        });

        if (data.success) {
            this.renderCart(data.cart);
            this.openSidebar();
            SFApp.showToast("Added to cart! 🛍️", "success");
        } else {
            SFApp.showToast(data.message || "Failed to add to cart", "error");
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
            this.renderCart(data.cart);
        } else {
            SFApp.showToast(data.message || "Failed to update", "error");
        }
    },

    async removeItem(itemId) {
        const item = document.getElementById(`cartItem-${itemId}`);
        if (item) {
            item.style.opacity = "0.5";
            item.style.transform = "translateX(20px)";
            item.style.transition = "all 0.3s ease";
        }

        const data = await SFAPI.delete(
            `/orders/cart/items/${itemId}/remove/`
        );

        if (data.success) {
            this.renderCart(data.cart);
            SFApp.showToast("Item removed from cart", "info");
        }
    },

    async applyCoupon() {
        const input = document.getElementById("couponInput");
        const code = input?.value?.trim().toUpperCase();

        if (!code) {
            SFApp.showToast("Please enter a coupon code", "warning");
            return;
        }

        const data = await SFAPI.post("/orders/cart/apply-coupon/", {
            coupon_code: code,
        });

        if (data.success) {
            this.renderCart(data.cart);
            SFApp.showToast(data.message, "success");
        } else {
            SFApp.showToast(data.message || "Invalid coupon", "error");
        }
    },

    async removeCoupon() {
        const data = await SFAPI.delete("/orders/cart/remove-coupon/");
        if (data.success) {
            await this.loadCartData();
            SFApp.showToast("Coupon removed", "info");
        }
    },

    initEvents() {
        const cartBtns = document.querySelectorAll(".cart-trigger");
        cartBtns.forEach(btn => {
            btn.addEventListener("click", () => this.openSidebar());
        });

        const overlay = document.getElementById("cartOverlay");
        const closeBtn = document.getElementById("cartCloseBtn");

        overlay?.addEventListener("click", () => this.closeSidebar());
        closeBtn?.addEventListener("click", () => this.closeSidebar());
    },
};
