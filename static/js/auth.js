/**
 * Sree Fashions - Authentication JavaScript
 */

const SFAuth = {

    async initNavbarState() {
        if (SFToken.isLoggedIn()) {
            const user = SFUser.get();
            if (user) {
                this.updateNavbar(user);
            } else {
                const data = await SFAPI.get("/auth/profile/");
                if (data.success) {
                    SFUser.set(data.user);
                    this.updateNavbar(data.user);
                }
            }
        }
    },

    updateNavbar(user = null) {
        const loggedOut = document.getElementById("navLoggedOut");
        const loggedIn = document.getElementById("navLoggedIn");

        if (!loggedOut || !loggedIn) return;

        if (user && SFToken.isLoggedIn()) {
            loggedOut.classList.add("d-none");
            loggedIn.classList.remove("d-none");

            const username = document.getElementById("navUsername");
            const avatar = document.getElementById("navAvatar");
            const dropName = document.getElementById("dropdownUserName");
            const dropEmail = document.getElementById("dropdownUserEmail");
            const adminLink = document.getElementById("adminPanelLink");
            const adminDivider = document.getElementById("adminPanelDivider");

            if (username) {
                username.textContent = user.first_name || "Account";
            }
            if (dropName) {
                dropName.textContent = user.full_name || user.first_name;
            }
            if (dropEmail) {
                dropEmail.textContent = user.email;
            }

            // SHOW ADMIN PANEL ONLY FOR STAFF/SUPERUSER
            if (user.is_staff || user.is_superuser) {
                if (adminLink) adminLink.classList.remove("d-none");
                if (adminDivider) adminDivider.classList.remove("d-none");
            } else {
                if (adminLink) adminLink.classList.add("d-none");
                if (adminDivider) adminDivider.classList.add("d-none");
            }

            if (avatar) {
                if (user.avatar_url &&
                    !user.avatar_url.includes("default-avatar")) {
                    avatar.innerHTML = `<img src="${user.avatar_url}"
                        alt="Avatar">`;
                } else {
                    avatar.innerHTML = `<span style="font-weight:700;
                        font-size:0.85rem">
                        ${(user.first_name || "U")[0].toUpperCase()}
                    </span>`;
                }
            }
        } else {
            loggedOut.classList.remove("d-none");
            loggedIn.classList.add("d-none");

            // Hide admin link when logged out
            const adminLink = document.getElementById("adminPanelLink");
            const adminDivider = document.getElementById("adminPanelDivider");
            if (adminLink) adminLink.classList.add("d-none");
            if (adminDivider) adminDivider.classList.add("d-none");
        }
    },

    openAuthModal(tab = "login") {
        const modal = document.getElementById("sfAuthModal");
        if (modal) {
            modal.classList.add("open");
            this.switchTab(tab);
            document.body.style.overflow = "hidden";
        }
    },

    closeAuthModal() {
        const modal = document.getElementById("sfAuthModal");
        if (modal) {
            modal.classList.remove("open");
            document.body.style.overflow = "";
        }
    },

    switchTab(tab) {
        const sections = ["login", "register", "forgot", "reset_password"];

        sections.forEach(s => {
            const section = document.getElementById(s + "Section");
            const tabBtn = document.getElementById(s + "Tab");
            if (section) section.classList.add("d-none");
            if (tabBtn) tabBtn.classList.remove("active");
        });

        // Map reset_password to resetPassword for ID
        const sectionId = tab === 'reset_password'
            ? 'resetPasswordSection'
            : tab + 'Section';

        const activeSection = document.getElementById(sectionId);
        const activeTab = document.getElementById(tab + "Tab");

        if (activeSection) activeSection.classList.remove("d-none");
        if (activeTab) activeTab.classList.add("active");

        // Clear errors when switching
        const errors = document.querySelectorAll('.auth-error');
        errors.forEach(e => e.classList.add('d-none'));
    },

    togglePassword(inputId, btn) {
        const input = document.getElementById(inputId);
        if (!input) return;
        const isPassword = input.type === "password";
        input.type = isPassword ? "text" : "password";
        btn.innerHTML = isPassword
            ? '<i class="bi bi-eye-slash"></i>'
            : '<i class="bi bi-eye"></i>';
    },

    async login(event) {
        event.preventDefault();
        const email = document.getElementById("loginEmail")?.value;
        const password = document.getElementById("loginPassword")?.value;
        const errorEl = document.getElementById("loginError");
        const spinner = document.getElementById("loginSpinner");
        const submitBtn = document.getElementById("loginSubmitBtn");

        if (errorEl) errorEl.classList.add("d-none");
        if (spinner) spinner.classList.remove("d-none");
        if (submitBtn) submitBtn.disabled = true;

        const data = await SFAPI.post("/auth/login/", { email, password });

        if (spinner) spinner.classList.add("d-none");
        if (submitBtn) submitBtn.disabled = false;

        if (data.success) {
            SFToken.set(data.tokens.access, data.tokens.refresh);
            SFUser.set(data.user);
            this.updateNavbar(data.user);
            this.closeAuthModal();
            SFApp.showToast(`Welcome back, ${data.user.first_name}! 👋`, "success");
            await SFCart.initBadge();
        } else {
            if (errorEl) {
                errorEl.textContent = data.message || "Invalid credentials.";
                errorEl.classList.remove("d-none");
            }
        }
    },

    async register(event) {
        event.preventDefault();
        const first_name = document.getElementById("regFirstName")?.value;
        const last_name = document.getElementById("regLastName")?.value;
        const email = document.getElementById("regEmail")?.value;
        const phone = document.getElementById("regPhone")?.value;
        const password = document.getElementById("regPassword")?.value;
        const password2 = document.getElementById("regPassword2")?.value;
        const errorEl = document.getElementById("registerError");
        const spinner = document.getElementById("registerSpinner");
        const submitBtn = document.getElementById("registerSubmitBtn");

        if (errorEl) errorEl.classList.add("d-none");

        if (password !== password2) {
            if (errorEl) {
                errorEl.textContent = "Passwords do not match.";
                errorEl.classList.remove("d-none");
            }
            return;
        }

        if (spinner) spinner.classList.remove("d-none");
        if (submitBtn) submitBtn.disabled = true;

        const data = await SFAPI.post("/auth/register/", {
            first_name, last_name, email, phone, password, password2
        });

        if (spinner) spinner.classList.add("d-none");
        if (submitBtn) submitBtn.disabled = false;

        if (data.success) {
            SFToken.set(data.tokens.access, data.tokens.refresh);
            SFUser.set(data.user);
            this.updateNavbar(data.user);
            this.closeAuthModal();
            SFApp.showToast(
                `Welcome to Sree Fashions, ${data.user.first_name}! 🎉`,
                "success"
            );
        } else {
            if (errorEl) {
                const errors = data.errors;
                let msg = data.message || "Registration failed.";
                if (errors) {
                    const firstKey = Object.keys(errors)[0];
                    msg = Array.isArray(errors[firstKey])
                        ? errors[firstKey][0]
                        : errors[firstKey];
                }
                errorEl.textContent = msg;
                errorEl.classList.remove("d-none");
            }
        }
    },

    async forgotPassword(event) {
        event.preventDefault();
        const email = document.getElementById("forgotEmail")?.value?.trim();
        const errorEl = document.getElementById("forgotError");
        const successEl = document.getElementById("forgotSuccess");
        const submitBtn = document.getElementById("forgotSubmitBtn");
        const spinner = document.getElementById("forgotSpinner");

        if (!email) return;

        if (errorEl) errorEl.classList.add("d-none");
        if (successEl) successEl.classList.add("d-none");

        if (spinner) spinner.classList.remove("d-none");
        if (submitBtn) submitBtn.disabled = true;

        const data = await SFAPI.post("/auth/forgot-password/", { email });

        if (spinner) spinner.classList.add("d-none");
        if (submitBtn) submitBtn.disabled = false;

        if (data.success) {
            // Store email for reset step
            sessionStorage.setItem('sf_reset_email', email);

            // Show success briefly
            if (successEl) {
                successEl.innerHTML = `
                    <i class="bi bi-check-circle-fill me-2"></i>
                    OTP sent to your email!
                `;
                successEl.classList.remove("d-none");
            }

            // Show toast
            if (typeof SFApp !== 'undefined') {
                SFApp.showToast('📧 OTP sent to your email!', 'success');
            }

            // Switch to reset password section after delay
            setTimeout(() => {
                this.switchTab('reset_password');

                // Display email in reset section
                const emailDisplay = document.getElementById('resetEmailDisplay');
                if (emailDisplay) emailDisplay.textContent = email;

                // Focus first OTP box
                const firstOtpBox = document.querySelector('.otp-input-box');
                firstOtpBox?.focus();

                // Initialize OTP input behavior
                this.initOTPInputs();

                // Start resend timer
                this.startResendTimer();
            }, 1000);
        } else {
            if (errorEl) {
                errorEl.textContent = data.message || "Failed to send OTP.";
                errorEl.classList.remove("d-none");
            }
        }
    },

async resetPassword(event) {
    event.preventDefault();

    const email = sessionStorage.getItem('sf_reset_email');
    if (!email) {
        SFApp.showToast('Session expired. Please try again.', 'error');
        this.switchTab('forgot');
        return;
    }

    // Get OTP from input boxes
    const otpBoxes = document.querySelectorAll('.otp-input-box');
    let otp_code = '';
    otpBoxes.forEach(box => {
        otp_code += box.value;
    });

    if (otp_code.length !== 6) {
        const errorEl = document.getElementById("resetError");
        if (errorEl) {
            errorEl.textContent = "Please enter all 6 digits of OTP.";
            errorEl.classList.remove("d-none");
        }
        return;
    }

    const new_password = document.getElementById("resetNewPassword")?.value;
    const confirm_password = document.getElementById("resetConfirmPassword")?.value;
    const errorEl = document.getElementById("resetError");
    const successEl = document.getElementById("resetSuccess");
    const submitBtn = document.getElementById("resetSubmitBtn");
    const spinner = document.getElementById("resetSpinner");

    if (errorEl) errorEl.classList.add("d-none");
    if (successEl) successEl.classList.add("d-none");

    // Validation
    if (new_password.length < 8) {
        if (errorEl) {
            errorEl.textContent = "Password must be at least 8 characters.";
            errorEl.classList.remove("d-none");
        }
        return;
    }

    if (new_password !== confirm_password) {
        if (errorEl) {
            errorEl.textContent = "Passwords do not match.";
            errorEl.classList.remove("d-none");
        }
        return;
    }

    if (spinner) spinner.classList.remove("d-none");
    if (submitBtn) submitBtn.disabled = true;

    const data = await SFAPI.post("/auth/reset-password/", {
        email,
        otp_code,
        new_password,
        confirm_password,
    });

    if (spinner) spinner.classList.add("d-none");
    if (submitBtn) submitBtn.disabled = false;

    if (data.success) {
        if (successEl) {
            successEl.innerHTML = `
                <i class="bi bi-check-circle-fill me-2"></i>
                Password reset successfully!
            `;
            successEl.classList.remove("d-none");
        }

        if (typeof SFApp !== 'undefined') {
            SFApp.showToast('✅ Password reset! Please login.', 'success');
        }

        // Clear stored email
        sessionStorage.removeItem('sf_reset_email');

        // Clear timer
        if (this._resendTimer) {
            clearInterval(this._resendTimer);
        }

        // Switch to login after 2 seconds
        setTimeout(() => {
            this.switchTab('login');
            // Pre-fill email
            const loginEmail = document.getElementById("loginEmail");
            if (loginEmail) loginEmail.value = email;
        }, 2000);
    } else {
        if (errorEl) {
            const errors = data.errors;
            let msg = data.message || "Failed to reset password.";
            if (errors) {
                const firstKey = Object.keys(errors)[0];
                msg = Array.isArray(errors[firstKey])
                    ? errors[firstKey][0]
                    : errors[firstKey];
            }
            errorEl.textContent = msg;
            errorEl.classList.remove("d-none");

            // Clear OTP boxes on error
            if (msg.toLowerCase().includes('otp') ||
                msg.toLowerCase().includes('invalid')) {
                otpBoxes.forEach(box => box.value = '');
                otpBoxes[0]?.focus();
            }
        }
    }
},

async resendForgotOTP() {
    const email = sessionStorage.getItem('sf_reset_email');
    if (!email) {
        this.switchTab('forgot');
        return;
    }

    const btn = document.getElementById('resendOTPBtn');
    if (btn) {
        btn.disabled = true;
        btn.textContent = 'Sending...';
    }

    const data = await SFAPI.post("/auth/forgot-password/", { email });

    if (data.success) {
        if (typeof SFApp !== 'undefined') {
            SFApp.showToast('📧 New OTP sent!', 'success');
        }
        this.startResendTimer();

        // Clear OTP inputs
        document.querySelectorAll('.otp-input-box').forEach(box => {
            box.value = '';
        });
        document.querySelector('.otp-input-box')?.focus();
    } else {
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'Resend OTP';
        }
        if (typeof SFApp !== 'undefined') {
            SFApp.showToast('Failed to resend OTP', 'error');
        }
    }
},

