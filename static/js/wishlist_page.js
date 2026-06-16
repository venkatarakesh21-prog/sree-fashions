/**
 * Sree Fashions - Wishlist Page JavaScript
 */

const WishlistPage = {

    async init() {
        if (!SFToken.isLoggedIn()) {
            window.location.href = '/';
            SFAuth.openAuthModal('login');
            return;
        }
        await this.loadWishlist();
    },

    async loadWishlist() {
        const data = await SFAPI.get('/wishlist/');
        const loading = document.getElementById('wishlistLoading');
        const empty = document.getElementById('wishlistEmpty');
        const content = document.getElementById('wishlistContent');

        if (loading) loading.style.display = 'none';

        if (!data.success || !data.wishlist?.items?.length) {
            empty?.classList.remove('d-none');
            return;
        }

        content?.classList.remove('d-none');

        const count = data.wishlist.total_items || data.wishlist.items.length;
        const countEl = document.getElementById('wishlistCount');
        if (countEl) countEl.textContent = `${count} Item${count !== 1 ? 's' : ''}`;

        const grid = document.getElementById('wishlistGrid');
        if (grid) {
            grid.innerHTML = data.wishlist.items.map(item => {
                const p = item.product_detail;
                if (!p) return '';
                return SFApp.renderProductCard(p);
            }).join('');
        }
    },
};

document.addEventListener('DOMContentLoaded', () => WishlistPage.init());