/**
 * Sree Fashions - Main JavaScript (Complete Fixed Version)
 */

document.addEventListener('DOMContentLoaded', async () => {
    await SFApp.init();
});

const SFApp = {

    async init() {
        this.hideLoader();
        this.initNavbar();
        this.initSearch();
        this.initAnnouncement();
        this.initScrollTop();
        this.initSwipers();
        this.initCountdown();
        this.initProductTabs();
        this.initCompareFloat();

        // Auth & Cart
        await SFAuth.initNavbarState();
        await SFCart.initBadge();

        // Load page data
        this.loadHomepageData();
        this.loadNotificationCount();
    },

    // ==================== PAGE LOADER ====================
    hideLoader() {
        const loader = document.getElementById('pageLoader');
        if (!loader) return;
        setTimeout(() => {
            loader.style.opacity = '0';
            loader.style.visibility = 'hidden';
            setTimeout(() => loader.remove(), 500);
        }, 600);
    },

    // ==================== NAVBAR ====================
    initNavbar() {
        const navbar = document.getElementById('sfNavbar');
        if (!navbar) return;

        let lastScroll = 0;
        window.addEventListener('scroll', () => {
            const currentScroll = window.scrollY;
            if (currentScroll > 80) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
            lastScroll = currentScroll;
        }, { passive: true });
    },

    // ==================== SEARCH ====================
    initSearch() {
        const searchBar = document.getElementById('sfSearchBar');
        const searchInput = document.getElementById('globalSearchInput');
        const suggestions = document.getElementById('searchSuggestions');
        const desktopBtn = document.getElementById('desktopSearchBtn');
        const mobileBtn = document.getElementById('mobileSearchBtn');
        const closeBtn = document.getElementById('closeSearch');

        const openSearch = () => {
            searchBar?.classList.add('active');
            searchInput?.focus();
        };

        const closeSearch = () => {
            searchBar?.classList.remove('active');
            if (suggestions) suggestions.style.display = 'none';
        };

        desktopBtn?.addEventListener('click', openSearch);
        mobileBtn?.addEventListener('click', openSearch);
        closeBtn?.addEventListener('click', closeSearch);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeSearch();
        });

        let searchTimer;
        searchInput?.addEventListener('input', (e) => {
            clearTimeout(searchTimer);
            const query = e.target.value.trim();

            if (query.length < 2) {
                if (suggestions) suggestions.style.display = 'none';
                return;
            }

            searchTimer = setTimeout(async () => {
                const data = await SFAPI.get(
                    `/products/search/?q=${encodeURIComponent(query)}`
                );
                this.renderSearchSuggestions(data, suggestions, query);
            }, 350);
        });

        searchInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const query = e.target.value.trim();
                if (query) {
                    window.location.href = `/search/?q=${encodeURIComponent(query)}`;
                }
            }
        });

        // Close search when clicking outside
        document.addEventListener('click', (e) => {
            if (!searchBar?.contains(e.target) &&
                !desktopBtn?.contains(e.target) &&
                !mobileBtn?.contains(e.target)) {
                closeSearch();
            }
        });
    },

    renderSearchSuggestions(data, container, query) {
        if (!container) return;

        if (!data.success || !data.products?.length) {
            container.style.display = 'none';
            return;
        }

        const items = data.products.slice(0, 6);
        container.innerHTML = `
            <div style="padding:8px">
                ${items.map(p => `
                    <a href="/product/${p.slug}/"
                        style="display:flex;align-items:center;gap:12px;
                               padding:10px;border-radius:8px;
                               text-decoration:none;color:inherit;
                               transition:background 0.15s"
                        onmouseover="this.style.background='#f5f5f5'"
                        onmouseout="this.style.background=''">
                        <img src="${p.thumbnail}"
                            style="width:44px;height:52px;object-fit:cover;
                                   border-radius:6px;background:#f0f0f0;flex-shrink:0"
                            onerror="this.src='/static/images/product-placeholder.png'">
                        <div style="flex:1;min-width:0">
                            <div style="font-size:0.85rem;font-weight:600;
                                overflow:hidden;white-space:nowrap;text-overflow:ellipsis">
                                ${p.name}
                            </div>
                            <div style="font-size:0.75rem;color:#888">
                                ${p.category_name || ''}
                            </div>
                        </div>
                        <div style="font-size:0.85rem;font-weight:700;flex-shrink:0">
                            ${SF_CONFIG.CURRENCY}${parseFloat(p.effective_price).toFixed(0)}
                        </div>
                    </a>
                `).join('')}
                <div style="text-align:center;padding:10px 0;
                    border-top:1px solid #eee;margin-top:4px">
                    <a href="/search/?q=${encodeURIComponent(query)}"
                        style="font-size:0.8rem;color:#1a1a1a;font-weight:600;
                               text-decoration:none">
                        See all results for "${query}" →
                    </a>
                </div>
            </div>
        `;
        container.style.display = 'block';
    },

    // ==================== ANNOUNCEMENT BAR ====================
    initAnnouncement() {
        const bar = document.getElementById('announcementBar');
        const closeBtn = document.getElementById('closeAnnouncement');
        const items = document.querySelectorAll('.announcement-item');

        closeBtn?.addEventListener('click', () => {
            if (bar) {
                bar.style.height = bar.offsetHeight + 'px';
                bar.style.overflow = 'hidden';
                bar.style.transition = 'height 0.3s ease';
                setTimeout(() => { bar.style.height = '0'; }, 10);
            }
        });

        if (items.length <= 1) return;

        let current = 0;
        setInterval(() => {
            items[current].classList.remove('active');
            current = (current + 1) % items.length;
            items[current].classList.add('active');
        }, 3500);
    },

    // ==================== SCROLL TO TOP ====================
    initScrollTop() {
        const btn = document.getElementById('scrollTopBtn');
        if (!btn) return;

        window.addEventListener('scroll', () => {
            btn.classList.toggle('visible', window.scrollY > 400);
        }, { passive: true });

        btn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    },

    // ==================== COMPARE FLOAT BUTTON ====================
    initCompareFloat() {
        SFCompare.updateFloatBtn();
    },

    // ==================== SWIPERS ====================
    initSwipers() {
        // Hero Swiper
        if (document.querySelector('.heroSwiper')) {
            new Swiper('.heroSwiper', {
                loop: true,
                autoplay: {
                    delay: 5000,
                    disableOnInteraction: false
                },
                pagination: {
                    el: '.hero-pagination',
                    clickable: true,
                },
                navigation: {
                    nextEl: '.hero-next',
                    prevEl: '.hero-prev',
                },
                effect: 'fade',
                fadeEffect: { crossFade: true },
                speed: 800,
            });
        }

        // Flash Sale Swiper
        if (document.querySelector('.flashSaleSwiper')) {
            new Swiper('.flashSaleSwiper', {
                slidesPerView: 2,
                spaceBetween: 14,
                navigation: {
                    nextEl: '.flash-next',
                    prevEl: '.flash-prev',
                },
                breakpoints: {
                    576: { slidesPerView: 2, spaceBetween: 16 },
                    768: { slidesPerView: 3, spaceBetween: 16 },
                    992: { slidesPerView: 4, spaceBetween: 20 },
                    1200: { slidesPerView: 5, spaceBetween: 20 },
                },
            });
        }

        // Best Seller Swiper
        if (document.querySelector('.bestSellerSwiper')) {
            new Swiper('.bestSellerSwiper', {
                slidesPerView: 2,
                spaceBetween: 14,
                navigation: {
                    nextEl: '.swiper-button-next',
                    prevEl: '.swiper-button-prev'
                },
                breakpoints: {
                    576: { slidesPerView: 2 },
                    768: { slidesPerView: 3 },
                    992: { slidesPerView: 4 },
                },
            });
        }

        // Testimonial Swiper
        if (document.querySelector('.testimonialSwiper')) {
            new Swiper('.testimonialSwiper', {
                slidesPerView: 1,
                spaceBetween: 20,
                autoplay: { delay: 4500 },
                pagination: {
                    el: '.testimonial-pagination',
                    clickable: true,
                },
                breakpoints: {
                    768: { slidesPerView: 2 },
                    992: { slidesPerView: 3 },
                },
            });
        }
    },

    // ==================== COUNTDOWN ====================
    initCountdown() {
        const endTime = new Date();
        endTime.setHours(endTime.getHours() + 8);

        const update = () => {
            const now = new Date();
            const diff = endTime - now;
            if (diff <= 0) return;

            const h = Math.floor(diff / 3600000);
            const m = Math.floor((diff % 3600000) / 60000);
            const s = Math.floor((diff % 60000) / 1000);
            const pad = n => String(n).padStart(2, '0');

            // Hero countdown
            ['cHours', 'cMinutes', 'cSeconds'].forEach((id, i) => {
                const el = document.getElementById(id);
                if (el) el.textContent = pad([h, m, s][i]);
            });

            // Mini countdown
            ['fmHours', 'fmMinutes', 'fmSeconds'].forEach((id, i) => {
                const el = document.getElementById(id);
                if (el) el.textContent = pad([h, m, s][i]);
            });
        };

        update();
        setInterval(update, 1000);
    },

    // ==================== PRODUCT TABS ====================
    initProductTabs() {
        document.querySelectorAll('.product-tab').forEach(tab => {
            tab.addEventListener('click', async function () {
                document.querySelectorAll('.product-tab').forEach(t =>
                    t.classList.remove('active')
                );
                this.classList.add('active');

                const filter = this.dataset.filter;
                const container = document.getElementById('newArrivals');
                if (!container) return;

                let url = '/products/new-arrivals/';
                if (filter && filter !== 'all') {
                    url += `?gender=${filter}`;
                }

                container.innerHTML = Array(4).fill(`
                    <div class="col-6 col-md-4 col-lg-3">
                        <div class="product-skeleton">
                            <div class="skeleton skeleton-image"></div>
                            <div class="skeleton skeleton-text mt-2"></div>
                            <div class="skeleton skeleton-price mt-2"></div>
                        </div>
                    </div>
                `).join('');

                const data = await SFAPI.get(url);
                if (data.success && data.products) {
                    SFApp.renderProductGrid(data.products, container);
                }
            });
        });
    },

    // ==================== LOAD HOMEPAGE DATA ====================
    async loadHomepageData() {
        const isHomepage = window.location.pathname === '/';
        if (!isHomepage) return;

        await Promise.all([
            this.loadFeaturedProducts(),
            this.loadNewArrivals(),
            this.loadFlashSaleProducts(),
            this.loadBestSellers(),
        ]);

        if (SFToken.isLoggedIn()) {
            await this.loadRecentlyViewed();
        }
    },

    async loadFeaturedProducts() {
        const container = document.getElementById('featuredProducts');
        if (!container) return;
        const data = await SFAPI.get('/products/featured/');
        if (data.success) {
            this.renderProductGrid(data.products, container);
        }
    },

    async loadNewArrivals() {
        const container = document.getElementById('newArrivals');
        if (!container) return;
        const data = await SFAPI.get('/products/new-arrivals/');
        if (data.success) {
            this.renderProductGrid(data.products, container);
        }
    },

    async loadFlashSaleProducts() {
        const container = document.getElementById('flashSaleProducts');
        if (!container) return;
        const data = await SFAPI.get('/products/flash-sale/');
        if (data.success && data.products?.length) {
            container.innerHTML = data.products.map(p =>
                `<div class="swiper-slide">${this.renderProductCard(p)}</div>`
            ).join('');
        } else {
            // Hide flash sale section if no products
            const section = container.closest('section');
            if (section) section.style.display = 'none';
        }
    },

    async loadRecentlyViewed() {
        const container = document.getElementById('recentlyViewedProducts');
        const section = document.getElementById('recentlyViewedSection');
        if (!container || !section) return;

        const data = await SFAPI.get('/products/recently-viewed/');
        if (data.success && data.products?.length) {
            section.classList.remove('d-none');
            this.renderProductGrid(data.products.slice(0, 4), container);
        }
    },

    // ==================== NOTIFICATION COUNT ====================
    async loadNotificationCount() {
        if (!SFToken.isLoggedIn()) return;
        try {
            const data = await SFAPI.get('/notifications/unread-count/');
            if (data.success && data.unread_count > 0) {
                const badge = document.querySelector('.topbar-badge');
                if (badge) badge.textContent = data.unread_count;
            }
        } catch (e) { /* silent */ }
    },

    // ==================== RENDER FUNCTIONS ====================
    renderProductGrid(products, container) {
        if (!products || !products.length) {
            container.innerHTML = `
                <div class="col-12 text-center py-5">
                    <i class="bi bi-bag-x" style="font-size:3rem;color:#ccc;display:block;margin-bottom:12px"></i>
                    <p class="text-muted">No products found</p>
                </div>
            `;
            return;
        }

        container.innerHTML = products.map(p => `
            <div class="col-6 col-md-4 col-lg-3">
                ${this.renderProductCard(p)}
            </div>
        `).join('');
    },

    renderProductCard(p) {
        const isWishlisted = SFWishlist.isWishlisted(p.id);
        const compareList = SFCompare.getList();
        const isComparing = compareList.includes(p.slug);
        const ratingStars = this.generateStars(p.average_rating || 0);
        const effectivePrice = parseFloat(p.effective_price || p.price || 0);
        const originalPrice = parseFloat(p.price || 0);
        const discountPct = p.discount_percentage || 0;

        return `
            <div class="product-card" data-product-id="${p.id}">
                <div class="product-card-image">
                    <a href="/product/${p.slug}/">
                        <img
                            src="${p.thumbnail || '/static/images/product-placeholder.png'}"
                            alt="${p.name}"
                            loading="lazy"
                            onerror="this.src='/static/images/product-placeholder.png'"
                        >
                    </a>

                    <!-- Badges -->
                    <div class="product-badges">
                        ${p.is_new_arrival ? '<span class="product-badge badge-new">New</span>' : ''}
                        ${discountPct > 0 ? `<span class="product-badge badge-sale">${discountPct}% Off</span>` : ''}
                        ${p.is_flash_sale ? '<span class="product-badge badge-flash">Flash</span>' : ''}
                        ${p.is_best_seller ? '<span class="product-badge badge-hot">Hot</span>' : ''}
                    </div>

                    <!-- Actions Overlay -->
                    <div class="product-actions">
                        <button
                            class="product-action-btn ${isWishlisted ? 'wishlist-active' : ''}"
                            onclick="SFWishlist.toggle('${p.id}', this)"
                            title="${isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}"
                        >
                            <i class="bi bi-heart${isWishlisted ? '-fill' : ''}"></i>
                        </button>

                        <button
                            class="product-add-cart-btn"
                            onclick="SFCart.quickAdd('${p.id}', '${p.slug}')"
                        >
                            <i class="bi bi-bag-plus me-1"></i>Add to Cart
                        </button>

                        <button
                            class="product-action-btn ${isComparing ? 'active' : ''}"
                            onclick="SFCompare.add('${p.slug}', '${p.name.replace(/'/g, '')}'); this.classList.add('active')"
                            title="Compare"
                        >
                            <i class="bi bi-layout-split"></i>
                        </button>
                    </div>

                    ${!p.is_in_stock ? '<div class="out-of-stock-overlay">Out of Stock</div>' : ''}
                </div>

                <div class="product-card-body">
                    <div class="product-category">${p.category_name || ''}</div>
                    <div class="product-name">
                        <a href="/product/${p.slug}/">${p.name}</a>
                    </div>

                    ${p.review_count > 0 ? `
                        <div class="product-rating">
                            <div class="stars">${ratingStars}</div>
                            <span class="rating-count">(${p.review_count})</span>
                        </div>
                    ` : ''}

                    <div class="product-price">
                        <span class="price-current">
                            ${SF_CONFIG.CURRENCY}${effectivePrice.toFixed(0)}
                        </span>
                        ${p.discount_price ? `
                            <span class="price-original">
                                ${SF_CONFIG.CURRENCY}${originalPrice.toFixed(0)}
                            </span>
                            <span class="price-discount">${discountPct}% off</span>
                        ` : ''}
                    </div>

                    ${p.available_colors?.length ? `
                        <div class="product-colors">
                            ${p.available_colors.slice(0, 5).map(c =>
                                `<span class="color-swatch" style="background:${c.hex_code}" title="${c.name}"></span>`
                            ).join('')}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    },

    generateStars(rating) {
        let stars = '';
        for (let i = 1; i <= 5; i++) {
            if (rating >= i) {
                stars += '<i class="bi bi-star-fill"></i>';
            } else if (rating >= i - 0.5) {
                stars += '<i class="bi bi-star-half"></i>';
            } else {
                stars += '<i class="bi bi-star"></i>';
            }
        }
        return stars;
    },

    // ==================== TOAST NOTIFICATIONS ====================
    showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const icons = {
            success: 'bi-check-circle-fill',
            error: 'bi-x-circle-fill',
            warning: 'bi-exclamation-triangle-fill',
            info: 'bi-info-circle-fill',
        };

        const colors = {
            success: '#10b981',
            error: '#ef4444',
            warning: '#f59e0b',
            info: '#3b82f6',
        };

        const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;

        container.insertAdjacentHTML('beforeend', `
            <div id="${id}"
                style="background:white;border-left:4px solid ${colors[type] || colors.info};
                       border-radius:12px;box-shadow:0 4px 20px rgba(0,0,0,0.15);
                       min-width:260px;max-width:340px;animation:fadeInRight 0.3s ease;
                       margin-bottom:8px"
                role="alert">
                <div style="display:flex;align-items:center;padding:14px 16px;gap:12px">
                    <i class="bi ${icons[type] || icons.info}"
                        style="font-size:1.1rem;color:${colors[type] || colors.info};flex-shrink:0"></i>
                    <div style="flex:1;font-size:0.85rem;font-weight:500;
                        color:#1a1a1a;line-height:1.4">${message}</div>
                    <button onclick="document.getElementById('${id}')?.remove()"
                        style="background:none;border:none;cursor:pointer;
                               color:#999;font-size:0.85rem;flex-shrink:0;
                               padding:0 0 0 4px">✕</button>
                </div>
            </div>
        `);

        setTimeout(() => {
            const toast = document.getElementById(id);
            if (toast) {
                toast.style.opacity = '0';
                toast.style.transform = 'translateX(20px)';
                toast.style.transition = 'all 0.3s ease';
                setTimeout(() => toast.remove(), 300);
            }
        }, 4000);
    },
};

