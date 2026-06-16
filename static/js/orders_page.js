/**
 * Sree Fashions - Orders Page JavaScript
 */

const OrdersPage = {
    orders: [],
    currentFilter: 'all',

    async init() {
        if (!SFToken.isLoggedIn()) {
            window.location.href = '/';
            return;
        }
        await this.loadOrders();
    },

    async loadOrders() {
        const data = await SFAPI.get('/orders/');
        const loading = document.getElementById('ordersLoading');
        const empty = document.getElementById('ordersEmpty');
        const list = document.getElementById('ordersList');

        if (loading) loading.style.display = 'none';

        if (!data.success || !data.orders?.length) {
            empty?.classList.remove('d-none');
            return;
        }

        this.orders = data.orders;
        list?.classList.remove('d-none');
        this.renderOrders(this.orders);
    },

    filterOrders(status, btn) {
        document.querySelectorAll('.order-tab').forEach(t => t.classList.remove('active'));
        btn?.classList.add('active');
        this.currentFilter = status;

        const filtered = status === 'all'
            ? this.orders
            : this.orders.filter(o => o.status === status);

        this.renderOrders(filtered);
    },

    renderOrders(orders) {
        const container = document.getElementById('ordersList');
        const empty = document.getElementById('ordersEmpty');
        if (!container) return;

        if (!orders.length) {
            container.innerHTML = '';
            empty?.classList.remove('d-none');
            return;
        }

        empty?.classList.add('d-none');

        container.innerHTML = orders.map(order => {
            const statusLabel = order.status.replace(/_/g, ' ');
            const date = new Date(order.created_at).toLocaleDateString('en-IN', {
                day: 'numeric', month: 'short', year: 'numeric'
            });

            const trackingSteps = this.getTrackingSteps(order.status);

            return `
                <div class="order-card">
                    <div class="order-card-header">
                        <div class="order-header-left">
                            <span class="order-number">Order #${order.order_number}</span>
                            <span class="order-date">${date}</span>
                        </div>
                        <div class="order-header-right">
                            <span class="status-badge status-${order.status}">
                                ${statusLabel}
                            </span>
                        </div>
                    </div>

                    <div class="order-card-body">
                        <div class="order-items-list">
                            ${order.items?.slice(0, 3).map(item => `
                                <div class="order-item-row">
                                    <div class="order-item-img">
                                        <img src="${item.product_image || '/static/images/product-placeholder.png'}"
                                            alt="${item.product_name}"
                                            onerror="this.src='/static/images/product-placeholder.png'">
                                    </div>
                                    <div class="order-item-info">
                                        <div class="order-item-name">${item.product_name}</div>
                                        <div class="order-item-meta">
                                            Qty: ${item.quantity}
                                            ${item.size ? ` | Size: ${item.size}` : ''}
                                            ${item.color ? ` | Color: ${item.color}` : ''}
                                        </div>
                                    </div>
                                    <div class="order-item-price">₹${parseFloat(item.total_price).toFixed(0)}</div>
                                </div>
                            `).join('')}
                            ${order.items?.length > 3 ? `
                                <div style="font-size:0.78rem;color:var(--sf-text-muted);padding:6px 0">
                                    + ${order.items.length - 3} more item(s)
                                </div>
                            ` : ''}
                        </div>

                        ${['confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered'].includes(order.status) ? `
                            <div class="order-tracking">
                                <div class="tracking-steps">
                                    ${trackingSteps}
                                </div>
                            </div>
                        ` : ''}
                    </div>

                    <div class="order-card-footer">
                        <div class="order-total-info">
                            <span class="order-total-label">Total Amount</span>
                            <span class="order-total-value">₹${parseFloat(order.total_amount).toFixed(0)}</span>
                        </div>
                        <div class="order-actions">
                            ${order.status === 'pending' && order.payment_method === 'upi' ? `
                                <a href="/payment/${order.order_number}/"
                                    class="order-action-btn order-action-btn-primary">
                                    <i class="bi bi-phone"></i> Pay Now
                                </a>
                            ` : order.payment_method === 'cod' && ['confirmed', 'pending'].includes(order.status) ? `
                                <span class="order-action-btn order-action-btn-outline" style="color:#d97706">
                                    <i class="bi bi-cash-stack"></i> Pay on Delivery
                                </span>
                                
                                <button class="order-action-btn order-action-btn-danger"
                                    onclick="OrdersPage.cancelOrder('${order.order_number}')">
                                    <i class="bi bi-x-circle"></i> Cancel
                                </button>
                            ` : ''}
                            ${order.status === 'payment_verification' ? `
                                <span class="order-action-btn order-action-btn-outline">
                                    <i class="bi bi-hourglass-split"></i> Verifying Payment
                                </span>
                            ` : ''}
                            ${order.status === 'delivered' ? `
                                <a href="/product/${order.items?.[0]?.product_name ? order.items[0].product_name.toLowerCase().replace(/\s+/g, '-') : '#'}/"
                                    class="order-action-btn order-action-btn-outline">
                                    <i class="bi bi-star"></i> Write Review
                                </a>
                            ` : ''}
                            <a href="/orders/${order.order_number}/"
                                class="order-action-btn order-action-btn-outline">
                                <i class="bi bi-eye"></i> View Details
                            </a>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    },

    getTrackingSteps(currentStatus) {
        const steps = [
            { key: 'confirmed', label: 'Confirmed', icon: 'bi-check' },
            { key: 'processing', label: 'Processing', icon: 'bi-gear' },
            { key: 'shipped', label: 'Shipped', icon: 'bi-truck' },
            { key: 'out_for_delivery', label: 'Out for Delivery', icon: 'bi-bicycle' },
            { key: 'delivered', label: 'Delivered', icon: 'bi-house-check' },
        ];

        const statusOrder = steps.map(s => s.key);
        const currentIndex = statusOrder.indexOf(currentStatus);

        return steps.map((step, index) => {
            let cls = '';
            if (index < currentIndex) cls = 'completed';
            else if (index === currentIndex) cls = 'active';

            return `
                <div class="tracking-step ${cls}">
                    <div class="tracking-dot">
                        <i class="bi ${index <= currentIndex ? 'bi-check' : step.icon}"></i>
                    </div>
                    <span class="tracking-label">${step.label}</span>
                </div>
            `;
        }).join('');
    },

    async cancelOrder(orderNumber) {
        if (!confirm(`Cancel order #${orderNumber}? This cannot be undone.`)) return;

        const data = await SFAPI.post(`/orders/${orderNumber}/cancel/`);

        if (data.success) {
            SFApp.showToast('Order cancelled successfully', 'success');
            await this.loadOrders();
        } else {
            SFApp.showToast(data.message || 'Cannot cancel this order', 'error');
        }
    },
};

document.addEventListener('DOMContentLoaded', () => OrdersPage.init());