startResendTimer() {
    const btn = document.getElementById('resendOTPBtn');
    if (!btn) return;

    let seconds = 60;

    if (this._resendTimer) {
        clearInterval(this._resendTimer);
    }

    btn.disabled = true;
    btn.textContent = `Resend OTP (${seconds}s)`;

    this._resendTimer = setInterval(() => {
        seconds--;
        if (seconds <= 0) {
            clearInterval(this._resendTimer);
            btn.disabled = false;
            btn.textContent = 'Resend OTP';
        } else {
            btn.textContent = `Resend OTP (${seconds}s)`;
        }
    }, 1000);
},

initOTPInputs() {
    const otpBoxes = document.querySelectorAll('.otp-input-box');

    otpBoxes.forEach((box, index) => {
        // Allow only numbers
        box.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            e.target.value = value;

            if (value) {
                e.target.classList.add('filled');
                // Move to next box
                if (index < otpBoxes.length - 1) {
                    otpBoxes[index + 1].focus();
                }
            } else {
                e.target.classList.remove('filled');
            }

            // Auto-submit when all 6 digits entered
            const allFilled = Array.from(otpBoxes).every(b => b.value);
            if (allFilled) {
                const newPasswordField = document.getElementById('resetNewPassword');
                if (newPasswordField && !newPasswordField.value) {
                    newPasswordField.focus();
                }
            }
        });

        // Handle backspace
        box.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !e.target.value && index > 0) {
                otpBoxes[index - 1].focus();
                otpBoxes[index - 1].value = '';
                otpBoxes[index - 1].classList.remove('filled');
            }

            // Handle arrow keys
            if (e.key === 'ArrowLeft' && index > 0) {
                otpBoxes[index - 1].focus();
            }
            if (e.key === 'ArrowRight' && index < otpBoxes.length - 1) {
                otpBoxes[index + 1].focus();
            }
        });

        // Handle paste
        box.addEventListener('paste', (e) => {
            e.preventDefault();
            const pasted = (e.clipboardData || window.clipboardData)
                .getData('text')
                .replace(/\D/g, '')
                .slice(0, 6);

            for (let i = 0; i < pasted.length && i < otpBoxes.length; i++) {
                otpBoxes[i].value = pasted[i];
                otpBoxes[i].classList.add('filled');
            }

            // Focus last filled box or next empty box
            const nextEmptyIndex = Math.min(pasted.length, otpBoxes.length - 1);
            otpBoxes[nextEmptyIndex].focus();
        });
    });

    // Password strength indicator
    const newPasswordInput = document.getElementById('resetNewPassword');
    if (newPasswordInput) {
        newPasswordInput.addEventListener('input', (e) => {
            this.checkPasswordStrength(e.target.value);
        });
    }
},