// ==================== WISHLIST ====================
const SFWishlist = {
    getList: () => {
        try {
            return JSON.parse(localStorage.getItem('sf_wishlist')) || [];
        } catch { return []; }
    },

    isWishlisted: (productId) => {
        return SFWishlist.getList().includes(String(productId));
    },

    async toggle(productId, btn) {
        if (!SFToken.isLoggedIn()) {
            SFAuth.openAuthModal('login');
            return;
        }

        const isWishlisted = this.isWishlisted(productId);

        if (isWishlisted) {
            const data = await SFAPI.delete('/wishlist/', {
                product_id: productId
            });
            if (data.success) {
                const list = this.getList().filter(id => id !== String(productId));
                localStorage.setItem('sf_wishlist', JSON.stringify(list));
                if (btn) {
                    btn.innerHTML = '<i class="bi bi-heart"></i>';
                    btn.classList.remove('wishlist-active');
                    btn.title = 'Add to Wishlist';
                }
                SFApp.showToast('Removed from wishlist', 'info');
                this.updateBadge();
            }
        } else {
            const data = await SFAPI.post('/wishlist/', {
                product_id: productId
            });
            if (data.success) {
                const list = [...this.getList(), String(productId)];
                localStorage.setItem('sf_wishlist', JSON.stringify(list));
                if (btn) {
                    btn.innerHTML = '<i class="bi bi-heart-fill"></i>';
                    btn.classList.add('wishlist-active');
                    btn.title = 'Remove from Wishlist';
                }
                SFApp.showToast('Added to wishlist! ❤️', 'success');
                this.updateBadge();
            } else {
                SFApp.showToast(data.message || 'Failed to add', 'error');
            }
        }
    },

    updateBadge() {
        const list = this.getList();
        const badge = document.getElementById('wishlistBadge');
        if (badge) {
            badge.textContent = list.length;
            badge.classList.toggle('d-none', list.length === 0);
        }
    },
};

