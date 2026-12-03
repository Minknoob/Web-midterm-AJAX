# AJAX Topic 2 – Product Search

A Laravel application that demonstrates three product-search approaches:

1. **Full-Page Reload**
2. **AJAX (Fetch API)**
3. **WebSocket** – search over a persistent connection and real-time product updates

## Technologies

- PHP 8.3+
- Laravel 13
- MariaDB or MySQL
- Node.js and npm
- WebSocket (`ws`) and MySQL client (`mysql2`)
- Vite, HTML, CSS and JavaScript

## Requirements

Install the following before setup:

- PHP 8.3 or later
- Composer
- Node.js and npm
- MariaDB or MySQL

Check that the commands are available:

```bash
php -v
composer -V
node -v
npm -v
```

Make sure the PHP installation has the extensions required by Laravel and the MySQL driver enabled (especially `pdo_mysql`).

## Installation

> Run Laravel and root-level commands from the **project root** (the folder containing `artisan`). Run WebSocket dependency commands from the **`node/` folder**.

### 1. Create the database

Start MariaDB/MySQL and create a database named `product_search`.

For example, in phpMyAdmin, create a database with this name. If your database uses a different name, update the `DB_DATABASE` value in both environment files.

### 2. Install and configure Laravel

From the project root, install PHP dependencies:

```bash
composer install
```

Create the Laravel environment file.

**Windows CMD:**
```bat
copy .env.example .env
```

**macOS / Linux:**
```bash
cp .env.example .env
```

Open `.env` and configure the database connection for your local machine:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=product_search
DB_USERNAME=root
DB_PASSWORD=
```

Use your own database username and password if they are different. Then generate the Laravel application key:

```bash
php artisan key:generate
```

### 3. Install frontend dependencies and build assets

Still in the project root, run:

```bash
npm install
npm run build
```

The build output is generated in `public/build/`. You do not need to upload this generated folder to GitHub; it can be recreated with these commands.

### 4. Install and configure the WebSocket server

Open another terminal, go to the project root, and enter the `node` folder:

```bash
cd node
npm install
```

Create `node/.env` from `node/.env.example`.

**Windows CMD (while inside `node/`):**
```bat
copy .env.example .env
```

**macOS / Linux (while inside `node/`):**
```bash
cp .env.example .env
```

Edit `node/.env` and make sure the database settings match the Laravel `.env` file:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=product_search
DB_USERNAME=root
DB_PASSWORD=
WS_PORT=3001
```

Set `WS_CONTROL_TOKEN` to the **same private value** in both the project-root `.env` and `node/.env`. Do not commit either real `.env` file or the token to GitHub.

### 5. Create the database tables and sample products

Return to a terminal at the project root and run:

```bash
php artisan migrate
php artisan db:seed --class=ProductSeeder
```

The product seeder inserts 10,000 sample products.

**Important:** The seeder clears the existing `products` table before inserting sample data. Do not run it if you need to preserve existing product records or experiment data.

## Run the application

Make sure MariaDB/MySQL is running. Start the following processes in separate terminals.

**Terminal 1 – WebSocket server** (from the project root):

```bash
cd node
npm start
```

Keep this terminal running. The WebSocket server listens on port `3001` by default.

**Terminal 2 – Laravel application** (from the project root):

```bash
php artisan serve
```

Open the application at:

<http://127.0.0.1:8000>

If you have not built the frontend assets yet, complete Step 3 before opening the pages.

## Application pages

| URL | Demonstration |
|---|---|
| `http://127.0.0.1:8000/reload` | Full-Page Reload |
| `http://127.0.0.1:8000/ajax` | AJAX Fetch |
| `http://127.0.0.1:8000/ws` | WebSocket Search and Real-Time Product Push |

## WebSocket experiment

1. Open `http://127.0.0.1:8000/ws`.
2. Confirm that the WebSocket connection status is active.
3. Start the 60-second experiment using the control on the page.
4. Observe incoming product updates and the displayed counters.
5. Open browser Developer Tools → **Network** → **WS** to inspect WebSocket frames.

The experiment page reports push message count, received payload bytes, and push latency.

## Troubleshooting

- **Database connection error:** Check that MariaDB/MySQL is running, the database exists, and the credentials in both `.env` files are correct. Confirm that PHP's `pdo_mysql` extension is enabled.
- **WebSocket connection error:** Check that the Node.js server is running and that `WS_URL` in the Laravel `.env` is `ws://127.0.0.1:3001`.
- **Experiment cannot start:** Check that `WS_CONTROL_URL` is `http://127.0.0.1:3001` and that `WS_CONTROL_TOKEN` is identical in the Laravel and Node.js environment files.
- **Frontend assets are missing or outdated:** From the project root, run `npm install` and `npm run build` again.
- **Configuration changes are not applied:** From the project root, run `php artisan config:clear`.

## Project structure

```text
AJAX_Topic02_midterm/
├── app/                  # Laravel application code
├── bootstrap/
├── config/
├── database/             # Migrations and seeders
├── node/                 # Node.js WebSocket server
├── public/                # Public entry point and assets
├── resources/             # Blade views, CSS and JavaScript
├── routes/
├── storage/
├── tests/
├── .env.example           # Laravel environment template
├── artisan
├── composer.json
├── composer.lock
├── package.json           # Root frontend/Vite dependencies
└── README.md
```
