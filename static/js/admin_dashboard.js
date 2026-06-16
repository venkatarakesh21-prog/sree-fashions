/**
 * Sree Fashions - Admin Dashboard JavaScript
 */

// ============================================================
// ADMIN AUTH CHECK
// ============================================================
const AdminAuth = {

    check() {
        const token = localStorage.getItem('sf_access_token');
        let user = null;

        try {
            user = JSON.parse(localStorage.getItem('sf_user') || '{}');
        } catch {
            user = {};
        }

        // Check if user is logged in
        if (!token) {
            this.redirectToLogin();
            return false;
        }

        // Check if user is admin/staff
        if (!user.is_staff && !user.is_superuser) {
            this.redirectAccessDenied();
            return false;
        }

        return true;
    },

    redirectToLogin() {
        sessionStorage.setItem('sf_show_login', '1');
        window.location.href = '/';
    },

    redirectAccessDenied() {
        sessionStorage.setItem('sf_access_denied', '1');
        window.location.href = '/';
    },

    getHeaders() {
        const token = localStorage.getItem('sf_access_token');
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'X-CSRFToken': document.cookie
                .split('csrftoken=')[1]?.split(';')[0] || '',
        };
    },

    async apiGet(endpoint) {
        try {
            const res = await fetch(`/api/v1${endpoint}`, {
                headers: this.getHeaders(),
            });
            return await res.json();
        } catch (e) {
            console.error('API GET error:', e);
            return { success: false, message: 'Network error' };
        }
    },

    async apiPost(endpoint, data) {
        try {
            const res = await fetch(`/api/v1${endpoint}`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(data),
            });
            return await res.json();
        } catch (e) {
            console.error('API POST error:', e);
            return { success: false, message: 'Network error' };
        }
    },

    async apiPut(endpoint, data) {
        try {
            const res = await fetch(`/api/v1${endpoint}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(data),
            });
            return await res.json();
        } catch (e) {
            console.error('API PUT error:', e);
            return { success: false, message: 'Network error' };
        }
    },

    async apiPostForm(endpoint, formData) {
        try {
            const headers = {
                'Authorization': `Bearer ${localStorage.getItem('sf_access_token')}`,
                'X-CSRFToken': document.cookie
                    .split('csrftoken=')[1]?.split(';')[0] || '',
            };
            const res = await fetch(`/api/v1${endpoint}`, {
                method: 'POST',
                headers,
                body: formData,
            });
            return await res.json();
        } catch (e) {
            console.error('API POST FORM error:', e);
            return { success: false, message: 'Network error' };
        }
    },
};

// ============================================================
// RUN AUTH CHECK ON ALL ADMIN PAGES
// ============================================================
(function() {
    // Run immediately - blocks page from loading if not admin
    if (window.location.pathname.startsWith('/admin-panel/')) {
        if (!AdminAuth.check()) {
            // Stop further execution
            document.body.style.display = 'none';
        }
    }
})();


// ============================================================
// SIDEBAR
// ============================================================
const AdminSidebar = {
    collapsed: false,

    init() {
        const toggleBtn = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('adminSidebar');
        const mainContent = document.getElementById('adminMain');
        const mobileBtn = document.getElementById('mobileMenuBtn');
        const overlay = document.getElementById('adminOverlay');

        // Desktop toggle
        toggleBtn?.addEventListener('click', () => {
            this.collapsed = !this.collapsed;
            sidebar?.classList.toggle('collapsed', this.collapsed);
            mainContent?.classList.toggle('expanded', this.collapsed);
        });

        // Mobile toggle
        mobileBtn?.addEventListener('click', () => {
            sidebar?.classList.add('mobile-open');
            overlay?.classList.add('active');
            document.body.style.overflow = 'hidden';
        });

        overlay?.addEventListener('click', () => {
            sidebar?.classList.remove('mobile-open');
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        });

        // Load admin info
        const user = JSON.parse(localStorage.getItem('sf_user') || '{}');
        if (user.first_name) {
            const nameEl = document.getElementById('sidebarAdminName');
            const emailEl = document.getElementById('sidebarAdminEmail');
            const avatarEl = document.getElementById('sidebarAdminAvatar');
            if (nameEl) nameEl.textContent = user.full_name || user.first_name;
            if (emailEl) emailEl.textContent = user.email;
            if (avatarEl) {
                if (user.avatar_url && !user.avatar_url.includes('default')) {
                    avatarEl.innerHTML = `<img src="${user.avatar_url}" alt="">`;
                } else {
                    avatarEl.textContent = (user.first_name || 'A')[0].toUpperCase();
                }
            }
        }
    },
};

// ============================================================
// DASHBOARD
// ============================================================
const AdminDashboard = {

    async initDashboard() {
        // Check auth FIRST before any other code
        if (!AdminAuth.check()) return;

        AdminSidebar.init();
        await Promise.all([
            this.loadStats(),
            this.loadRecentOrders(),
            this.loadPendingPayments(),
            this.loadTopProducts(),
        ]);
        this.initCharts();
    },

    async loadStats() {
        try {
            const [ordersData, usersData] = await Promise.all([
                AdminAuth.apiGet('/orders/'),
                AdminAuth.apiGet('/auth/profile/'),
            ]);

            if (ordersData.success) {
                const orders = ordersData.orders || [];
                const pending = orders.filter(o => o.status === 'pending').length;
                const revenue = orders
                    .filter(o => o.payment_status === 'verified')
                    .reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0);

                const setText = (id, val) => {
                    const el = document.getElementById(id);
                    if (el) el.textContent = val;
                };

                setText('totalRevenue', `₹${revenue.toLocaleString('en-IN')}`);
                setText('totalOrders', orders.length);
                setText('pendingOrders', pending);

                const pendingBadge = document.getElementById('sidebarPendingCount');
                if (pendingBadge) pendingBadge.textContent = pending;
            }
        } catch (e) {
            console.error('Stats error:', e);
        }
    },

    async loadRecentOrders() {
        const tbody = document.getElementById('recentOrdersTable');
        if (!tbody) return;

        try {
            const data = await AdminAuth.apiGet('/orders/');
            if (!data.success || !data.orders?.length) {
                tbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-muted">No orders yet</td></tr>';
                return;
            }

            const orders = data.orders.slice(0, 8);
            tbody.innerHTML = orders.map(order => {
                const statusColors = {
                    pending: 'warning',
                    confirmed: 'success',
                    shipped: 'info',
                    delivered: 'success',
                    cancelled: 'danger',
                    payment_verification: 'info',
                };
                const color = statusColors[order.status] || 'gray';

                return `
                    <tr>
                        <td><strong style="font-size:0.82rem">#${order.order_number}</strong></td>
                        <td style="font-size:0.82rem">${order.shipping_full_name || 'N/A'}</td>
                        <td style="font-weight:700">₹${parseFloat(order.total_amount).toFixed(0)}</td>
                        <td>
                            <span class="admin-badge badge-${color}">
                                ${order.status.replace(/_/g, ' ')}
                            </span>
                        </td>
                        <td>
                            <button class="admin-btn admin-btn-outline admin-btn-sm"
                                onclick="AdminOrders.openDetail('${order.order_number}')">
                                View
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (e) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-muted">Failed to load</td></tr>';
        }
    },

    async loadPendingPayments() {
        const container = document.getElementById('pendingPaymentsList');
        if (!container) return;

        try {
            const data = await AdminAuth.apiGet('/orders/');
            if (!data.success) return;

            const pendingPayments = (data.orders || [])
                .filter(o => o.payment_status === 'submitted')
                .slice(0, 5);

            const unverifiedBadge = document.getElementById('sidebarUnverifiedCount');
            if (unverifiedBadge) unverifiedBadge.textContent = pendingPayments.length;

            if (!pendingPayments.length) {
                container.innerHTML = `
                    <div class="text-center py-4" style="color:var(--admin-text-muted);font-size:0.85rem">
                        <i class="bi bi-check-circle" style="font-size:2rem;color:var(--admin-success);display:block;margin-bottom:8px"></i>
                        All payments verified!
                    </div>
                `;
                return;
            }

            container.innerHTML = pendingPayments.map(order => `
                <div class="activity-item" style="padding:12px 18px">
                    <div class="activity-dot" style="background:#fef3c7;color:#d97706">
                        <i class="bi bi-phone"></i>
                    </div>
                    <div class="activity-info">
                        <div class="activity-title">#${order.order_number}</div>
                        <div class="activity-desc">
                            ₹${parseFloat(order.total_amount).toFixed(0)} · ${order.shipping_full_name || ''}
                        </div>
                    </div>
                    <a href="/admin-panel/payments/" class="admin-btn admin-btn-warning admin-btn-sm" style="color:white">
                        Verify
                    </a>
                </div>
            `).join('');
        } catch (e) {
            container.innerHTML = '<div class="text-center py-3 text-muted" style="font-size:0.82rem">Failed to load</div>';
        }
    },

    async loadTopProducts() {
        const tbody = document.getElementById('topProductsTable');
        if (!tbody) return;

        try {
            const data = await AdminAuth.apiGet('/products/?ordering=-created_at');
            if (!data.success || !data.products?.length) {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center py-4 text-muted">No products</td></tr>';
                return;
            }

            const products = data.products.slice(0, 6);
            tbody.innerHTML = products.map(p => `
                <tr>
                    <td>
                        <div style="display:flex;align-items:center;gap:10px">
                            <img src="${p.thumbnail}"
                                class="table-product-img"
                                onerror="this.src='/static/images/product-placeholder.png'"
                                alt="${p.name}">
                            <div>
                                <div style="font-weight:600;font-size:0.82rem;max-width:180px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${p.name}</div>
                                ${p.is_best_seller ? '<span class="admin-badge badge-warning" style="font-size:0.6rem">Best Seller</span>' : ''}
                            </div>
                        </div>
                    </td>
                    <td style="font-size:0.8rem;color:var(--admin-text-muted)">${p.category_name || '-'}</td>
                    <td style="font-weight:700">₹${parseFloat(p.effective_price).toFixed(0)}</td>
                    <td>
                        <span class="admin-badge ${p.is_in_stock ? 'badge-success' : 'badge-danger'}">
                            ${p.is_in_stock ? 'In Stock' : 'Out of Stock'}
                        </span>
                    </td>
                </tr>
            `).join('');

            const productCount = document.getElementById('sidebarProductCount');
            if (productCount) productCount.textContent = data.count || products.length;
        } catch (e) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center py-4 text-muted">Failed to load</td></tr>';
        }
    },

    initCharts() {
        // Revenue Chart
        const revenueCtx = document.getElementById('revenueChart');
        if (revenueCtx) {
            const labels = [];
            const values = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                labels.push(d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }));
                values.push(Math.floor(Math.random() * 15000) + 2000);
            }

            new Chart(revenueCtx, {
                type: 'line',
                data: {
                    labels,
                    datasets: [{
                        label: 'Revenue (₹)',
                        data: values,
                        borderColor: '#1a1a1a',
                        backgroundColor: 'rgba(26,26,26,0.05)',
                        borderWidth: 2.5,
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: '#1a1a1a',
                        pointRadius: 4,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: ctx => `₹${ctx.parsed.y.toLocaleString('en-IN')}`
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: { color: 'rgba(0,0,0,0.04)' },
                            ticks: {
                                callback: v => `₹${(v/1000).toFixed(0)}k`,
                                font: { size: 11 },
                            },
                        },
                        x: {
                            grid: { display: false },
                            ticks: { font: { size: 11 } },
                        },
                    },
                }
            });
        }

        // Orders Donut Chart
        const ordersCtx = document.getElementById('ordersChart');
        if (ordersCtx) {
            const data = {
                labels: ['Delivered', 'Shipped', 'Processing', 'Pending', 'Cancelled'],
                datasets: [{
                    data: [45, 20, 15, 12, 8],
                    backgroundColor: ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444'],
                    borderWidth: 0,
                    hoverOffset: 4,
                }]
            };

            new Chart(ordersCtx, {
                type: 'doughnut',
                data,
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                    },
                    cutout: '70%',
                }
            });

            const legendEl = document.getElementById('orderLegend');
            if (legendEl) {
                const colors = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444'];
                legendEl.innerHTML = data.labels.map((label, i) => `
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
                        <div style="width:10px;height:10px;border-radius:50%;background:${colors[i]};flex-shrink:0"></div>
                        <span style="font-size:0.78rem;color:var(--admin-text-muted);flex:1">${label}</span>
                        <span style="font-size:0.78rem;font-weight:600">${data.datasets[0].data[i]}%</span>
                    </div>
                `).join('');
            }
        }
    },
};

