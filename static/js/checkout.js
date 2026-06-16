/**
 * Sree Fashions - Checkout Page JavaScript (Fixed)
 */

const Checkout = {
    cart: null,
    selectedAddressId: null,
    currentStep: 1,
    selectedPaymentMethod: 'upi',

    async init() {
        if (!SFToken.isLoggedIn()) {
            window.location.href = '/';
            return;
        }
        await this.loadCart();
        await this.loadAddresses();
    },

    async loadCart() {
        const data = await SFAPI.get('/orders/cart/');
        if (!data.success || !data.cart?.items?.length) {
            window.location.href = '/cart/';
            return;
        }
        this.cart = data.cart;
        this.renderCartSummary(data.cart);
    },

    renderCartSummary(cart) {
        const previewEl = document.getElementById('checkoutItemsPreview');
        if (previewEl) {
            previewEl.innerHTML = cart.items.map(item => `
                <div class="checkout-item-preview">
                    <div class="co-item-img">
                        <img src="${item.product_thumbnail}"
                            alt="${item.product_name}"
                            onerror="this.src='/static/images/product-placeholder.png'">
                    </div>
                    <div class="co-item-info">
                        <div class="co-item-name">${item.product_name}</div>
                        <div class="co-item-qty">Qty: ${item.quantity}</div>
                    </div>
                    <div class="co-item-price">
                        ₹${parseFloat(item.total_price).toFixed(0)}
                    </div>
                </div>
            `).join('');
        }

        this.updateSummary();

        // Review items
        const reviewEl = document.getElementById('reviewItems');
        if (reviewEl) {
            reviewEl.innerHTML = cart.items.map(item => `
                <div class="review-item">
                    <div class="review-item-img">
                        <img src="${item.product_thumbnail}"
                            alt="${item.product_name}"
                            onerror="this.src='/static/images/product-placeholder.png'">
                    </div>
                    <div class="review-item-info">
                        <div class="review-item-name">
                            ${item.product_name}
                        </div>
                        <div class="review-item-meta">
                            Qty: ${item.quantity}
                            ${item.variant_detail?.size_detail
                                ? ` | Size: ${item.variant_detail.size_detail.name}`
                                : ''}
                        </div>
                    </div>
                    <div class="review-item-price">
                        ₹${parseFloat(item.total_price).toFixed(0)}
                    </div>
                </div>
            `).join('');
        }
    },

    updateSummary() {
        if (!this.cart) return;

        const subtotal = parseFloat(this.cart.subtotal || 0);
        const shipping = parseFloat(this.cart.shipping_charge || 0);
        const discount = parseFloat(this.cart.discount_amount || 0);

        let codCharge = 0;
        if (this.selectedPaymentMethod === 'cod') {
            codCharge = 50;
        }

        const total = subtotal - discount + shipping + codCharge;

        const set = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        set('coSubtotal', `₹${subtotal.toFixed(0)}`);
        set('coShipping', shipping === 0 ? 'FREE ✓' : `₹${shipping}`);
        set('coTotal', `₹${total.toFixed(0)}`);

        if (discount > 0) {
            document.getElementById('coDiscountLine')
                ?.classList.remove('d-none');
            set('coDiscount', `-₹${discount.toFixed(0)}`);
        }

        // Show/Hide COD charge line
        let codLine = document.getElementById('coCODLine');
        if (this.selectedPaymentMethod === 'cod' && codCharge > 0) {
            if (!codLine) {
                const totalLine = document.querySelector('.co-total-line');
                if (totalLine) {
                    totalLine.insertAdjacentHTML('beforebegin', `
                        <div class="co-summary-line" id="coCODLine">
                            <span style="color:#d97706">
                                <i class="bi bi-cash-stack me-1"></i>
                                COD Charge
                            </span>
                            <span style="color:#d97706;font-weight:600">
                                +₹${codCharge}
                            </span>
                        </div>
                    `);
                }
            }
        } else if (codLine) {
            codLine.remove();
        }
    },

    async loadAddresses() {
        const data = await SFAPI.get('/auth/addresses/');
        const container = document.getElementById('savedAddresses');
        if (!container) return;

        if (!data.success || !data.addresses?.length) {
            container.innerHTML = `
                <p class="text-muted" style="font-size:0.875rem;padding:12px 0">
                    No saved addresses. Please add one below.
                </p>
            `;
            this.toggleAddressForm();
            return;
        }

        container.innerHTML = data.addresses.map((addr, i) => `
            <div class="address-card ${i === 0 ? 'selected' : ''}"
                id="addrCard-${addr.id}"
                onclick="Checkout.selectAddress('${addr.id}', this)">
                <input type="radio" class="address-radio"
                    name="deliveryAddress"
                    value="${addr.id}"
                    ${i === 0 ? 'checked' : ''}>
                <div class="address-card-content">
                    <div class="address-name">
                        ${addr.full_name}
                        <span class="address-type-badge">
                            ${addr.address_type}
                        </span>
                        ${addr.is_default
                            ? '<span class="address-default-badge">Default</span>'
                            : ''}
                    </div>
                    <div class="address-text">
                        ${addr.address_line1}
                        ${addr.address_line2
                            ? ', ' + addr.address_line2 : ''}
                        ${addr.landmark
                            ? ', Near ' + addr.landmark : ''}
                        <br>
                        ${addr.city}, ${addr.state} - ${addr.pincode}
                    </div>
                    <div class="address-phone">
                        <i class="bi bi-telephone me-1"></i>
                        ${addr.phone}
                    </div>
                </div>
            </div>
        `).join('');

        if (data.addresses.length > 0) {
            const defaultAddr = data.addresses.find(a => a.is_default)
                || data.addresses[0];
            this.selectedAddressId = defaultAddr.id;
        }
    },

    selectAddress(addressId, cardEl) {
        this.selectedAddressId = addressId;

        document.querySelectorAll('.address-card').forEach(c => {
            c.classList.remove('selected');
            const radio = c.querySelector('.address-radio');
            if (radio) radio.checked = false;
        });

        cardEl.classList.add('selected');
        const radio = cardEl.querySelector('.address-radio');
        if (radio) radio.checked = true;
    },

    toggleAddressForm() {
        const form = document.getElementById('newAddressForm');
        const toggle = document.getElementById('addAddressToggle');
        if (form) {
            const isHidden = form.classList.contains('d-none');
            form.classList.toggle('d-none');
            if (toggle) {
                toggle.innerHTML = isHidden
                    ? '<i class="bi bi-x-circle me-2"></i>Cancel'
                    : '<i class="bi bi-plus-circle me-2"></i>Add New Address';
            }
        }
    },

    async saveAddress() {
        const addressType = document.querySelector(
            'input[name="addrType"]:checked'
        )?.value || 'home';

        const payload = {
            address_type: addressType,
            full_name: document.getElementById('addrFullName')?.value?.trim(),
            phone: document.getElementById('addrPhone')?.value?.trim(),
            address_line1: document.getElementById('addrLine1')?.value?.trim(),
            address_line2: document.getElementById('addrLine2')?.value?.trim(),
            landmark: document.getElementById('addrLandmark')?.value?.trim(),
            city: document.getElementById('addrCity')?.value?.trim(),
            state: document.getElementById('addrState')?.value,
            pincode: document.getElementById('addrPincode')?.value?.trim(),
            is_default: document.getElementById('addrDefault')?.checked || false,
        };

        if (!payload.full_name || !payload.phone
            || !payload.address_line1 || !payload.city
            || !payload.state || !payload.pincode) {
            SFApp.showToast('Please fill all required fields', 'warning');
            return;
        }

        const data = await SFAPI.post('/auth/addresses/', payload);

        if (data.success) {
            SFApp.showToast('Address saved!', 'success');
            this.toggleAddressForm();
            await this.loadAddresses();
            this.selectedAddressId = data.address.id;
        } else {
            const err = data.errors
                ? Object.values(data.errors)[0][0]
                : data.message;
            SFApp.showToast(err || 'Failed to save address', 'error');
        }
    },

    goToStep(step) {
        if (step === 2 && !this.selectedAddressId) {
            SFApp.showToast('Please select a delivery address', 'warning');
            return;
        }

        this.currentStep = step;

        document.querySelectorAll('.checkout-step-panel').forEach(p => {
            p.classList.add('d-none');
        });
        document.getElementById(`step${step}Panel`)
            ?.classList.remove('d-none');

        for (let i = 1; i <= 3; i++) {
            const indicator = document.getElementById(`step${i}Indicator`);
            if (indicator) {
                indicator.classList.remove('active', 'completed');
                if (i === step) indicator.classList.add('active');
                if (i < step) indicator.classList.add('completed');
            }
        }

        if (step === 2) {
            this.showAddressPreview();
            // Initialize payment method UI
            this.selectPaymentMethod(this.selectedPaymentMethod || 'upi');
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    showAddressPreview() {
        const preview = document.getElementById('selectedAddressPreview');
        if (!preview || !this.selectedAddressId) return;

        const selectedCard = document.getElementById(
            `addrCard-${this.selectedAddressId}`
        );
        if (selectedCard) {
            const name = selectedCard.querySelector('.address-name')
                ?.textContent?.trim().split('\n')[0]?.trim();
            const text = selectedCard.querySelector('.address-text')
                ?.textContent?.trim();
            const phone = selectedCard.querySelector('.address-phone')
                ?.textContent?.trim();

            preview.innerHTML = `
                <strong>${name || 'Selected Address'}</strong>
                ${text || ''}
                <br>${phone || ''}
            `;
        }
    },

    // ==================== PAYMENT METHOD SELECTION ====================
    selectPaymentMethod(method) {
        console.log('Payment method selected:', method);

        this.selectedPaymentMethod = method;

        // Update radio buttons
        const upiRadio = document.querySelector('input[name="paymentMethod"][value="upi"]');
        const codRadio = document.querySelector('input[name="paymentMethod"][value="cod"]');

        if (method === 'upi' && upiRadio) upiRadio.checked = true;
        if (method === 'cod' && codRadio) codRadio.checked = true;

        // Update visual selection
        document.getElementById('payUPI')?.classList.toggle('active', method === 'upi');
        document.getElementById('payCOD')?.classList.toggle('active', method === 'cod');

        // Show/Hide COD info box
        const codInfo = document.getElementById('codInfoBox');
        if (codInfo) {
            codInfo.style.display = method === 'cod' ? 'flex' : 'none';
        }

        // Update place order button text
        this.updatePlaceOrderButton(method);

        // Update summary with COD charge
        this.updateSummary();
    },

    updatePlaceOrderButton(method) {
        const btn = document.querySelector('#step2Panel .sf-btn-primary');
        if (!btn) return;

        if (method === 'cod') {
            btn.innerHTML = `
                <i class="bi bi-cash-stack me-2"></i>
                Place Order (Pay on Delivery)
            `;
        } else {
            btn.innerHTML = `
                <i class="bi bi-check-circle me-2"></i>
                Place Order & Pay via UPI
            `;
        }
    },

    async placeOrder() {
        if (!this.selectedAddressId) {
            SFApp.showToast('Please select an address', 'warning');
            this.goToStep(1);
            return;
        }

        const note = document.getElementById('orderNote')?.value?.trim();
        const btn = document.querySelector('#step2Panel .sf-btn-primary');
        const paymentMethod = this.selectedPaymentMethod || 'upi';

        console.log('Placing order with payment method:', paymentMethod);

        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `
                <div class="btn-spinner me-2"></div>
                Placing Order...
            `;
        }

        const payload = {
            address_id: this.selectedAddressId,
            payment_method: paymentMethod,
            customer_note: note || '',
        };

        console.log('Payload:', payload);

        const data = await SFAPI.post('/orders/create/', payload);

        console.log('Order response:', data);

        if (btn) {
            btn.disabled = false;
            this.updatePlaceOrderButton(paymentMethod);
        }

        if (data.success) {
            const order = data.order;
            console.log('Order created:', order.order_number);
            console.log('Order payment method:', order.payment_method);

            if (paymentMethod === 'cod') {
                SFApp.showToast(
                    '🎉 Order placed successfully! Pay on delivery.',
                    'success'
                );
                setTimeout(() => {
                    window.location.href = `/orders/${order.order_number}/`;
                }, 1500);
            } else {
                SFApp.showToast(
                    'Order placed! Redirecting to payment...',
                    'success'
                );
                setTimeout(() => {
                    window.location.href = `/payment/${order.order_number}/`;
                }, 1000);
            }
        } else {
            SFApp.showToast(
                data.message || 'Failed to place order',
                'error'
            );
            console.error('Order error:', data);
        }
    },
};

document.addEventListener('DOMContentLoaded', () => Checkout.init());