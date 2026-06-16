/**
 * Sree Fashions - Profile Page JavaScript
 */

const ProfilePage = {
    user: null,
    isEditing: false,

    async init() {
        if (!SFToken.isLoggedIn()) {
            window.location.href = '/';
            return;
        }
        await this.loadProfile();
    },

    async loadProfile() {
        const data = await SFAPI.get('/auth/profile/');
        if (!data.success) return;

        this.user = data.user;
        this.renderProfile(data.user);
    },

    renderProfile(user) {
        document.getElementById('profileName').textContent = user.full_name || user.first_name;
        document.getElementById('profileEmail').textContent = user.email;

        const avatar = document.getElementById('profileAvatar');
        if (avatar) {
            if (user.avatar_url && !user.avatar_url.includes('default-avatar')) {
                avatar.innerHTML = `<img src="${user.avatar_url}" alt="Avatar">`;
            } else {
                avatar.innerHTML = `<span style="font-size:2rem;font-weight:700">${(user.first_name || 'U')[0].toUpperCase()}</span>`;
            }
        }

        const set = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.value = val || '';
        };

        set('profFirstName', user.first_name);
        set('profLastName', user.last_name);
        set('profEmail', user.email);
        set('profPhone', user.phone);
        set('profGender', user.gender);
        set('profDOB', user.date_of_birth);
    },

    showSection(section, navItem) {
        document.querySelectorAll('.profile-section').forEach(s => s.classList.add('d-none'));
        document.querySelectorAll('.profile-nav-item').forEach(n => n.classList.remove('active'));

        document.getElementById(`section-${section}`)?.classList.remove('d-none');
        navItem?.classList.add('active');

        if (section === 'addresses') this.loadAddresses();
    },

    toggleEdit() {
        this.isEditing = !this.isEditing;
        const fields = ['profFirstName', 'profLastName', 'profPhone', 'profGender', 'profDOB'];
        const saveBtns = document.getElementById('profileSaveBtns');
        const editBtn = document.getElementById('editProfileBtn');

        fields.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.disabled = !this.isEditing;
        });

        if (saveBtns) saveBtns.classList.toggle('d-none', !this.isEditing);
        if (editBtn) editBtn.innerHTML = this.isEditing
            ? '<i class="bi bi-x me-1"></i> Cancel'
            : '<i class="bi bi-pencil me-1"></i> Edit';

        if (!this.isEditing) this.renderProfile(this.user);
    },

    async saveProfile(event) {
        event.preventDefault();

        const payload = {
            first_name: document.getElementById('profFirstName')?.value?.trim(),
            last_name: document.getElementById('profLastName')?.value?.trim(),
            phone: document.getElementById('profPhone')?.value?.trim(),
            gender: document.getElementById('profGender')?.value,
            date_of_birth: document.getElementById('profDOB')?.value || null,
        };

        const data = await SFAPI.put('/auth/profile/', payload);

        if (data.success) {
            SFApp.showToast('Profile updated!', 'success');
            this.user = data.user;
            SFUser.set(data.user);
            SFAuth.updateNavbar(data.user);
            this.isEditing = true;
            this.toggleEdit();
        } else {
            const err = data.errors ? Object.values(data.errors)[0][0] : data.message;
            SFApp.showToast(err || 'Update failed', 'error');
        }
    },

    async loadAddresses() {
        const data = await SFAPI.get('/auth/addresses/');
        const container = document.getElementById('profileAddressesList');
        if (!container) return;

        if (!data.success || !data.addresses?.length) {
            container.innerHTML = '<p class="text-muted" style="font-size:0.875rem">No saved addresses yet.</p>';
            return;
        }

        container.innerHTML = data.addresses.map(addr => `
            <div class="address-card" style="cursor:default;margin-bottom:12px">
                <div style="flex:1">
                    <div class="address-name">
                        ${addr.full_name}
                        <span class="address-type-badge">${addr.address_type}</span>
                        ${addr.is_default ? '<span class="address-default-badge">Default</span>' : ''}
                    </div>
                    <div class="address-text">
                        ${addr.address_line1}${addr.address_line2 ? ', ' + addr.address_line2 : ''}
                        ${addr.landmark ? ', Near ' + addr.landmark : ''}<br>
                        ${addr.city}, ${addr.state} - ${addr.pincode}
                    </div>
                    <div class="address-phone"><i class="bi bi-telephone me-1"></i>${addr.phone}</div>
                </div>
                <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0">
                    ${!addr.is_default ? `
                        <button class="order-action-btn order-action-btn-outline" style="font-size:0.7rem"
                            onclick="ProfilePage.setDefault('${addr.id}')">
                            Set Default
                        </button>
                    ` : ''}
                    <button class="order-action-btn order-action-btn-danger" style="font-size:0.7rem"
                        onclick="ProfilePage.deleteAddress('${addr.id}')">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    },

    async setDefault(addressId) {
        const data = await SFAPI.post(`/auth/addresses/${addressId}/set-default/`);
        if (data.success) {
            SFApp.showToast('Default address updated', 'success');
            this.loadAddresses();
        }
    },

    async deleteAddress(addressId) {
        if (!confirm('Delete this address?')) return;
        const data = await SFAPI.delete(`/auth/addresses/${addressId}/`);
        if (data.success) {
            SFApp.showToast('Address deleted', 'info');
            this.loadAddresses();
        }
    },

    async changePassword(event) {
        event.preventDefault();

        const old_password = document.getElementById('currentPassword')?.value;
        const new_password = document.getElementById('newPassword')?.value;
        const confirm_password = document.getElementById('confirmNewPassword')?.value;

        if (new_password !== confirm_password) {
            SFApp.showToast('New passwords do not match', 'error');
            return;
        }

        const data = await SFAPI.post('/auth/change-password/', {
            old_password, new_password, confirm_password
        });

        if (data.success) {
            SFApp.showToast('Password changed! Please login again.', 'success');
            setTimeout(() => SFAuth.logout(), 2000);
        } else {
            const err = data.errors ? Object.values(data.errors)[0][0] : data.message;
            SFApp.showToast(err || 'Failed to change password', 'error');
        }
    },

    showAddAddressForm() {
        SFApp.showToast('Redirecting to checkout to add address...', 'info');
        window.location.href = '/checkout/';
    },
};

document.addEventListener('DOMContentLoaded', () => ProfilePage.init());