checkPasswordStrength(password) {
    const strengthEl = document.getElementById('passwordStrength');
    if (!strengthEl) return;

    // Clear existing
    strengthEl.innerHTML = `
        <div class="password-strength-bar"></div>
        <div class="password-strength-bar"></div>
        <div class="password-strength-bar"></div>
    `;
    strengthEl.classList.remove('weak', 'medium', 'strong');

    if (!password) return;

    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;

    let strengthLabel = '';
    if (strength <= 2) {
        strengthEl.classList.add('weak');
        strengthLabel = 'Weak password';
    } else if (strength <= 3) {
        strengthEl.classList.add('medium');
        strengthLabel = 'Medium password';
    } else {
        strengthEl.classList.add('strong');
        strengthLabel = 'Strong password';
    }

    strengthEl.innerHTML += `
        <div class="password-strength-text" style="width:100%;text-align:right;font-size:0.7rem">
            ${strengthLabel}
        </div>
    `;
},

    async logout() {
        const refresh = SFToken.getRefresh();
        await SFAPI.post("/auth/logout/", { refresh_token: refresh });
        SFToken.clear();
        SFUser.clear();
        this.updateNavbar(null);
        SFApp.showToast("Logged out successfully!", "info");
        setTimeout(() => window.location.href = "/", 1000);
    },

    initModalEvents() {
        const modal = document.getElementById("sfAuthModal");
        const overlay = document.getElementById("authModalOverlay");
        const closeBtn = document.getElementById("authModalClose");

        overlay?.addEventListener("click", () => this.closeAuthModal());
        closeBtn?.addEventListener("click", () => this.closeAuthModal());

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") this.closeAuthModal();
        });
    },
};
