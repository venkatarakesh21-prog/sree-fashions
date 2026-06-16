# 🛍️ Sree Fashions - E-Commerce Fashion Store

A modern e-commerce fashion store built with Django, DRF, PostgreSQL, and Bootstrap. Features UPI payment integration, custom admin dashboard, and PWA support.

![Sree Fashions](static/images/og-image.jpg)

## ✨ Features

### Customer Features
- 🛒 Shopping cart with coupon support
- 💳 UPI payment integration with QR code
- 💰 Cash on Delivery (COD) option
- 📦 Order tracking
- ❤️ Wishlist
- ⭐ Product reviews & ratings
- 🔍 Advanced search & filtering
- 📱 Mobile responsive
- 🌐 PWA (Progressive Web App)
- 🔐 JWT authentication
- 📧 Email notifications (OTP, order updates)
- 🎁 Product comparison
- ⚡ Flash sales with countdown

### Admin Features
- 📊 Custom admin dashboard with charts
- 📦 Product management
- 📋 Order management
- 💳 Payment verification
- 👥 Customer management
- 🎟️ Coupon management
- 🏷️ Category management
- 📈 Analytics & reports
- 📱 UPI settings management
- 📧 Email notification system

## 🛠️ Tech Stack

- **Backend:** Django 4.2, Django REST Framework
- **Database:** PostgreSQL
- **Frontend:** HTML5, CSS3, JavaScript (Vanilla), Bootstrap 5
- **Authentication:** JWT (Simple JWT)
- **Payment:** UPI (QR Code + UTR Verification)
- **PWA:** Service Worker
- **Email:** Gmail SMTP

## 📦 Installation

### Prerequisites
- Python 3.11+
- PostgreSQL 12+
- Git

### Setup Steps

1. **Clone the repository**
   \`\`\`bash
   git clone https://github.com/yourusername/sree-fashions.git
   cd sree-fashions
   \`\`\`

2. **Create virtual environment**
   \`\`\`bash
   python -m venv venv

   # Windows
   venv\\Scripts\\activate

   # Mac/Linux
   source venv/bin/activate
   \`\`\`

3. **Install dependencies**
   \`\`\`bash
   pip install -r requirements.txt
   \`\`\`

4. **Setup environment variables**

   Create \`.env\` file in project root:
   \`\`\`env
   SECRET_KEY=your-secret-key-here
   DEBUG=True

   # Database
   DB_NAME=sree_fashions_db
   DB_USER=postgres
   DB_PASSWORD=your_password
   DB_HOST=localhost
   DB_PORT=5432

   # Email (Gmail)
   EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USE_TLS=True
   EMAIL_HOST_USER=your-email@gmail.com
   EMAIL_HOST_PASSWORD=your-app-password
   DEFAULT_FROM_EMAIL=Sree Fashions <your-email@gmail.com>

   SITE_URL=http://127.0.0.1:8000
   \`\`\`

5. **Create PostgreSQL database**
   \`\`\`bash
   psql -U postgres
   CREATE DATABASE sree_fashions_db;
   \q
   \`\`\`

6. **Run migrations**
   \`\`\`bash
   python manage.py makemigrations
   python manage.py migrate
   \`\`\`

7. **Create superuser**
   \`\`\`bash
   python manage.py createsuperuser
   \`\`\`

8. **Load sample data (optional)**
   \`\`\`bash
   python create_sample_data.py
   \`\`\`

9. **Run development server**
   \`\`\`bash
   python manage.py runserver
   \`\`\`

10. **Access the application**
    - Store: http://127.0.0.1:8000
    - Admin Dashboard: http://127.0.0.1:8000/admin-panel/
    - Django Admin: http://127.0.0.1:8000/admin/

## 📂 Project Structure

\`\`\`
sree_fashions/
├── apps/
│   ├── users/          # User authentication
│   ├── products/       # Products & categories
│   ├── orders/         # Orders & cart
│   ├── payments/       # UPI payments
│   ├── wishlist/       # Wishlist
│   ├── reviews/        # Product reviews
│   ├── coupons/        # Discount coupons
│   ├── notification/   # Email notifications
│   ├── analytics/      # Analytics & reports
│   └── core/           # Core functionality
├── static/
│   ├── css/
│   ├── js/
│   └── images/
├── templates/
│   ├── pages/          # Customer pages
│   ├── admin_dashboard/ # Admin pages
│   └── includes/       # Reusable components
├── media/              # User uploads
└── manage.py
\`\`\`

## 🔐 Default Credentials

After running \`createsuperuser\`, you can login with your created credentials at:
- Custom Admin: http://127.0.0.1:8000/admin-panel/
- Django Admin: http://127.0.0.1:8000/admin/

## 💳 UPI Payment

Configured UPI ID: \`7842747299-2@ybl\`

Customers can:
- Scan QR code
- Use UPI ID directly
- Submit UTR + screenshot
- Get order confirmation after admin verification

## 📱 Features in Detail

### Authentication
- Email/password registration & login
- JWT token authentication
- OTP-based password reset
- Email verification

### Shopping
- Browse by category, gender
- Filter by price, size, color
- Search products
- Add to cart/wishlist
- Compare products (up to 4)
- Apply coupons

### Checkout
- Multi-step checkout
- Multiple delivery addresses
- UPI Payment or COD
- Order tracking

### Admin Dashboard
- Real-time statistics
- Order management
- Payment verification
- Product CRUD with variants
- Customer management
- Coupon system
- Analytics & reports

## 🤝 Contributing

This is a private project. For any queries, please contact:
- Email: sreefashions@gmail.com
- Phone: +91 7842747299

## 📄 License

This project is proprietary software. All rights reserved.

# Sree Fashions

Static website deployed using:

- AWS S3
- AWS CloudFront
- AWS CodePipeline
- AWS CodeBuild

Repository:
https://github.com/muneershaik551/sree-fashions
