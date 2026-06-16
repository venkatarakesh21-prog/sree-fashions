/**
 * Sree Fashions - Global Configuration
 */

const SF_CONFIG = {
    API_BASE: '/api/v1',
    STORE_NAME: 'Sree Fashions',
    CURRENCY: '₹',
    CURRENCY_CODE: 'INR',
    UPI_ID: '7842747299-2@ybl',
    PAYEE_NAME: 'Sree Fashions',
    FREE_SHIPPING_ABOVE: 999,
    SHIPPING_CHARGE: 99,
    SITE_URL: window.location.origin,
};

// ==================== TOKEN MANAGEMENT ====================
const SFToken = {
    get: () => localStorage.getItem('sf_access_token'),
    getRefresh: () => localStorage.getItem('sf_refresh_token'),

    set: (access, refresh) => {
        if (access) localStorage.setItem('sf_access_token', access);
        if (refresh) localStorage.setItem('sf_refresh_token', refresh);
    },

    clear: () => {
        localStorage.removeItem('sf_access_token');
        localStorage.removeItem('sf_refresh_token');
        localStorage.removeItem('sf_user');
    },

    isLoggedIn: () => {
        const token = localStorage.getItem('sf_access_token');
        return !!token;
    },
};

// ==================== USER MANAGEMENT ====================
const SFUser = {
    get: () => {
        try {
            const data = localStorage.getItem('sf_user');
            return data ? JSON.parse(data) : null;
        } catch {
            return null;
        }
    },

    set: (user) => {
        localStorage.setItem('sf_user', JSON.stringify(user));
    },

    clear: () => {
        localStorage.removeItem('sf_user');
    },
};

// ==================== COMPARE MANAGEMENT ====================
const SFCompare = {
    getList: () => {
        try {
            return JSON.parse(localStorage.getItem('sf_compare')) || [];
        } catch {
            return [];
        }
    },

    add: (slug, name) => {
        const list = SFCompare.getList();
        if (list.includes(slug)) {
            SFApp.showToast('Already in comparison list', 'info');
            return false;
        }
        if (list.length >= 4) {
            SFApp.showToast('Maximum 4 products can be compared', 'warning');
            return false;
        }
        list.push(slug);
        localStorage.setItem('sf_compare', JSON.stringify(list));
        SFCompare.updateFloatBtn();
        SFApp.showToast(`${name} added to compare! `, 'success');
        return true;
    },

    remove: (slug) => {
        const list = SFCompare.getList().filter(s => s !== slug);
        localStorage.setItem('sf_compare', JSON.stringify(list));
        SFCompare.updateFloatBtn();
    },

    clear: () => {
        localStorage.removeItem('sf_compare');
        SFCompare.updateFloatBtn();
    },

    updateFloatBtn: () => {
        const list = SFCompare.getList();
        const btn = document.getElementById('compareFloatBtn');
        const badge = document.getElementById('compareFloatBadge');

        if (btn) {
            btn.classList.toggle('d-none', list.length === 0);
        }
        if (badge) {
            badge.textContent = list.length;
        }
    },
};