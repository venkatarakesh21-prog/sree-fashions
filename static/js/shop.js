/**
 * Sree Fashions - Shop Page JavaScript
 */

const ShopPage = {
    currentPage: 1,
    totalPages: 1,
    currentFilters: {},
    currentSort: '-created_at',
    currentView: 'grid',

    async init() {
        this.readURLParams();
        this.initFilterToggle();
        this.initSortChange();
        this.initPriceFilter();
        this.initSidebarToggle();
        await this.loadFilterOptions();
        await this.loadProducts();
    },

    readURLParams() {
        const params = new URLSearchParams(window.location.search);
        this.currentFilters = {};

        if (params.get('gender')) this.currentFilters.gender = params.get('gender');
        if (params.get('category')) this.currentFilters.category = params.get('category');
        if (params.get('min_price')) this.currentFilters.min_price = params.get('min_price');
        if (params.get('max_price')) this.currentFilters.max_price = params.get('max_price');
        if (params.get('is_featured')) this.currentFilters.is_featured = 'true';
        if (params.get('is_new_arrival')) this.currentFilters.is_new_arrival = 'true';
        if (params.get('is_best_seller')) this.currentFilters.is_best_seller = 'true';
        if (params.get('is_flash_sale')) this.currentFilters.is_flash_sale = 'true';
        if (params.get('q')) this.currentFilters.search = params.get('q');
        if (params.get('ordering')) this.currentSort = params.get('ordering');
        if (params.get('page')) this.currentPage = parseInt(params.get('page'));

        // Update UI from params
        this.syncUIWithFilters();
        this.updatePageTitle();
    },

    syncUIWithFilters() {
        const f = this.currentFilters;

        if (f.gender) {
            const radio = document.querySelector(`input[name="gender"][value="${f.gender}"]`);
            if (radio) radio.checked = true;
        }

        if (f.min_price) {
            const minInput = document.getElementById('minPrice');
            if (minInput) minInput.value = f.min_price;
        }

        if (f.max_price) {
            const maxInput = document.getElementById('maxPrice');
            if (maxInput) maxInput.value = f.max_price;
        }

        ['is_new_arrival', 'is_best_seller', 'is_flash_sale'].forEach(key => {
            if (f[key]) {
                const checkbox = document.querySelector(
                    `input[name="special"][value="${key}"]`
                );
                if (checkbox) checkbox.checked = true;
            }
        });

        const sortSelect = document.getElementById('sortSelect');
        if (sortSelect) sortSelect.value = this.currentSort;
    },

    updatePageTitle() {
        const titleEl = document.getElementById('shopPageTitle');
        const breadcrumbEl = document.getElementById('breadcrumbCurrent');
        const f = this.currentFilters;

        let title = 'All Products';

        if (f.gender === 'men') title = "Men's Collection";
        else if (f.gender === 'women') title = "Women's Collection";
        else if (f.gender === 'kids') title = "Kids' Collection";
        if (f.is_new_arrival) title = 'New Arrivals';
        if (f.is_best_seller) title = 'Best Sellers';
        if (f.is_flash_sale) title = '⚡ Flash Sale';
        if (f.is_featured) title = 'Featured Products';
        if (f.search) title = `Results for "${f.search}"`;

        if (titleEl) titleEl.textContent = title;
        if (breadcrumbEl) breadcrumbEl.textContent = title;

        document.title = `${title} - Sree Fashions`;
    },

    async loadFilterOptions() {
        const [categoriesData, sizesData, colorsData] = await Promise.all([
            SFAPI.get('/products/categories/'),
            SFAPI.get('/products/attributes/sizes/'),
            SFAPI.get('/products/attributes/colors/'),
        ]);

        if (categoriesData.success) {
            this.renderCategoryFilter(categoriesData.categories);
        }
        if (sizesData.success) {
            this.renderSizeFilter(sizesData.sizes);
        }
        if (colorsData.success) {
            this.renderColorFilter(colorsData.colors);
        }
    },

    renderCategoryFilter(categories) {
        const container = document.getElementById('categoryFilterOptions');
        if (!container) return;

        container.innerHTML = categories.map(cat => `
            <label class="filter-option">
                <input type="radio" name="category"
                    value="${cat.slug}"
                    class="filter-radio"
                    ${this.currentFilters.category === cat.slug ? 'checked' : ''}
                >
                <span class="filter-option-label">
                    ${cat.name}
                    <span style="margin-left:auto;
                        font-size:0.72rem;
                        color:var(--sf-text-muted)">
                        (${cat.product_count})
                    </span>
                </span>
            </label>
        `).join('');

        // Add event listeners
        container.querySelectorAll('input[name="category"]').forEach(input => {
            input.addEventListener('change', () => this.applyFilters());
        });
    },

    renderSizeFilter(sizes) {
        const container = document.getElementById('sizeFilterOptions');
        if (!container) return;

        container.innerHTML = sizes.map(size => `
            <button class="size-option ${this.currentFilters.size === size.name ? 'active' : ''}"
                data-size="${size.name}"
                onclick="ShopPage.toggleSize('${size.name}', this)">
                ${size.name}
            </button>
        `).join('');
    },

    renderColorFilter(colors) {
        const container = document.getElementById('colorFilterOptions');
        if (!container) return;

        container.innerHTML = colors.map(color => `
            <div class="color-filter-option
                ${this.currentFilters.color === color.name ? 'active' : ''}"
                onclick="ShopPage.toggleColor('${color.name}', this)"
                title="${color.name}">
                <div class="color-filter-swatch"
                    style="background: ${color.hex_code}">
                </div>
                <span class="color-filter-name">${color.name}</span>
            </div>
        `).join('');
    },

    toggleSize(size, btn) {
        if (this.currentFilters.size === size) {
            delete this.currentFilters.size;
            btn.classList.remove('active');
        } else {
            document.querySelectorAll('.size-option').forEach(b =>
                b.classList.remove('active')
            );
            this.currentFilters.size = size;
            btn.classList.add('active');
        }
        this.applyFilters();
    },

    toggleColor(color, el) {
        if (this.currentFilters.color === color) {
            delete this.currentFilters.color;
            el.classList.remove('active');
        } else {
            document.querySelectorAll('.color-filter-option').forEach(e =>
                e.classList.remove('active')
            );
            this.currentFilters.color = color;
            el.classList.add('active');
        }
        this.applyFilters();
    },

    initFilterToggle() {
        // Gender filter
        document.querySelectorAll('input[name="gender"]').forEach(input => {
            input.addEventListener('change', () => {
                if (input.value) {
                    this.currentFilters.gender = input.value;
                } else {
                    delete this.currentFilters.gender;
                }
                this.applyFilters();
            });
        });

        // Special filters
        document.querySelectorAll('input[name="special"]').forEach(input => {
            input.addEventListener('change', () => {
                if (input.checked) {
                    this.currentFilters[input.value] = 'true';
                } else {
                    delete this.currentFilters[input.value];
                }
                this.applyFilters();
            });
        });

        // Filter title collapse
        document.querySelectorAll('.filter-title').forEach(title => {
            title.addEventListener('click', () => {
                const section = title.closest('.filter-section');
                section.classList.toggle('collapsed');
                const options = section.querySelector(
                    '.filter-options, .price-range-filter, ' +
                    '.size-filter-options, .color-filter-options'
                );
                if (options) {
                    options.style.display = section.classList.contains('collapsed')
                        ? 'none' : '';
                }
            });
        });
    },

    initSortChange() {
        const sortSelect = document.getElementById('sortSelect');
        sortSelect?.addEventListener('change', () => {
            this.currentSort = sortSelect.value;
            this.currentPage = 1;
            this.loadProducts();
        });
    },

    initPriceFilter() {
        let priceTimer;
        const applyPrice = () => {
            clearTimeout(priceTimer);
            priceTimer = setTimeout(() => {
                const min = document.getElementById('minPrice')?.value;
                const max = document.getElementById('maxPrice')?.value;
                if (min) this.currentFilters.min_price = min;
                else delete this.currentFilters.min_price;
                if (max) this.currentFilters.max_price = max;
                else delete this.currentFilters.max_price;
                this.applyFilters();
            }, 600);
        };

        document.getElementById('minPrice')?.addEventListener('input', applyPrice);
        document.getElementById('maxPrice')?.addEventListener('input', applyPrice);

        // Price presets
        document.querySelectorAll('.price-preset').forEach(btn => {
            btn.addEventListener('click', function() {
                document.querySelectorAll('.price-preset').forEach(b =>
                    b.classList.remove('active')
                );
                this.classList.add('active');

                const min = this.dataset.min;
                const max = this.dataset.max;

                const minInput = document.getElementById('minPrice');
                const maxInput = document.getElementById('maxPrice');
                if (minInput) minInput.value = min || '';
                if (maxInput) maxInput.value = max || '';

                if (min) ShopPage.currentFilters.min_price = min;
                else delete ShopPage.currentFilters.min_price;
                if (max) ShopPage.currentFilters.max_price = max;
                else delete ShopPage.currentFilters.max_price;

                ShopPage.applyFilters();
            });
        });

        // Clear filters button
        document.getElementById('clearAllFilters')?.addEventListener(
            'click', () => this.clearAllFilters()
        );
    },

    initSidebarToggle() {
        const filterBtn = document.getElementById('filterToggleBtn');
        const sidebar = document.getElementById('shopSidebar');
        const overlay = document.getElementById('sidebarOverlay');
        const closeBtn = document.getElementById('closeSidebarBtn');

        filterBtn?.addEventListener('click', () => {
            sidebar?.classList.add('open');
            overlay?.classList.add('active');
            document.body.style.overflow = 'hidden';
        });

        const closeSidebar = () => {
            sidebar?.classList.remove('open');
            overlay?.classList.remove('active');
            document.body.style.overflow = '';
        };

        overlay?.addEventListener('click', closeSidebar);
        closeBtn?.addEventListener('click', closeSidebar);
    },

    setView(view) {
        this.currentView = view;
        const grid = document.getElementById('shopProductsGrid');
        const gridBtn = document.getElementById('gridViewBtn');
        const listBtn = document.getElementById('listViewBtn');

        if (view === 'list') {
            grid?.classList.add('list-view');
            gridBtn?.classList.remove('active');
            listBtn?.classList.add('active');
        } else {
            grid?.classList.remove('list-view');
            gridBtn?.classList.add('active');
            listBtn?.classList.remove('active');
        }
    },

    applyFilters() {
        this.currentPage = 1;
        this.updateActiveFilterTags();
        this.loadProducts();
    },

    clearAllFilters() {
        this.currentFilters = {};
        this.currentPage = 1;

        // Reset UI
        document.querySelectorAll('input[name="gender"]').forEach(r => {
            r.checked = r.value === '';
        });
        document.querySelectorAll('input[name="special"]').forEach(c => {
            c.checked = false;
        });
        document.querySelectorAll('input[name="category"]').forEach(r => {
            r.checked = false;
        });

        const minInput = document.getElementById('minPrice');
        const maxInput = document.getElementById('maxPrice');
        if (minInput) minInput.value = '';
        if (maxInput) maxInput.value = '';

        document.querySelectorAll('.size-option').forEach(b =>
            b.classList.remove('active')
        );
        document.querySelectorAll('.color-filter-option').forEach(e =>
            e.classList.remove('active')
        );
        document.querySelectorAll('.price-preset').forEach(b =>
            b.classList.remove('active')
        );

        this.updateActiveFilterTags();
        this.loadProducts();
    },

    updateActiveFilterTags() {
        const row = document.getElementById('activeFiltersRow');
        const list = document.getElementById('activeFiltersList');
        const countEl = document.getElementById('activeFilterCount');
        const filterBtn = document.getElementById('filterToggleBtn');

        const filters = this.currentFilters;
        const tags = [];

        const filterLabels = {
            gender: (v) => `Gender: ${v}`,
            category: (v) => `Category: ${v}`,
            min_price: (v) => `Min: ₹${v}`,
            max_price: (v) => `Max: ₹${v}`,
            size: (v) => `Size: ${v}`,
            color: (v) => `Color: ${v}`,
            is_new_arrival: () => 'New Arrivals',
            is_best_seller: () => 'Best Sellers',
            is_flash_sale: () => 'Flash Sale',
            in_stock: () => 'In Stock',
            search: (v) => `Search: "${v}"`,
        };

        Object.entries(filters).forEach(([key, value]) => {
            if (filterLabels[key]) {
                tags.push({ key, label: filterLabels[key](value) });
            }
        });

        if (tags.length > 0) {
            row?.classList.remove('d-none');
            if (list) {
                list.innerHTML = tags.map(tag => `
                    <span class="active-filter-tag">
                        ${tag.label}
                        <button onclick="ShopPage.removeFilter('${tag.key}')">
                            <i class="bi bi-x"></i>
                        </button>
                    </span>
                `).join('');
            }
            if (countEl) {
                countEl.textContent = tags.length;
                countEl.classList.remove('d-none');
            }
        } else {
            row?.classList.add('d-none');
            if (countEl) countEl.classList.add('d-none');
        }
    },

    removeFilter(key) {
        delete this.currentFilters[key];
        this.applyFilters();
        this.syncUIWithFilters();
    },

    buildQueryString() {
        const params = new URLSearchParams();
        const f = this.currentFilters;

        if (f.gender) params.set('gender', f.gender);
        if (f.category) params.set('category', f.category);
        if (f.min_price) params.set('min_price', f.min_price);
        if (f.max_price) params.set('max_price', f.max_price);
        if (f.size) params.set('size', f.size);
        if (f.color) params.set('color', f.color);
        if (f.is_new_arrival) params.set('is_new_arrival', 'true');
        if (f.is_best_seller) params.set('is_best_seller', 'true');
        if (f.is_flash_sale) params.set('is_flash_sale', 'true');
        if (f.in_stock) params.set('in_stock', 'true');
        if (f.search) params.set('search', f.search);
        if (this.currentSort) params.set('ordering', this.currentSort);
        if (this.currentPage > 1) params.set('page', this.currentPage);

        return params.toString();
    },

    async loadProducts() {
        const grid = document.getElementById('shopProductsGrid');
        const noProducts = document.getElementById('noProductsFound');
        const resultCount = document.getElementById('resultCount');

        if (!grid) return;

        // Show skeletons
        grid.innerHTML = Array(8).fill(`
            <div class="product-grid-item">
                <div class="product-skeleton">
                    <div class="skeleton skeleton-image"></div>
                    <div class="skeleton skeleton-text mt-2"></div>
                    <div class="skeleton skeleton-text-sm mt-1"></div>
                    <div class="skeleton skeleton-price mt-2"></div>
                </div>
            </div>
        `).join('');

        noProducts?.classList.add('d-none');

        const queryString = this.buildQueryString();
        const data = await SFAPI.get(`/products/?${queryString}`);

        if (!data.success) {
            grid.innerHTML = '';
            noProducts?.classList.remove('d-none');
            return;
        }

        const products = data.products || [];
        const count = data.count || 0;

        if (resultCount) {
            resultCount.textContent = `${count} product${count !== 1 ? 's' : ''} found`;
        }

        if (!products.length) {
            grid.innerHTML = '';
            noProducts?.classList.remove('d-none');
            return;
        }

        noProducts?.classList.add('d-none');
        grid.innerHTML = products.map(p => `
            <div class="product-grid-item">
                ${SFApp.renderProductCard(p)}
            </div>
        `).join('');

        // Pagination
        if (data.count) {
            this.totalPages = Math.ceil(data.count / 12);
            this.renderPagination();
        }

        // Update URL
        const newURL = `${window.location.pathname}?${queryString}`;
        window.history.replaceState({}, '', newURL);
    },

    renderPagination() {
        const container = document.getElementById('shopPagination');
        if (!container || this.totalPages <= 1) {
            if (container) container.innerHTML = '';
            return;
        }

        let html = '';

        // Previous
        html += `
            <button class="page-btn"
                onclick="ShopPage.goToPage(${this.currentPage - 1})"
                ${this.currentPage === 1 ? 'disabled' : ''}>
                <i class="bi bi-chevron-left"></i>
            </button>
        `;

        // Pages
        for (let i = 1; i <= this.totalPages; i++) {
            if (
                i === 1 ||
                i === this.totalPages ||
                (i >= this.currentPage - 1 && i <= this.currentPage + 1)
            ) {
                html += `
                    <button class="page-btn ${i === this.currentPage ? 'active' : ''}"
                        onclick="ShopPage.goToPage(${i})">
                        ${i}
                    </button>
                `;
            } else if (i === this.currentPage - 2 || i === this.currentPage + 2) {
                html += `<span style="padding:0 4px;color:var(--sf-text-muted)">...</span>`;
            }
        }

        // Next
        html += `
            <button class="page-btn"
                onclick="ShopPage.goToPage(${this.currentPage + 1})"
                ${this.currentPage === this.totalPages ? 'disabled' : ''}>
                <i class="bi bi-chevron-right"></i>
            </button>
        `;

        container.innerHTML = html;
    },

    goToPage(page) {
        if (page < 1 || page > this.totalPages) return;
        this.currentPage = page;
        this.loadProducts();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    },
};

document.addEventListener('DOMContentLoaded', () => {
    ShopPage.init();
});