// ============================================================
// ORDERS MANAGEMENT
// ============================================================
const AdminOrders = {
    orders: [],
    currentPage: 1,
    perPage: 15,

    async init() {
        if (!AdminAuth.check()) return;
        AdminSidebar.init();
        await this.loadOrders();
    },

    async loadOrders() {
        const data = await AdminAuth.apiGet('/orders/');
        if (data.success) {
            this.orders = data.orders || [];
            this.renderOrders(this.orders);
        }
    },

    applyFilters() {
        const status = document.getElementById('orderStatusFilter')?.value;
        const search = document.getElementById('orderSearchInput')?.value?.toLowerCase();
        const date = document.getElementById('orderDateFilter')?.value;

        let filtered = this.orders;

        if (status) filtered = filtered.filter(o => o.status === status);
        if (search) {
            filtered = filtered.filter(o =>
                o.order_number.toLowerCase().includes(search) ||
                (o.shipping_full_name || '').toLowerCase().includes(search)
            );
        }
        if (date) {
            filtered = filtered.filter(o =>
                new Date(o.created_at).toDateString() === new Date(date).toDateString()
            );
        }

        this.renderOrders(filtered);
    },

    clearFilters() {
        const ids = ['orderStatusFilter', 'orderSearchInput', 'orderDateFilter'];
        ids.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        this.renderOrders(this.orders);
    },

    renderOrders(orders) {
        const tbody = document.getElementById('ordersTableBody');
        const countEl = document.getElementById('ordersResultCount');
        const pageInfo = document.getElementById('adminOrderPageInfo');

        if (countEl) countEl.textContent = `${orders.length} orders found`;
        if (pageInfo) pageInfo.textContent = `Showing ${orders.length} orders`;

        if (!tbody) return;

        if (!orders.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center py-5 text-muted">
                        <i class="bi bi-inbox" style="font-size:2.5rem;display:block;margin-bottom:12px;opacity:0.3"></i>
                        No orders found
                    </td>
                </tr>
            `;
            return;
        }

        const paymentStatusColors = {
            pending: 'warning',
            submitted: 'info',
            verified: 'success',
            failed: 'danger',
        };

        const orderStatusColors = {
            pending: 'warning',
            payment_verification: 'info',
            confirmed: 'success',
            processing: 'purple',
            shipped: 'info',
            delivered: 'success',
            cancelled: 'danger',
        };

        tbody.innerHTML = orders.map(order => {
            const date = new Date(order.created_at).toLocaleDateString('en-IN', {
                day: 'numeric', month: 'short', year: 'numeric'
            });
            const itemCount = order.items?.length || 0;
            const payColor = paymentStatusColors[order.payment_status] || 'gray';
            const orderColor = orderStatusColors[order.status] || 'gray';

            return `
                <tr>
                    <td>
                        <strong style="font-size:0.82rem">#${order.order_number}</strong>
                    </td>
                    <td>
                        <div style="font-size:0.82rem;font-weight:600">${order.shipping_full_name || 'N/A'}</div>
                        <div style="font-size:0.72rem;color:var(--admin-text-muted)">${order.shipping_phone || ''}</div>
                    </td>
                    <td style="font-size:0.8rem">${itemCount} item${itemCount !== 1 ? 's' : ''}</td>
                    <td style="font-weight:700">₹${parseFloat(order.total_amount).toFixed(0)}</td>
                    <td>
                        <span class="admin-badge badge-${payColor}">
                            ${order.payment_status}
                        </span>
                        ${order.payment_method === 'cod' ? `
                            <div style="margin-top:4px">
                                <span class="admin-badge badge-warning" style="font-size:0.62rem">
                                    <i class="bi bi-cash-stack"></i> COD
                                </span>
                            </div>
                        ` : `
                            <div style="margin-top:4px">
                                <span class="admin-badge badge-info" style="font-size:0.62rem">
                                    <i class="bi bi-phone"></i> UPI
                                </span>
                            </div>
                        `}
                    </td>
                    <td>
                        <span class="admin-badge badge-${orderColor}">
                            ${order.status.replace(/_/g,' ')}
                        </span>
                    </td>
                    <td style="font-size:0.78rem;color:var(--admin-text-muted)">${date}</td>
                    <td>
                        <div style="display:flex;gap:4px">
                            <button class="admin-btn admin-btn-outline admin-btn-sm"
                                onclick="AdminOrders.openDetail('${order.order_number}')">
                                <i class="bi bi-eye"></i>
                            </button>
                            <button class="admin-btn admin-btn-primary admin-btn-sm"
                                onclick="AdminOrders.openUpdateStatus('${order.order_number}', '${order.status}')">
                                <i class="bi bi-pencil"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    },

    async openDetail(orderNumber) {
        const modal = new bootstrap.Modal(document.getElementById('orderDetailModal'));
        const body = document.getElementById('orderModalBody');
        const title = document.getElementById('orderModalTitle');
        const actions = document.getElementById('orderModalActions');

        if (title) title.textContent = `Order #${orderNumber}`;

        modal.show();

        const data = await AdminAuth.apiGet(`/orders/${orderNumber}/`);
        if (!data.success || !body) return;

        const order = data.order;
        const date = new Date(order.created_at).toLocaleDateString('en-IN', {
            day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        body.innerHTML = `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px">
                <div style="background:#f8f9fa;border-radius:10px;padding:14px">
                    <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:#999;margin-bottom:6px">Customer</div>
                    <div style="font-weight:700;font-size:0.9rem">${order.shipping_full_name}</div>
                    <div style="font-size:0.8rem;color:#666">${order.shipping_phone}</div>
                </div>
                <div style="background:#f8f9fa;border-radius:10px;padding:14px">
                    <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:#999;margin-bottom:6px">Order Date</div>
                    <div style="font-weight:600;font-size:0.85rem">${date}</div>
                    <div style="font-size:0.78rem;color:#666">Payment: ${order.payment_status}</div>
                </div>
                <div style="background:#f8f9fa;border-radius:10px;padding:14px;grid-column:1/-1">
                    <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:#999;margin-bottom:6px">Delivery Address</div>
                    <div style="font-size:0.85rem;color:#444;line-height:1.6">
                        ${order.shipping_address_line1}
                        ${order.shipping_address_line2 ? ', ' + order.shipping_address_line2 : ''}
                        ${order.shipping_landmark ? ', Near ' + order.shipping_landmark : ''}
                        <br>${order.shipping_city}, ${order.shipping_state} - ${order.shipping_pincode}
                    </div>
                </div>
            </div>

            <table style="width:100%;border-collapse:collapse;font-size:0.83rem;margin-bottom:16px">
                <thead>
                    <tr style="background:#f8f9fa">
                        <th style="padding:10px;text-align:left;font-size:0.7rem;text-transform:uppercase;color:#999">Item</th>
                        <th style="padding:10px;text-align:right;font-size:0.7rem;text-transform:uppercase;color:#999">Qty</th>
                        <th style="padding:10px;text-align:right;font-size:0.7rem;text-transform:uppercase;color:#999">Price</th>
                    </tr>
                </thead>
                <tbody>
                    ${order.items?.map(item => `
                        <tr style="border-bottom:1px solid #f0f0f0">
                            <td style="padding:10px">
                                <div style="font-weight:600">${item.product_name}</div>
                                <div style="font-size:0.72rem;color:#999">
                                    ${item.size ? 'Size: ' + item.size : ''}
                                    ${item.color ? ' | Color: ' + item.color : ''}
                                    ${item.product_sku ? ' | SKU: ' + item.product_sku : ''}
                                </div>
                            </td>
                            <td style="padding:10px;text-align:right">${item.quantity}</td>
                            <td style="padding:10px;text-align:right;font-weight:700">₹${parseFloat(item.total_price).toFixed(0)}</td>
                        </tr>
                    `).join('')}
                </tbody>
                <tfoot>
                    <tr><td colspan="3" style="padding:8px 10px;border-top:1px solid #e5e7eb">
                        <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:#666">
                            <span>Subtotal</span><span>₹${parseFloat(order.subtotal).toFixed(0)}</span>
                        </div>
                        ${parseFloat(order.discount_amount) > 0 ? `
                            <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:#10b981">
                                <span>Discount</span><span>-₹${parseFloat(order.discount_amount).toFixed(0)}</span>
                            </div>
                        ` : ''}
                        <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:#666">
                            <span>Shipping</span><span>${parseFloat(order.shipping_charge) === 0 ? 'FREE' : '₹' + parseFloat(order.shipping_charge).toFixed(0)}</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;font-size:1rem;font-weight:700;padding-top:8px;border-top:1px solid #e5e7eb;margin-top:4px">
                            <span>Total</span><span>₹${parseFloat(order.total_amount).toFixed(0)}</span>
                        </div>
                    </td></tr>
                </tfoot>
            </table>

            ${order.payment_info ? `
                <div style="background:#fffbeb;border:1px solid #fcd34d;border-radius:10px;padding:14px">
                    <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:#92400e;margin-bottom:8px">Payment Info</div>
                    <div style="font-size:0.83rem;color:#78350f">
                        Status: <strong>${order.payment_info.status}</strong>
                        ${order.payment_info.utr_number ? ` | UTR: <strong>${order.payment_info.utr_number}</strong>` : ''}
                    </div>
                </div>
            ` : ''}
        `;

        if (actions) {
            actions.innerHTML = `
                <button class="admin-btn admin-btn-primary"
                    onclick="bootstrap.Modal.getInstance(document.getElementById('orderDetailModal')).hide();
                    AdminOrders.openUpdateStatus('${order.order_number}', '${order.status}')">
                    <i class="bi bi-pencil me-1"></i>Update Status
                </button>
                ${order.payment_status === 'submitted' ? `
                    <a href="/admin-panel/payments/" class="admin-btn admin-btn-warning" style="color:white">
                        <i class="bi bi-phone me-1"></i>Verify Payment
                    </a>
                ` : ''}
            `;
        }
    },

    openUpdateStatus(orderNumber, currentStatus) {
        const modal = new bootstrap.Modal(document.getElementById('updateStatusModal'));
        const input = document.getElementById('updateOrderNumber');
        const select = document.getElementById('newOrderStatus');

        if (input) input.value = orderNumber;
        if (select) select.value = currentStatus;

        modal.show();
    },

    async updateStatus() {
        const orderNumber = document.getElementById('updateOrderNumber')?.value;
        const status = document.getElementById('newOrderStatus')?.value;
        const tracking = document.getElementById('trackingNumber')?.value;
        const note = document.getElementById('adminNote')?.value;

        if (!orderNumber || !status) return;

        const data = await AdminAuth.apiPost(`/orders/${orderNumber}/update-status/`, {
            status, tracking_number: tracking, admin_note: note
        });

        if (data.success) {
            bootstrap.Modal.getInstance(document.getElementById('updateStatusModal'))?.hide();
            alert(`Order #${orderNumber} updated to "${status}"!`);
            await this.loadOrders();
        } else {
            alert(data.message || 'Failed to update status');
        }
    },

    exportCSV() {
        const rows = [['Order #', 'Customer', 'Phone', 'Amount', 'Status', 'Payment', 'Date']];
        this.orders.forEach(o => {
            rows.push([
                o.order_number,
                o.shipping_full_name,
                o.shipping_phone,
                o.total_amount,
                o.status,
                o.payment_status,
                new Date(o.created_at).toLocaleDateString('en-IN'),
            ]);
        });

        const csv = rows.map(r => r.join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `orders_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    },
};

// ============================================================
// PAYMENTS MANAGEMENT
// ============================================================
const AdminPayments = {
    currentPaymentId: null,

    async init() {
        if (!AdminAuth.check()) return;
        AdminSidebar.init();
        await this.loadPayments();
    },

    async loadPayments() {
        const tbody = document.getElementById('paymentsTableBody');
        if (!tbody) return;

        try {
            const statusFilter = document.getElementById('paymentStatusFilter')?.value || 'submitted';
            const data = await AdminAuth.apiGet('/orders/');
            if (!data.success) return;

            const orders = (data.orders || []).filter(o => {
                if (!statusFilter) return true;
                return o.payment_status === statusFilter;
            });

            const submitted = orders.filter(o => o.payment_status === 'submitted').length;
            const setText = (id, val) => {
                const el = document.getElementById(id);
                if (el) el.textContent = val;
            };
            setText('statSubmitted', submitted);

            if (!orders.length) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="9" class="text-center py-5 text-muted">
                            <i class="bi bi-check-circle" style="font-size:2.5rem;display:block;margin-bottom:12px;color:var(--admin-success)"></i>
                            No payments in this status
                        </td>
                    </tr>
                `;
                return;
            }

            tbody.innerHTML = orders.map(order => {
                const payment = order.payment_info || {};
                const date = payment.submitted_at
                    ? new Date(payment.submitted_at).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                      })
                    : '-';

                return `
                    <tr>
                        <td><strong style="font-size:0.82rem">#${order.order_number}</strong></td>
                        <td>
                            <div style="font-size:0.82rem;font-weight:600">${order.shipping_full_name || 'N/A'}</div>
                        </td>
                        <td style="font-weight:700">₹${parseFloat(order.total_amount).toFixed(0)}</td>
                        <td style="font-family:monospace;font-size:0.8rem">
                            ${payment.utr_number || '<span style="color:#999">Not submitted</span>'}
                        </td>
                        <td style="font-size:0.8rem">-</td>
                        <td>
                            ${payment.utr_number
                                ? `<a href="#" onclick="AdminPayments.viewScreenshot('${order.order_number}')" style="font-size:0.8rem;color:var(--admin-info)">
                                    <i class="bi bi-image me-1"></i>View
                                   </a>`
                                : '<span style="color:#999;font-size:0.8rem">-</span>'
                            }
                        </td>
                        <td style="font-size:0.78rem;color:var(--admin-text-muted)">${date}</td>
                        <td>
                            <span class="admin-badge badge-${order.payment_status === 'verified' ? 'success' : order.payment_status === 'rejected' ? 'danger' : 'warning'}">
                                ${order.payment_status}
                            </span>
                        </td>
                        <td>
                            ${order.payment_status === 'submitted' ? `
                                <div style="display:flex;gap:4px">
                                    <button class="admin-btn admin-btn-success admin-btn-sm"
                                        onclick="AdminPayments.openVerify('${order.order_number}')">
                                        <i class="bi bi-check"></i> Verify
                                    </button>
                                </div>
                            ` : `
                                <button class="admin-btn admin-btn-outline admin-btn-sm"
                                    onclick="AdminOrders.openDetail('${order.order_number}')">
                                    <i class="bi bi-eye"></i>
                                </button>
                            `}
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (e) {
            tbody.innerHTML = `<tr><td colspan="9" class="text-center py-4 text-muted">Failed to load payments</td></tr>`;
        }
    },

    async openVerify(orderNumber) {
        this.currentPaymentId = orderNumber;
        const modal = new bootstrap.Modal(document.getElementById('verifyPaymentModal'));
        const body = document.getElementById('verifyModalBody');

        modal.show();

        const data = await AdminAuth.apiGet(`/orders/${orderNumber}/`);
        if (!data.success || !body) return;

        const order = data.order;
        const payment = order.payment_info || {};

        body.innerHTML = `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px">
                <div style="background:#f8f9fa;border-radius:10px;padding:14px">
                    <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:#999;margin-bottom:6px">Order</div>
                    <div style="font-weight:700">#${order.order_number}</div>
                    <div style="font-size:1.2rem;font-weight:700;color:#1a1a1a;margin-top:4px">
                        ₹${parseFloat(order.total_amount).toFixed(0)}
                    </div>
                </div>
                <div style="background:#f8f9fa;border-radius:10px;padding:14px">
                    <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:#999;margin-bottom:6px">Customer</div>
                    <div style="font-weight:600">${order.shipping_full_name}</div>
                    <div style="font-size:0.8rem;color:#666">${order.shipping_phone}</div>
                </div>
            </div>

            ${payment.utr_number ? `
                <div style="background:#fffbeb;border:1px solid #fcd34d;border-radius:10px;padding:16px;margin-bottom:16px">
                    <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:#92400e;margin-bottom:10px">Payment Details</div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:0.83rem">
                        <div>
                            <span style="color:#999;font-size:0.72rem">UTR Number</span>
                            <div style="font-weight:700;font-family:monospace;font-size:0.95rem">${payment.utr_number}</div>
                        </div>
                        <div>
                            <span style="color:#999;font-size:0.72rem">Amount Expected</span>
                            <div style="font-weight:700;font-size:0.95rem">₹${parseFloat(order.total_amount).toFixed(0)}</div>
                        </div>
                    </div>
                </div>
            ` : `
                <div class="admin-alert admin-alert-warning">
                    <i class="bi bi-exclamation-triangle"></i>
                    Customer has not submitted payment proof yet.
                </div>
            `}

            <div style="margin-bottom:14px">
                <label style="font-size:0.75rem;font-weight:700;text-transform:uppercase;color:#999;display:block;margin-bottom:6px">Verification Note (Optional)</label>
                <textarea id="verifyNote" class="admin-input" rows="2" placeholder="Add a note..."></textarea>
            </div>
        `;
    },

    async approvePayment() {
        const orderNumber = this.currentPaymentId;
        const note = document.getElementById('verifyNote')?.value;

        if (!confirm(`Approve payment for order #${orderNumber}? This will confirm the order.`)) return;

        const data = await AdminAuth.apiPost(`/payments/${orderNumber}/admin-verify/`, {
            action: 'approve',
            note: note || '',
        });

        if (data.success) {
            bootstrap.Modal.getInstance(document.getElementById('verifyPaymentModal'))?.hide();
            alert(`Payment for order #${orderNumber} approved! Order confirmed.`);
            await this.loadPayments();
        } else {
            alert(data.message || 'Approval failed');
        }
    },

    async rejectPayment() {
        const orderNumber = this.currentPaymentId;
        const note = document.getElementById('verifyNote')?.value;

        if (!confirm(`Reject payment for order #${orderNumber}?`)) return;

        const data = await AdminAuth.apiPost(`/payments/${orderNumber}/admin-verify/`, {
            action: 'reject',
            note: note || 'Payment rejected by admin',
        });

        if (data.success) {
            bootstrap.Modal.getInstance(document.getElementById('verifyPaymentModal'))?.hide();
            alert(`Payment for order #${orderNumber} rejected.`);
            await this.loadPayments();
        } else {
            alert(data.message || 'Rejection failed');
        }
    },
};

// ============================================================
// PRODUCTS MANAGEMENT
// ============================================================
const AdminProducts = {
    products: [],
    currentPage: 1,

    async init() {
        if (!AdminAuth.check()) return;
        AdminSidebar.init();
        await this.loadProducts();
    },

    async loadProducts() {
        const data = await AdminAuth.apiGet('/products/');
        if (data.success) {
            this.products = data.products || [];
            this.renderProducts(this.products);

            const countEl = document.getElementById('productTotalCount');
            if (countEl) countEl.textContent = data.count || this.products.length;
        }
    },

    search() {
        clearTimeout(this._searchTimer);
        this._searchTimer = setTimeout(() => this.applyFilters(), 400);
    },

    applyFilters() {
        const query = document.getElementById('productSearch')?.value?.toLowerCase();
        const gender = document.getElementById('productGenderFilter')?.value;
        const status = document.getElementById('productStatusFilter')?.value;

        let filtered = this.products;
        if (query) {
            filtered = filtered.filter(p =>
                p.name.toLowerCase().includes(query) ||
                (p.category_name || '').toLowerCase().includes(query)
            );
        }
        if (gender) filtered = filtered.filter(p => p.gender === gender);
        if (status !== '') filtered = filtered.filter(p => String(p.is_active) === status);

        this.renderProducts(filtered);
    },

    renderProducts(products) {
        const tbody = document.getElementById('productsTableBody');
        if (!tbody) return;

        const pageInfo = document.getElementById('productPageInfo');
        if (pageInfo) pageInfo.textContent = `Showing ${products.length} products`;

        if (!products.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center py-5 text-muted">
                        <i class="bi bi-bag-x" style="font-size:2.5rem;display:block;margin-bottom:12px;opacity:0.3"></i>
                        No products found
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = products.map(p => `
            <tr>
                <td>
                    <div style="display:flex;align-items:center;gap:10px">
                        <img src="${p.thumbnail}"
                            class="table-product-img"
                            onerror="this.src='/static/images/product-placeholder.png'"
                            alt="${p.name}">
                        <div>
                            <div style="font-weight:600;font-size:0.82rem;max-width:200px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${p.name}</div>
                            ${p.brand ? `<div style="font-size:0.72rem;color:var(--admin-text-muted)">${p.brand}</div>` : ''}
                        </div>
                    </div>
                </td>
                <td style="font-size:0.8rem">${p.category_name || '-'}</td>
                <td>
                    <span class="admin-badge badge-gray" style="text-transform:capitalize">${p.gender}</span>
                </td>
                <td>
                    <div style="font-weight:700;font-size:0.85rem">₹${parseFloat(p.effective_price).toFixed(0)}</div>
                    ${p.discount_price ? `<div style="font-size:0.72rem;color:var(--admin-text-muted);text-decoration:line-through">₹${parseFloat(p.price).toFixed(0)}</div>` : ''}
                </td>
                <td>
                    <span class="admin-badge ${p.is_in_stock ? 'badge-success' : 'badge-danger'}">
                        ${p.is_in_stock ? 'In Stock' : 'Out of Stock'}
                    </span>
                </td>
                <td>
                    <span class="admin-badge ${p.is_active ? 'badge-success' : 'badge-gray'}">
                        ${p.is_active ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>
                    <span class="admin-badge ${p.is_featured ? 'badge-warning' : 'badge-gray'}">
                        ${p.is_featured ? 'Yes' : 'No'}
                    </span>
                </td>
                <td>
                    <div style="display:flex;gap:4px">
                        <a href="/product/${p.slug}/" target="_blank"
                            class="admin-btn admin-btn-outline admin-btn-sm">
                            <i class="bi bi-eye"></i>
                        </a>
                        <a href="/admin-panel/products/edit/${p.id}/"
                            class="admin-btn admin-btn-primary admin-btn-sm">
                            <i class="bi bi-pencil"></i>
                        </a>
                    </div>
                </td>
            </tr>
        `).join('');
    },
};

// ============================================================
// ADD PRODUCT
// ============================================================
const AddProduct = {
    variants: [],
    imageFiles: [],
    variantCount: 0,

    async init() {
        if (!AdminAuth.check()) return;
        AdminSidebar.init();
        await this.loadCategories();
    },

    async loadCategories() {
        const data = await AdminAuth.apiGet('/products/categories/');
        const select = document.getElementById('productCategory');
        if (!select) return;

        if (data.success && data.categories?.length) {
            select.innerHTML = '<option value="">Select Category</option>' +
                data.categories.map(c => `
                    <option value="${c.id}">${c.name}</option>
                    ${c.children?.map(child => `<option value="${child.id}">&nbsp;&nbsp;↳ ${child.name}</option>`).join('') || ''}
                `).join('');
        }
    },

    previewImages(input) {
        const files = Array.from(input.files);
        this.imageFiles = files;
        const grid = document.getElementById('imagesPreviewGrid');
        if (!grid) return;

        grid.innerHTML = files.map((file, i) => {
            const url = URL.createObjectURL(file);
            return `
                <div class="col-3">
                    <div style="position:relative;border-radius:8px;overflow:hidden;border:2px solid ${i === 0 ? 'var(--admin-primary)' : 'var(--admin-border)'}">
                        <img src="${url}" style="width:100%;height:80px;object-fit:cover">
                        ${i === 0 ? '<div style="position:absolute;top:4px;left:4px;background:var(--admin-primary);color:white;font-size:0.6rem;padding:2px 6px;border-radius:4px">Primary</div>' : ''}
                        <div style="position:absolute;top:4px;right:4px;background:rgba(0,0,0,0.5);color:white;font-size:0.7rem;padding:2px 8px;border-radius:4px">${file.name.split('.')[0].slice(0,10)}</div>
                    </div>
                </div>
            `;
        }).join('');
    },

    addVariant() {
        this.variantCount++;
        const id = this.variantCount;
        const container = document.getElementById('variantsList');
        if (!container) return;

        // Remove empty message if exists
        const emptyMsg = container.querySelector('div[style*="dashed"]');
        if (emptyMsg) emptyMsg.remove();

        const variantEl = document.createElement('div');
        variantEl.id = `variant-${id}`;
        variantEl.style.cssText = `
            border:1px solid var(--admin-border);
            border-radius:10px;
            padding:16px;
            margin-bottom:12px;
            background:#fafafa;
        `;
        variantEl.innerHTML = `
            <div style="display:flex;justify-content:space-between;
                align-items:center;margin-bottom:12px;
                padding-bottom:10px;border-bottom:1px solid var(--admin-border)">
                <strong style="font-size:0.85rem;
                    color:var(--admin-primary)">
                    <i class="bi bi-tag-fill me-2"></i>Variant ${id}
                </strong>
                <button type="button"
                    onclick="AddProduct.removeVariant(${id})"
                    class="admin-btn admin-btn-danger admin-btn-sm">
                    <i class="bi bi-trash me-1"></i>Remove
                </button>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);
                gap:12px;margin-bottom:12px">

                <div>
                    <label class="admin-label">Size</label>
                    <input type="text" class="admin-input"
                        placeholder="S, M, L, XL"
                        id="varSize_${id}">
                </div>

                <div>
                    <label class="admin-label">Color Name</label>
                    <input type="text" class="admin-input"
                        placeholder="Red, Blue..."
                        id="varColor_${id}">
                </div>

                <div>
                    <label class="admin-label">Color Code</label>
                    <input type="color" class="admin-input"
                        id="varColorHex_${id}"
                        value="#000000"
                        style="height:42px;padding:4px;cursor:pointer">
                </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);
                gap:12px">

                <div>
                    <label class="admin-label">
                        SKU <span style="color:var(--admin-danger)">*</span>
                    </label>
                    <input type="text" class="admin-input"
                        placeholder="SF-001"
                        id="varSku_${id}" required>
                </div>

                <div>
                    <label class="admin-label">
                        Stock <span style="color:var(--admin-danger)">*</span>
                    </label>
                    <input type="number" class="admin-input"
                        placeholder="50"
                        min="0"
                        value="0"
                        id="varStock_${id}" required>
                </div>

                <div>
                    <label class="admin-label">Extra Price (₹)</label>
                    <input type="number" class="admin-input"
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        value="0"
                        id="varExtra_${id}">
                </div>
            </div>
        `;

        container.appendChild(variantEl);

        // Auto-focus on SKU
        setTimeout(() => {
            document.getElementById(`varSku_${id}`)?.focus();
        }, 100);
    },

    removeVariant(id) {
        document.getElementById(`variant-${id}`)?.remove();

        const container = document.getElementById('variantsList');
        if (container && !container.querySelector('[id^="variant-"]')) {
            container.innerHTML = `
                <div class="text-muted" style="font-size:0.85rem;
                    padding:12px 0;text-align:center;
                    border:2px dashed var(--admin-border);
                    border-radius:8px">
                    <i class="bi bi-tags" style="font-size:1.5rem;
                        display:block;margin-bottom:6px;opacity:0.4"></i>
                    No variants added. Click "Add Variant" button to add size & color options.
                </div>
            `;
        }
    },

    async saveProduct() {
    const name = document.getElementById('productName')?.value?.trim();
    const description = document.getElementById('productDesc')?.value?.trim();
    const price = document.getElementById('productPrice')?.value;
    const category = document.getElementById('productCategory')?.value;
    const gender = document.getElementById('productGender')?.value;

    if (!name || !description || !price || !category || !gender) {
        alert('Please fill all required fields:\n• Name\n• Description\n• Price\n• Category\n• Gender');
        return;
    }

    // Collect variants from form
    const variants = [];
    const variantElements = document.querySelectorAll('[id^="variant-"]');

    variantElements.forEach(varEl => {
        const id = varEl.id.replace('variant-', '');
        const size = document.getElementById(`varSize_${id}`)?.value?.trim();
        const color = document.getElementById(`varColor_${id}`)?.value?.trim();
        const colorHex = document.getElementById(`varColorHex_${id}`)?.value || '#000000';
        const sku = document.getElementById(`varSku_${id}`)?.value?.trim();
        const stock = document.getElementById(`varStock_${id}`)?.value || 0;
        const extra = document.getElementById(`varExtra_${id}`)?.value || 0;

        // Only add if SKU is provided
        if (sku) {
            variants.push({
                size_name: size || '',
                color_name: color || '',
                color_hex: colorHex,
                sku: sku,
                stock: parseInt(stock) || 0,
                additional_price: parseFloat(extra) || 0,
            });
        }
    });

    // Validate variants
    if (variants.length === 0) {
        if (!confirm(
            '⚠️ No variants added!\n\n' +
            'Without variants, the product will show "Out of Stock".\n\n' +
            'Do you want to continue without variants?'
        )) {
            return;
        }
    }

    const payload = {
        name,
        description,
        short_description: document.getElementById('productShortDesc')?.value?.trim() || '',
        price: parseFloat(price),
        discount_price: parseFloat(document.getElementById('productDiscountPrice')?.value) || null,
        tax_percentage: parseFloat(document.getElementById('productTax')?.value) || 0,
        category: category,  // Keep as UUID string
        gender,
        brand: document.getElementById('productBrand')?.value?.trim() || '',
        material: document.getElementById('productMaterial')?.value?.trim() || '',
        tag_names: (document.getElementById('productTags')?.value || '')
            .split(',').map(t => t.trim()).filter(Boolean),
        is_active: document.getElementById('flagActive')?.checked ?? true,
        is_featured: document.getElementById('flagFeatured')?.checked ?? false,
        is_new_arrival: document.getElementById('flagNewArrival')?.checked ?? true,
        is_best_seller: document.getElementById('flagBestSeller')?.checked ?? false,
        is_flash_sale: document.getElementById('flagFlashSale')?.checked ?? false,
        flash_sale_end: document.getElementById('flashSaleEnd')?.value || null,
        variants_data: variants,
    };

    const btn = document.querySelector('.admin-btn-primary');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<div class="spinner-border spinner-border-sm me-2"></div>Saving...';
    }

    const data = await AdminAuth.apiPost('/products/', payload);

    if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-check-circle me-2"></i>Save Product';
    }

    if (data.success || data.id) {
        const productId = data.id || data.product?.id;

        // Upload images
        if (productId && this.imageFiles.length > 0) {
            const formData = new FormData();
            this.imageFiles.forEach(f => formData.append('images', f));
            await AdminAuth.apiPostForm(
                `/products/${productId}/images/`,
                formData
            );
        }

        alert(
            '✅ Product saved successfully!\n\n' +
            `📦 Variants created: ${variants.length}\n` +
            `🖼️ Images uploaded: ${this.imageFiles.length}`
        );

        window.location.href = '/admin-panel/products/';
    } else {
        const err = data.message ||
            data.name?.[0] ||
            data.price?.[0] ||
            data.category?.[0] ||
            JSON.stringify(data);
        alert('❌ Error: ' + err);
    }
},
};
// ============================================================
// EDIT PRODUCT
// ============================================================
const EditProduct = {
    productId: null,
    product: null,
    newImageFiles: [],

    async init() {
        AdminSidebar.init();
        AdminAuth.check();

        const idEl = document.getElementById('productId');
        if (!idEl?.value) {
            alert('Product ID missing');
            window.location.href = '/admin-panel/products/';
            return;
        }

        this.productId = idEl.value;
        await this.loadCategories();
        await this.loadProduct();
    },

    async loadCategories() {
        const data = await AdminAuth.apiGet('/products/categories/');
        const select = document.getElementById('editProductCategory');
        if (!select) return;

        if (data.success && data.categories?.length) {
            select.innerHTML = '<option value="">Select Category</option>' +
                data.categories.map(c => `
                    <option value="${c.id}">${c.name}</option>
                    ${c.children?.map(child =>
                        `<option value="${child.id}">&nbsp;&nbsp;↳ ${child.name}</option>`
                    ).join('') || ''}
                `).join('');
        }
    },

    async loadProduct() {
        // Try to find product by ID via products list
        const data = await AdminAuth.apiGet('/products/');
        if (!data.success) {
            alert('Failed to load product');
            return;
        }

        // Find product by ID
        const product = (data.products || []).find(
            p => p.id === this.productId
        );

        if (!product) {
            alert('Product not found!');
            window.location.href = '/admin-panel/products/';
            return;
        }

        // Get full product details using slug
        const detailData = await AdminAuth.apiGet(
            `/products/${product.slug}/`
        );

        if (!detailData.success) {
            alert('Failed to load product details');
            return;
        }

        this.product = detailData.product;
        this.fillForm(this.product);

        // Hide loading, show form
        document.getElementById('editLoading')?.classList.add('d-none');
        document.getElementById('editFormContainer')?.classList.remove('d-none');
    },

    fillForm(p) {
        const setValue = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.value = val || '';
        };

        const setChecked = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.checked = !!val;
        };

        setValue('editProductName', p.name);
        setValue('editProductShortDesc', p.short_description);
        setValue('editProductDesc', p.description);
        setValue('editProductPrice', p.price);
        setValue('editProductDiscountPrice', p.discount_price);
        setValue('editProductTax', p.tax_percentage);
        setValue('editProductGender', p.gender);
        setValue('editProductBrand', p.brand);
        setValue('editProductMaterial', p.material);

        // Category
        const catSelect = document.getElementById('editProductCategory');
        if (catSelect && p.category) {
            catSelect.value = p.category;
        }

        // Flags
        setChecked('editFlagActive', p.is_active);
        setChecked('editFlagFeatured', p.is_featured);
        setChecked('editFlagNewArrival', p.is_new_arrival);
        setChecked('editFlagBestSeller', p.is_best_seller);
        setChecked('editFlagFlashSale', p.is_flash_sale);

        if (p.is_flash_sale && p.flash_sale_end) {
            const wrapper = document.getElementById(
                'editFlashSaleDateWrapper'
            );
            if (wrapper) wrapper.style.display = 'block';
            const flashDate = new Date(p.flash_sale_end);
            setValue(
                'editFlashSaleEnd',
                flashDate.toISOString().slice(0, 16)
            );
        }

        // Info
        document.getElementById('editProductIdDisplay').textContent =
            p.id.slice(0, 8) + '...';
        document.getElementById('editProductSlugDisplay').textContent =
            p.slug;
        document.getElementById('editProductCreatedDisplay').textContent =
            new Date(p.created_at).toLocaleDateString('en-IN');
        document.getElementById('editProductUpdatedDisplay').textContent =
            new Date(p.updated_at).toLocaleDateString('en-IN');

        // View link
        const viewLink = document.getElementById('viewProductLink');
        if (viewLink) viewLink.href = `/product/${p.slug}/`;

        // Current images
        this.renderCurrentImages(p.images);

        // Variants
        this.renderVariants(p.variants);
    },

    renderCurrentImages(images) {
        const container = document.getElementById('currentImagesGrid');
        if (!container) return;

        if (!images || !images.length) {
            container.innerHTML = `
                <div class="col-12 text-muted" style="font-size:0.85rem">
                    No images uploaded yet.
                </div>
            `;
            return;
        }

        container.innerHTML = images.map((img, i) => `
            <div class="col-3">
                <div style="position:relative;border-radius:8px;
                    overflow:hidden;
                    border:2px solid ${img.is_primary ?
                        'var(--admin-primary)' :
                        'var(--admin-border)'}">
                    <img src="${img.image_url}"
                        style="width:100%;height:90px;object-fit:cover"
                        onerror="this.src='/static/images/product-placeholder.png'">
                    ${img.is_primary ? `
                        <div style="position:absolute;top:4px;left:4px;
                            background:var(--admin-primary);color:white;
                            font-size:0.6rem;padding:2px 6px;
                            border-radius:4px">Primary</div>
                    ` : ''}
                    <button onclick="EditProduct.deleteImage('${img.id}')"
                        style="position:absolute;top:4px;right:4px;
                        width:22px;height:22px;border-radius:50%;
                        background:rgba(239,68,68,0.9);color:white;
                        border:none;cursor:pointer;
                        display:flex;align-items:center;justify-content:center;
                        font-size:0.65rem">
                        <i class="bi bi-x"></i>
                    </button>
                </div>
            </div>
        `).join('');
    },

    renderVariants(variants) {
        const container = document.getElementById('variantsListEdit');
        if (!container) return;

        if (!variants || !variants.length) {
            container.innerHTML = `
                <div class="text-muted" style="font-size:0.85rem;padding:12px 0">
                    No variants yet.
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <table style="width:100%;font-size:0.82rem">
                <thead>
                    <tr style="background:var(--admin-bg)">
                        <th style="padding:8px;text-align:left">Size</th>
                        <th style="padding:8px;text-align:left">Color</th>
                        <th style="padding:8px;text-align:left">SKU</th>
                        <th style="padding:8px;text-align:right">Stock</th>
                    </tr>
                </thead>
                <tbody>
                    ${variants.map(v => `
                        <tr style="border-bottom:1px solid var(--admin-border)">
                            <td style="padding:8px">
                                ${v.size_detail?.name || '-'}
                            </td>
                            <td style="padding:8px">
                                ${v.color_detail ? `
                                    <span style="display:inline-flex;
                                        align-items:center;gap:4px">
                                        <span style="width:12px;height:12px;
                                            border-radius:50%;
                                            background:${v.color_detail.hex_code};
                                            border:1px solid #ddd">
                                        </span>
                                        ${v.color_detail.name}
                                    </span>
                                ` : '-'}
                            </td>
                            <td style="padding:8px;font-family:monospace;
                                font-size:0.75rem">
                                ${v.sku}
                            </td>
                            <td style="padding:8px;text-align:right;
                                font-weight:700;
                                color:${v.stock > 0 ?
                                    'var(--admin-success)' :
                                    'var(--admin-danger)'}">
                                ${v.stock}
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    previewNewImages(input) {
        const files = Array.from(input.files);
        this.newImageFiles = files;
        const grid = document.getElementById('newImagesPreviewGrid');
        if (!grid) return;

        grid.innerHTML = files.map(file => {
            const url = URL.createObjectURL(file);
            return `
                <div class="col-3">
                    <div style="position:relative;border-radius:8px;
                        overflow:hidden;
                        border:2px solid var(--admin-success)">
                        <img src="${url}"
                            style="width:100%;height:80px;object-fit:cover">
                        <div style="position:absolute;top:4px;left:4px;
                            background:var(--admin-success);color:white;
                            font-size:0.6rem;padding:2px 6px;
                            border-radius:4px">New</div>
                    </div>
                </div>
            `;
        }).join('');
    },

    async updateProduct() {
        if (!this.productId) return;

        const name = document.getElementById('editProductName')?.value?.trim();
        const description = document.getElementById('editProductDesc')?.value?.trim();
        const price = document.getElementById('editProductPrice')?.value;

        if (!name || !description || !price) {
            alert('Please fill required fields (Name, Description, Price)');
            return;
        }

        const editCategory = document.getElementById('editProductCategory')?.value;
        const payload = {
            name,
            description,
            short_description: document.getElementById('editProductShortDesc')?.value?.trim() || '',
            price: parseFloat(price),
            discount_price: parseFloat(document.getElementById('editProductDiscountPrice')?.value) || null,
            tax_percentage: parseFloat(document.getElementById('editProductTax')?.value) || 0,
            category: editCategory ? parseInt(editCategory) : null,
            gender: document.getElementById('editProductGender')?.value,
            brand: document.getElementById('editProductBrand')?.value?.trim() || '',
            material: document.getElementById('editProductMaterial')?.value?.trim() || '',
            is_active: document.getElementById('editFlagActive')?.checked ?? true,
            is_featured: document.getElementById('editFlagFeatured')?.checked ?? false,
            is_new_arrival: document.getElementById('editFlagNewArrival')?.checked ?? false,
            is_best_seller: document.getElementById('editFlagBestSeller')?.checked ?? false,
            is_flash_sale: document.getElementById('editFlagFlashSale')?.checked ?? false,
            flash_sale_end: document.getElementById('editFlashSaleEnd')?.value || null,
        };

        const btn = document.querySelector('.admin-btn-primary');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<div class="spinner-border spinner-border-sm me-2"></div>Saving...';
        }

        // Update product
        const data = await AdminAuth.apiPut(
            `/products/${this.productId}/update/`,
            payload
        );

        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="bi bi-check-circle me-2"></i>Save Changes';
        }

        if (data.success || data.id) {
            // Upload new images if any
            if (this.newImageFiles.length > 0) {
                const formData = new FormData();
                this.newImageFiles.forEach(f =>
                    formData.append('images', f)
                );
                await AdminAuth.apiPostForm(
                    `/products/${this.productId}/images/`,
                    formData
                );
            }

            alert('Product updated successfully!');
            window.location.reload();
        } else {
            const err = data.message ||
                data.name?.[0] ||
                JSON.stringify(data);
            alert('Error: ' + err);
        }
    },

    async deleteImage(imageId) {
        if (!confirm('Delete this image?')) return;

        const res = await fetch(
            `/api/v1/products/${this.productId}/images/`,
            {
                method: 'DELETE',
                headers: AdminAuth.getHeaders(),
                body: JSON.stringify({ image_id: imageId })
            }
        );
        const data = await res.json();

        if (data.success) {
            alert('Image deleted!');
            await this.loadProduct();
        }
    },

    async deleteProduct() {
        if (!confirm(`Delete "${this.product.name}"? This cannot be undone!`)) return;
        if (!confirm('Are you ABSOLUTELY sure?')) return;

        const res = await fetch(
            `/api/v1/products/${this.productId}/delete/`,
            {
                method: 'DELETE',
                headers: AdminAuth.getHeaders()
            }
        );
        const data = await res.json();

        if (data.success) {
            alert('Product deleted!');
            window.location.href = '/admin-panel/products/';
        } else {
            alert('Failed to delete product');
        }
    },
};