// ==================== NEWSLETTER ====================
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('newsletterForm');
    const successEl = document.getElementById('newsletterSuccess');

    form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('newsletterEmail')?.value?.trim();

        if (!email) return;

        const btn = form.querySelector('.newsletter-btn');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<div class="btn-spinner"></div>';
        }

        const data = await SFAPI.post(
            '/core/newsletter/subscribe/',
            { email }
        );

        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<span class="btn-text">Subscribe</span><i class="bi bi-arrow-right btn-icon"></i>';
        }

        if (data.success) {
            if (form) form.classList.add('d-none');
            if (successEl) successEl.classList.remove('d-none');
        } else {
            SFApp.showToast(data.message || 'Subscription failed', 'error');
        }
    });

    // Show toast for access denied / login required
document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);

    if (params.get('access_denied') === '1') {
        setTimeout(() => {
            SFApp.showToast(
                '🚫 Access Denied! You need admin privileges to access that page.',
                'error'
            );
        }, 500);

        // Clean URL
        const newURL = window.location.pathname;
        window.history.replaceState({}, '', newURL);
    }

    if (params.get('login_required') === '1') {
        setTimeout(() => {
            SFApp.showToast(
                '🔐 Please login to continue.',
                'warning'
            );
            SFAuth.openAuthModal('login');
        }, 500);

        const newURL = window.location.pathname;
        window.history.replaceState({}, '', newURL);
    }
});

    // Contact form
    const contactForm = document.getElementById('contactForm');
    contactForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            name: document.getElementById('contactName')?.value?.trim(),
            email: document.getElementById('contactEmail')?.value?.trim(),
            phone: document.getElementById('contactPhone')?.value?.trim(),
            subject: document.getElementById('contactSubject')?.value,
            message: document.getElementById('contactMessage')?.value?.trim(),
        };

        const data = await SFAPI.post('/core/contact/', payload);

        if (data.success) {
            SFApp.showToast(data.message, 'success');
            contactForm.reset();
        } else {
            SFApp.showToast(data.message || 'Failed to send', 'error');
        }
    });

    // Init auth modal events
    if (typeof SFAuth !== 'undefined') {
        SFAuth.initModalEvents();
    }

    // Init cart events
    if (typeof SFCart !== 'undefined') {
        SFCart.initEvents();
    }

    // Init compare float button
    SFCompare.updateFloatBtn();
});

// Add fadeInRight animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeInRight {
        from { opacity: 0; transform: translateX(20px); }
        to { opacity: 1; transform: translateX(0); }
    }
`;
document.head.appendChild(style);

// ==================== HANDLE ADMIN REDIRECTS ====================
document.addEventListener('DOMContentLoaded', () => {

    // Show login modal if redirected from admin
    if (sessionStorage.getItem('sf_show_login') === '1') {
        sessionStorage.removeItem('sf_show_login');
        setTimeout(() => {
            SFApp.showToast(
                '🔐 Please login as admin to access that page',
                'warning'
            );
            if (typeof SFAuth !== 'undefined') {
                SFAuth.openAuthModal('login');
            }
        }, 800);
    }

    // Show access denied message
    if (sessionStorage.getItem('sf_access_denied') === '1') {
        sessionStorage.removeItem('sf_access_denied');
        setTimeout(() => {
            SFApp.showToast(
                '🚫 Access Denied! Admin privileges required.',
                'error'
            );
        }, 800);
    }
});