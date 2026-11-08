# Spade Car Wash

A Laravel 13 and React site backed by PostgreSQL. The public site shows services, pricing, operating hours, location and live availability. Accounts share a login page and open a portal based on the role assigned by Laravel.

| Role | Access |
| --- | --- |
| Customer | Register, reserve an available wash, view and cancel upcoming bookings, and manage the account |
| Staff | View the daily schedule and customer reservation details, clock in and out, and review personal attendance |
| Administrator | Manage reservations, record sales, review monthly transactions and staff attendance, create staff accounts, and customize business and account settings |

## Run locally

On Windows, run **php --ini** to find the active **php.ini**, uncomment **extension=pdo_pgsql**, and verify it appears in **php -m**. Restart any running Laravel development server after editing the PHP configuration.

If this workspace already has a PostgreSQL instance in **.local**, run **.\start-database.ps1** after a reboot and then run **php artisan serve**. Keep the generated database credentials in the existing **.env**. The remaining steps below are for a fresh checkout.

Install PHP 8.3 or newer with PDO PostgreSQL enabled, Composer, Node.js 20.19+ or 22.12+, and PostgreSQL. Create an empty PostgreSQL database named **carwash**. Run these commands from this folder.

```powershell
Copy-Item .env.example .env
composer install
npm ci
php artisan key:generate
```

Set **DB_USERNAME** and **DB_PASSWORD** in **.env** to your PostgreSQL credentials, then run:

```powershell
php artisan migrate
php artisan carwash:admin
npm run build
php artisan serve
```

Open [the local website](http://127.0.0.1:8000). The administrator command prompts for the initial account without writing its password into source. Add staff from the administrator portal. Customers register through the public login page.

The sample brand, address, phone, and opening hours can be changed under **Settings → Website settings**. Use **Services** in the admin portal to edit the customer menu and publish or hide services. The default schedule uses Manila time and one booking per hourly slot. Sales record money already collected on-site.

Local password reset links go to **storage/logs/laravel.log** by default. To deliver email, configure your SMTP provider in **.env** and set **APP_URL** to the address customers use. For hosting, point the web root to **public**, configure PostgreSQL and SMTP, enable HTTPS, set **APP_DEBUG=false** and **SESSION_SECURE_COOKIE=true**, and run the migration and asset build.

## Verify

Run **php artisan test** to use the isolated SQLite test database. To target a disposable PostgreSQL test database instead, set the test connection and credentials in **phpunit.xml** before running the suite. The tests reset their database, so use a separate test database.