// ============================================================
// UPI SETTINGS MANAGEMENT
// ============================================================
const UPISettings = {
    settings: [],

    async init() {
        if (!AdminAuth.check()) return;
        AdminSidebar.init();
        await this.loadSettings();
    },

    async loadSettings() {
        const data = await AdminAuth.apiGet('/payments/upi-settings/');

        if (!data.success) {
            console.error('Failed to load UPI settings');
            return;
        }

        this.settings = data.settings || [];

        const countEl = document.getElementById('upiTotalCount');
        if (countEl) countEl.textContent = this.settings.length;

        this.renderActiveUPI();
        this.renderUPITable();
    },

    renderActiveUPI() {
        const container = document.getElementById('activeUPICard');
        if (!container) return;

        const active = this.settings.find(s => s.is_active);

        if (!active) {
            container.innerHTML = `
                <div class="text-center py-4">
                    <i class="bi bi-exclamation-triangle"
                        style="font-size:2.5rem;color:var(--admin-warning);
                        display:block;margin-bottom:12px"></i>
                    <h6 style="color:var(--admin-warning);font-weight:700">
                        No Active UPI ID!
                    </h6>
                    <p style="font-size:0.85rem;color:var(--admin-text-muted);
                        margin-bottom:16px">
                        Customers won't be able to make payments.
                        Please add and activate a UPI ID.
                    </p>
                    <button class="admin-btn admin-btn-primary"
                        onclick="UPISettings.showAddModal()">
                        <i class="bi bi-plus-lg me-1"></i>
                        Add UPI ID Now
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div style="padding:20px;background:#f0fdf4;border-radius:12px;
                border:1px solid #86efac">
                <div style="display:grid;grid-template-columns:1fr auto;
                    gap:20px;align-items:start">
                    <div>
                        <div style="font-size:0.7rem;font-weight:700;
                            text-transform:uppercase;letter-spacing:2px;
                            color:#15803d;margin-bottom:8px">
                            Currently Active
                        </div>
                        <div style="display:flex;align-items:center;gap:8px;
                            margin-bottom:16px">
                            <div style="font-family:monospace;font-size:1.4rem;
                                font-weight:700;color:#14532d">
                                ${active.upi_id}
                            </div>
                            <button class="admin-btn admin-btn-outline admin-btn-sm"
                                onclick="UPISettings.copyUPIId('${active.upi_id}')"
                                title="Copy UPI ID">
                                <i class="bi bi-copy"></i>
                            </button>
                        </div>
                        <div style="font-size:0.85rem;color:#166534">
                            <strong>Payee Name:</strong> ${active.payee_name}
                        </div>
                        ${active.notes ? `
                            <div style="font-size:0.78rem;color:#166534;
                                margin-top:6px;font-style:italic">
                                📝 ${active.notes}
                            </div>
                        ` : ''}
                        <div style="margin-top:14px;display:flex;gap:8px">
                            <button class="admin-btn admin-btn-primary admin-btn-sm"
                                onclick="UPISettings.editUPI(${active.id})">
                                <i class="bi bi-pencil me-1"></i>Edit
                            </button>
                            <a href="/payment/test-order/" target="_blank"
                                class="admin-btn admin-btn-outline admin-btn-sm">
                                <i class="bi bi-eye me-1"></i>Test Payment Page
                            </a>
                        </div>
                    </div>
                    ${active.qr_image ? `
                        <div style="text-align:center">
                            <img src="${active.qr_image}"
                                alt="QR Code"
                                style="width:120px;height:120px;
                                object-fit:contain;border:2px solid white;
                                border-radius:8px;background:white;
                                box-shadow:0 2px 10px rgba(0,0,0,0.1)">
                            <div style="font-size:0.7rem;color:#15803d;
                                margin-top:4px;font-weight:600">
                                Custom QR
                            </div>
                        </div>
                    ` : `
                        <div style="text-align:center;
                            background:rgba(255,255,255,0.5);
                            padding:20px;border-radius:8px;
                            min-width:120px">
                            <i class="bi bi-qr-code"
                                style="font-size:2.5rem;color:#15803d"></i>
                            <div style="font-size:0.7rem;color:#15803d;
                                margin-top:4px">
                                Auto-Generated QR
                            </div>
                        </div>
                    `}
                </div>
            </div>
        `;
    },

    renderUPITable() {
        const tbody = document.getElementById('upiTableBody');
        if (!tbody) return;

        if (!this.settings.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-5 text-muted">
                        <i class="bi bi-phone"
                            style="font-size:2.5rem;display:block;
                            margin-bottom:12px;opacity:0.3"></i>
                        No UPI IDs added yet
                        <div class="mt-3">
                            <button class="admin-btn admin-btn-primary admin-btn-sm"
                                onclick="UPISettings.showAddModal()">
                                <i class="bi bi-plus-lg me-1"></i>Add First UPI ID
                            </button>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.settings.map(s => {
            const date = new Date(s.updated_at).toLocaleDateString('en-IN', {
                day: 'numeric', month: 'short', year: 'numeric'
            });

            return `
                <tr>
                    <td>
                        <div style="font-family:monospace;font-weight:700;
                            font-size:0.9rem;color:var(--admin-primary)">
                            ${s.upi_id}
                        </div>
                        ${s.notes ? `
                            <div style="font-size:0.7rem;
                                color:var(--admin-text-muted);
                                font-style:italic;margin-top:2px">
                                ${s.notes.substring(0, 40)}${s.notes.length > 40 ? '...' : ''}
                            </div>
                        ` : ''}
                    </td>
                    <td style="font-size:0.85rem">${s.payee_name}</td>
                    <td>
                        ${s.qr_image ? `
                            <a href="${s.qr_image}" target="_blank"
                                class="admin-badge badge-info"
                                style="text-decoration:none">
                                <i class="bi bi-image me-1"></i>View
                            </a>
                        ` : `
                            <span class="admin-badge badge-gray">
                                Auto
                            </span>
                        `}
                    </td>
                    <td>
                        ${s.is_active ? `
                            <span class="admin-badge badge-success">
                                <i class="bi bi-check-circle me-1"></i>
                                Active
                            </span>
                        ` : `
                            <span class="admin-badge badge-gray">
                                Inactive
                            </span>
                        `}
                    </td>
                    <td style="font-size:0.78rem;
                        color:var(--admin-text-muted)">
                        ${date}
                    </td>
                    <td>
                        <div style="display:flex;gap:4px">
                            ${!s.is_active ? `
                                <button class="admin-btn admin-btn-success admin-btn-sm"
                                    onclick="UPISettings.setActive(${s.id})"
                                    title="Set as Active">
                                    <i class="bi bi-check"></i>
                                </button>
                            ` : ''}
                            <button class="admin-btn admin-btn-primary admin-btn-sm"
                                onclick="UPISettings.editUPI(${s.id})"
                                title="Edit">
                                <i class="bi bi-pencil"></i>
                            </button>
                            ${!s.is_active ? `
                                <button class="admin-btn admin-btn-danger admin-btn-sm"
                                    onclick="UPISettings.deleteUPI(${s.id})"
                                    title="Delete">
                                    <i class="bi bi-trash"></i>
                                </button>
                            ` : ''}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    },

    showAddModal() {
        // Reset form
        document.getElementById('upiEditId').value = '';
        document.getElementById('upiIdInput').value = '';
        document.getElementById('payeeNameInput').value = 'Sree Fashions';
        document.getElementById('upiNotes').value = '';
        document.getElementById('isActiveCheckbox').checked = true;
        document.getElementById('qrImageInput').value = '';
        document.getElementById('qrPreviewArea').style.display = 'none';

        // Update modal title
        document.getElementById('upiModalTitle').innerHTML =
            '<i class="bi bi-phone me-2"></i>Add New UPI ID';

        new bootstrap.Modal(document.getElementById('upiModal')).show();
    },

    editUPI(id) {
        const upi = this.settings.find(s => s.id === id);
        if (!upi) return;

        document.getElementById('upiEditId').value = upi.id;
        document.getElementById('upiIdInput').value = upi.upi_id;
        document.getElementById('payeeNameInput').value = upi.payee_name;
        document.getElementById('upiNotes').value = upi.notes || '';
        document.getElementById('isActiveCheckbox').checked = upi.is_active;
        document.getElementById('qrImageInput').value = '';

        // Show existing QR if any
        if (upi.qr_image) {
            document.getElementById('qrPreviewImg').src = upi.qr_image;
            document.getElementById('qrPreviewArea').style.display = 'block';
        } else {
            document.getElementById('qrPreviewArea').style.display = 'none';
        }

        // Update modal title
        document.getElementById('upiModalTitle').innerHTML =
            '<i class="bi bi-pencil me-2"></i>Edit UPI ID';

        new bootstrap.Modal(document.getElementById('upiModal')).show();
    },

    previewQR(input) {
        const file = input.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            alert('File too large! Max 5MB allowed.');
            input.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            document.getElementById('qrPreviewImg').src = e.target.result;
            document.getElementById('qrPreviewArea').style.display = 'block';
        };
        reader.readAsDataURL(file);
    },

    removeQRPreview() {
        document.getElementById('qrImageInput').value = '';
        document.getElementById('qrPreviewArea').style.display = 'none';
    },

    async save() {
        const editId = document.getElementById('upiEditId').value;
        const upiId = document.getElementById('upiIdInput').value.trim();
        const payeeName = document.getElementById('payeeNameInput').value.trim();
        const notes = document.getElementById('upiNotes').value.trim();
        const isActive = document.getElementById('isActiveCheckbox').checked;
        const qrFile = document.getElementById('qrImageInput').files[0];

        // Validation
        if (!upiId) {
            alert('UPI ID is required!');
            return;
        }

        if (!upiId.includes('@')) {
            alert('Invalid UPI ID! Must contain @ (e.g., name@bank)');
            return;
        }

        if (!payeeName) {
            alert('Payee name is required!');
            return;
        }

        const formData = new FormData();
        formData.append('upi_id', upiId);
        formData.append('payee_name', payeeName);
        formData.append('notes', notes);
        formData.append('is_active', isActive ? 'true' : 'false');
        if (qrFile) {
            formData.append('qr_image', qrFile);
        }

        let endpoint, method;
        if (editId) {
            endpoint = `/payments/upi-settings/${editId}/`;
            method = 'PUT';
        } else {
            endpoint = '/payments/upi-settings/create/';
            method = 'POST';
        }

        try {
            const headers = {
                'Authorization': `Bearer ${localStorage.getItem('sf_access_token')}`,
                'X-CSRFToken': document.cookie
                    .split('csrftoken=')[1]?.split(';')[0] || '',
            };

            const res = await fetch(`/api/v1${endpoint}`, {
                method,
                headers,
                body: formData,
            });
            const data = await res.json();

            if (data.success) {
                bootstrap.Modal.getInstance(
                    document.getElementById('upiModal')
                )?.hide();
                alert('✅ ' + data.message);
                await this.loadSettings();
            } else {
                alert('❌ ' + (data.message || 'Failed to save'));
            }
        } catch (e) {
            alert('❌ Network error: ' + e.message);
        }
    },

    async setActive(id) {
        if (!confirm('Set this UPI ID as active? Current active UPI will be deactivated.')) {
            return;
        }

        const data = await AdminAuth.apiPost(
            `/payments/upi-settings/${id}/set-active/`,
            {}
        );

        if (data.success) {
            alert('✅ ' + data.message);
            await this.loadSettings();
        } else {
            alert('❌ ' + (data.message || 'Failed'));
        }
    },

    async deleteUPI(id) {
        const upi = this.settings.find(s => s.id === id);
        if (!upi) return;

        if (!confirm(`Delete UPI ID: ${upi.upi_id}?\n\nThis cannot be undone!`)) {
            return;
        }

        try {
            const res = await fetch(`/api/v1/payments/upi-settings/${id}/`, {
                method: 'DELETE',
                headers: AdminAuth.getHeaders(),
            });
            const data = await res.json();

            if (data.success) {
                alert('✅ ' + data.message);
                await this.loadSettings();
            } else {
                alert('❌ ' + (data.message || 'Failed to delete'));
            }
        } catch (e) {
            alert('❌ Network error: ' + e.message);
        }
    },

    copyUPIId(upiId) {
        navigator.clipboard.writeText(upiId).then(() => {
            alert(`✅ Copied: ${upiId}`);
        }).catch(() => {
            alert('Copy failed. Manually copy: ' + upiId);
        });
    },
};