# Étoffe E-commerce Platform

Étoffe is a modern, premium e-commerce platform built with Laravel and React. It features a robust admin dashboard, dynamic reporting, and a seamless shopping experience.

## Features

- **Storefront**: Responsive product grid, category filtering, and smooth checkout flow.
- **Admin Dashboard**: Comprehensive management of users, products, categories, and orders.
- **Executive Reporting**: Real-time business intelligence with interactive charts and date-range filtering.
- **Secure Authentication**: Built-in authentication for both customers and administrators.
- **Notification System**: Real-time alerts for orders and system activities.

## Technology Stack

- **Backend**: Laravel 12
- **Frontend**: React 19 + Vite
- **Styling**: Vanilla CSS (Premium Custom Design)
- **Charts**: Recharts
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- PHP 8.2 or higher
- Node.js 22 or higher
- Composer
- MySQL/SQLite

### Installation

1. **Clone the repository**:
   ```bash
   git clone <your-repo-url>
   cd etoffe
   ```

2. **Install dependencies**:
   ```bash
   composer install
   npm install
   ```

3. **Set up environment**:
   ```bash
   copy .env.example .env
   php artisan key:generate
   ```

4. **Run migrations and seeders**:
   ```bash
   php artisan migrate --seed
   ```

5. **Start the development server**:
   ```bash
   npm run dev
   ```

## License

This project is licensed under the MIT License.
