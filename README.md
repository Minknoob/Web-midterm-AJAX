# Product Search Testbed – Member A (Full-Page Reload and AJAX)

Course 503073 – Web Programming & Applications. Topic: **AJAX**.
This repository implements Method 1 (Full-Page Reload) and Method 2 (AJAX with Fetch) on Laravel + MySQL/MariaDB.
The WebSocket method (Method 3) and shared final stylesheet (`public/css/app.css`) are contributed by Member B.

## Requirements
- PHP 8.3+ (verified on PHP 8.5.12) and Composer
- MySQL 8.x or MariaDB 10.x (verified on `10.11.16-MariaDB`)
- Google Chrome (all measurements are taken with Chrome DevTools)

## Setup
1. Clone the repository and switch to the working branch (or pull `main` once merged):
   ```bash
   git clone https://github.com/Minknoob/Web-midterm-AJAX.git
   cd Web-midterm-AJAX
   git checkout feat/a-reload-ajax
   ```
2. Create an empty database named `product_search` (UTF-8):
   ```sql
   CREATE DATABASE IF NOT EXISTS product_search CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Copy `.env.example` to `.env` and configure the database and benchmark settings:
   ```ini
   APP_DEBUG=false
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=product_search
   DB_USERNAME=root
   DB_PASSWORD=
   SESSION_DRIVER=file
   CACHE_STORE=file
   ```
   > Setting `APP_DEBUG=false` prevents debug overhead/headers from inflating TTFB and payload size, and `SESSION_DRIVER=file` prevents extra database session queries during benchmarks.
4. Install PHP dependencies and generate the application key:
   ```bash
   composer install
   php artisan key:generate
   ```
5. Run migrations and seed 10,000 deterministic products (fixed Faker seed `503073`, 10 chunks of 1,000 rows):
   ```bash
   php artisan migrate
   php artisan db:seed --class=ProductSeeder
   ```
6. Start the local server:
   ```bash
   php artisan serve --host=127.0.0.1 --port=8000
   ```

## Pages and Endpoints
| URL | Purpose |
|---|---|
| `/` | Redirects (`302`) to `/reload` |
| `/reload?q=keyword` | Method 1: full HTML page; every search reloads the entire document |
| `/ajax` | Method 2: static shell with live search (300 ms debounce, `fetch`, `AbortController`) |
| `/api/products?q=keyword` | Method 2: JSON endpoint returning `{"rows":[...]}` (max 20 rows) |

## Login Credentials
None. The application has no authentication, so no test or administrator account is required.

## Database Script
The seeder (`database/seeders/ProductSeeder.php`) is the authoritative data generator. To export a standalone SQL dump if needed:
```bash
mysqldump -u <user> -p product_search products > database/products.sql
```

## Reproducing Experiments 1 and 2
Reseed before each benchmark session (`php artisan db:seed --class=ProductSeeder`) so that rows inserted by Member B's real-time WebSocket experiment do not alter the 10,000-row dataset.
