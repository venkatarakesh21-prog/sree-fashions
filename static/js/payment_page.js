/**
 * Sree Fashions - Payment Page JavaScript
 */

const PaymentPage = {
    orderNumber: null,
    paymentData: null,

    async init() {
        if (!SFToken.isLoggedIn()) {
            window.location.href = '/';
            return;
        }

        const pathParts = window.location.pathname.split('/');
        this.orderNumber = pathParts[pathParts.length - 2]
            || pathParts[pathParts.length - 1];

        if (!this.orderNumber) {
            window.location.href = '/orders/';
            return;
        }

        await this.loadPaymentDetails();
    },

    async loadPaymentDetails() {
        const data = await SFAPI.get(
            `/payments/${this.orderNumber}/`
        );

        if (!data.success) {
            SFApp.showToast('Payment details not found', 'error');
            window.location.href = '/orders/';
            return;
        }

        this.paymentData = data;
        this.renderPaymentDetails(data);
        this.generateQRCode(data);
    },

    renderPaymentDetails(data) {
        const orderNum = data.payment?.order_number || this.orderNumber;
        const amount = data.amount || '0';

        // Update UI
        const setText = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.textContent = text;
        };

        setText('payOrderNumber', `#${orderNum}`);
        setText('payOrderNum2', `#${orderNum}`);
        setText('payAmount', `₹${parseFloat(amount).toFixed(0)}`);
        setText('payTotalAmount', `₹${parseFloat(amount).toFixed(0)}`);
        setText('upiStepAmount', `₹${parseFloat(amount).toFixed(0)}`);
        setText('displayUpiId', data.store_upi_id || '7842747299-2@ybl');

        // Order date
        const dateEl = document.getElementById('payOrderDate');
        if (dateEl) {
            dateEl.textContent = new Date().toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            });
        }

        // UPI Deep Link
        const deepLink = document.getElementById('upiDeepLink');
        if (deepLink && data.payment?.upi_payment_link) {
            deepLink.href = data.payment.upi_payment_link;
        }

        // Check if already submitted
        if (data.payment?.status === 'submitted') {
            this.showAlreadySubmitted();
        } else if (data.payment?.status === 'verified') {
            this.showVerified();
        }
    },

    generateQRCode(data) {
        const canvas = document.getElementById('upiQRCode');
        const loading = document.getElementById('qrLoading');
        const container = canvas?.parentElement;

        if (!container) return;

            // Check if custom QR image is uploaded
            if (data.custom_qr_image) {
                if (loading) loading.style.display = 'none';
                container.innerHTML = `
                    <img src="${data.custom_qr_image}"
                        alt="UPI QR Code"
                        style="width:240px;height:240px;
                            border:2px solid var(--sf-border);
                            border-radius:12px;padding:8px;
                            background:white;display:block;
                            object-fit:contain">
                `;
                return;
            }

        // Build UPI deep link
        const upiId = data.store_upi_id || '7842747299-2@ybl';
        const payeeName = encodeURIComponent('Sree Fashions');
        const amount = data.amount || '0';
        const note = encodeURIComponent(`Order ${this.orderNumber}`);

        const upiLink = `upi://pay?pa=${upiId}` +
                        `&pn=${payeeName}` +
                        `&am=${amount}` +
                        `&cu=INR` +
                        `&tn=${note}`;

        console.log('UPI Link:', upiLink);

        // Hide loading immediately
        if (loading) loading.style.display = 'none';

        // Method 1: Try QRCode library
        if (typeof QRCode !== 'undefined' && canvas) {
            QRCode.toCanvas(canvas, upiLink, {
                width: 240,
                margin: 2,
                color: {
                    dark: '#1a1a1a',
                    light: '#ffffff'
                },
                errorCorrectionLevel: 'H'
            }, (error) => {
                if (error) {
                    console.error('QR Library error:', error);
                    this.fallbackQRImage(upiLink, container);
                } else {
                    canvas.style.display = 'block';
                    console.log('✅ QR generated via library');
                }
            });
        } else {
            // Method 2: Fallback to image API
            console.log('Using fallback QR image API');
            this.fallbackQRImage(upiLink, container);
        }
    },

    fallbackQRImage(upiLink, container) {
        const encodedUrl = encodeURIComponent(upiLink);
        // Using QR Server API as fallback
        const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodedUrl}&color=1a1a1a&bgcolor=ffffff&margin=10`;

        container.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center">
                <img src="${qrImageUrl}"
                    alt="UPI QR Code"
                    style="width:240px;height:240px;
                        border:2px solid var(--sf-border);
                        border-radius:12px;padding:8px;
                        background:white;display:block"
                    onerror="this.parentElement.innerHTML='<div style=\\'width:240px;height:240px;border:2px dashed #ccc;border-radius:12px;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;color:#999\\'>QR Code unavailable.<br>Use UPI ID instead.</div>'">
                <div style="margin-top:8px;font-size:0.72rem;color:#999">
                    Powered by QR Server
                </div>
            </div>
        `;
    },

    showQRError(message) {
        const canvas = document.getElementById('upiQRCode');
        if (canvas && canvas.parentElement) {
            canvas.parentElement.innerHTML = `
                <div style="width:240px;height:240px;
                    border:2px dashed var(--sf-border);
                    border-radius:12px;
                    display:flex;flex-direction:column;
                    align-items:center;justify-content:center;
                    text-align:center;padding:20px;
                    color:var(--sf-text-muted);font-size:0.85rem">
                    <i class="bi bi-exclamation-circle"
                        style="font-size:2.5rem;margin-bottom:10px;
                        color:var(--sf-danger)">
                    </i>
                    <strong style="display:block;margin-bottom:6px">
                        ${message}
                    </strong>
                    <p style="margin:0;font-size:0.78rem">
                        Please use UPI ID tab to pay manually
                    </p>
                </div>
            `;
        }
    },

    switchUPITab(tab, btn) {
        const qrSection = document.getElementById('qrSection');
        const upiIdSection = document.getElementById('upiIdSection');

        document.querySelectorAll('.upi-tab').forEach(t =>
            t.classList.remove('active')
        );
        btn?.classList.add('active');

        if (tab === 'qr') {
            qrSection?.classList.remove('d-none');
            upiIdSection?.classList.add('d-none');
        } else {
            qrSection?.classList.add('d-none');
            upiIdSection?.classList.remove('d-none');
        }
    },

    copyUPIId() {
        const upiId = document.getElementById('displayUpiId')?.textContent;
        if (upiId) {
            navigator.clipboard.writeText(upiId).then(() => {
                SFApp.showToast('UPI ID copied!', 'success');
            });
        }
    },

    previewScreenshot(input) {
        const file = input.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            SFApp.showToast('File too large. Max 5MB allowed.', 'error');
            input.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const preview = document.getElementById('screenshotPreview');
            const img = document.getElementById('screenshotImg');
            const upload = document.getElementById('screenshotUpload');

            if (img) img.src = e.target.result;
            if (preview) preview.classList.remove('d-none');
            if (upload) upload.style.display = 'none';
        };
        reader.readAsDataURL(file);
    },

    removeScreenshot() {
        const preview = document.getElementById('screenshotPreview');
        const upload = document.getElementById('screenshotUpload');
        const input = document.getElementById('screenshotInput');

        if (preview) preview.classList.add('d-none');
        if (upload) upload.style.display = '';
        if (input) input.value = '';
    },

    async submitPayment() {
        const utr = document.getElementById('utrInput')?.value?.trim();
        const screenshotInput = document.getElementById('screenshotInput');
        const paymentApp = document.getElementById('paymentAppSelect')?.value;
        const customerUpiId = document.getElementById('customerUpiId')?.value?.trim();

        if (!utr) {
            SFApp.showToast('Please enter UTR/Transaction number', 'warning');
            return;
        }

        if (!screenshotInput?.files?.length) {
            SFApp.showToast('Please upload payment screenshot', 'warning');
            return;
        }

        const formData = new FormData();
        formData.append('utr_number', utr);
        formData.append('payment_screenshot', screenshotInput.files[0]);
        if (paymentApp) formData.append('payment_app', paymentApp);
        if (customerUpiId) formData.append('customer_upi_id', customerUpiId);

        const btn = document.getElementById('submitPaymentBtn');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<div class="btn-spinner me-2"></div>Submitting...';
        }

        const data = await SFAPI.postForm(
            `/payments/${this.orderNumber}/submit/`,
            formData
        );

        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="bi bi-check-circle me-2"></i>Submit Payment Proof';
        }

        if (data.success) {
            SFApp.showToast(data.message, 'success');
            this.showAlreadySubmitted();
        } else {
            const errMsg = data.errors
                ? Object.values(data.errors)[0][0]
                : data.message;
            SFApp.showToast(errMsg || 'Submission failed', 'error');
        }
    },

    showAlreadySubmitted() {
        const proofSection = document.querySelector('.payment-proof-section');
        if (proofSection) {
            proofSection.innerHTML = `
                <div style="text-align:center;padding:30px;
                    background:#ecfdf5;border-radius:12px">
                    <i class="bi bi-check-circle-fill"
                        style="font-size:3rem;color:var(--sf-success);
                               margin-bottom:16px;display:block">
                    </i>
                    <h5 style="color:#065f46;font-weight:700">
                        Payment Submitted!
                    </h5>
                    <p style="color:#047857;font-size:0.875rem">
                        We'll verify your payment within 24 hours
                        and confirm your order.
                    </p>
                    <a href="/orders/" class="sf-btn-primary mt-3"
                        style="display:inline-flex">
                        Track My Order
                    </a>
                </div>
            `;
        }

        const statusEl = document.getElementById('payStatus');
        if (statusEl) {
            statusEl.textContent = 'Submitted - Awaiting Verification';
            statusEl.style.background = '#dbeafe';
            statusEl.style.color = '#1d4ed8';
        }
    },

    showVerified() {
        const proofSection = document.querySelector('.payment-proof-section');
        if (proofSection) {
            proofSection.innerHTML = `
                <div style="text-align:center;padding:30px;
                    background:#ecfdf5;border-radius:12px">
                    <i class="bi bi-patch-check-fill"
                        style="font-size:3rem;color:var(--sf-success);
                               margin-bottom:16px;display:block">
                    </i>
                    <h5 style="color:#065f46;font-weight:700">
                        Payment Verified! ✓
                    </h5>
                    <p style="color:#047857;font-size:0.875rem">
                        Your order has been confirmed!
                    </p>
                    <a href="/orders/" class="sf-btn-primary mt-3"
                        style="display:inline-flex">
                        Track My Order
                    </a>
                </div>
            `;
        }
    },
};

document.addEventListener('DOMContentLoaded', () => PaymentPage.init());