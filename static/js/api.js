/**
 * Sree Fashions - API Helper (Fixed)
 */

const SFAPI = {

    // Get CSRF Token
    getCookie(name) {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) {
            return parts.pop().split(';').shift();
        }
        return '';
    },

    // Base request
    async request(endpoint, options = {}) {
        const url = `${SF_CONFIG.API_BASE}${endpoint}`;
        const token = SFToken.get();

        const defaultHeaders = {
            'X-CSRFToken': this.getCookie('csrftoken'),
        };

        if (token) {
            defaultHeaders['Authorization'] = `Bearer ${token}`;
        }

        // Only add Content-Type for non-FormData
        if (!(options.body instanceof FormData)) {
            defaultHeaders['Content-Type'] = 'application/json';
        }

        const config = {
            ...options,
            headers: {
                ...defaultHeaders,
                ...(options.headers || {}),
            },
        };

        try {
            let response = await fetch(url, config);

            // Handle token expiry
            if (response.status === 401) {
                const refreshed = await this.refreshToken();
                if (refreshed) {
                    config.headers['Authorization'] = `Bearer ${SFToken.get()}`;
                    response = await fetch(url, config);
                } else {
                    SFToken.clear();
                    SFUser.clear();
                    if (typeof SFAuth !== 'undefined') {
                        SFAuth.updateNavbar(null);
                    }
                    return {
                        success: false,
                        message: 'Session expired. Please login again.'
                    };
                }
            }

            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                return await response.json();
            }

            return { success: response.ok };

        } catch (error) {
            console.error('API Error:', error);
            return {
                success: false,
                message: 'Network error. Please check your connection.'
            };
        }
    },

    // Refresh access token
    async refreshToken() {
        const refresh = SFToken.getRefresh();
        if (!refresh) return false;

        try {
            const response = await fetch(
                `${SF_CONFIG.API_BASE}/auth/token/refresh/`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ refresh }),
                }
            );

            const data = await response.json();

            if (data.access) {
                SFToken.set(data.access, data.refresh || refresh);
                return true;
            }
            return false;
        } catch {
            return false;
        }
    },

    // HTTP Methods
    get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    },

    post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    postForm(endpoint, formData) {
        return this.request(endpoint, {
            method: 'POST',
            body: formData,
        });
    },

    put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    patch(endpoint, data) {
        return this.request(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    },

    delete(endpoint, data = null) {
        return this.request(endpoint, {
            method: 'DELETE',
            body: data ? JSON.stringify(data) : null,
        });
    },
};