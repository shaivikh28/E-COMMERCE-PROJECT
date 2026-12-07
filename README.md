# E-Commerce Management System
Angular 22 + Spring Boot (Java 21) + MySQL 8. Full stack project with Category, Product, Customer and Order management.

## Folders
1. `backend/`  Spring Boot REST API (controller, service, repository, entity, dto, config, tests)
2. `frontend/` Angular app (dashboard, categories, products, customers, orders, services, tests)
3. `database/` SQL scripts (demo data, test database, verification queries)
4. `postman/`, `scripts/` API test collection and curl script
5. `submission/` report and source-code PDF generators, screenshots folder
6. `project-test-evidence/` logs and screenshot checklists

## Run (3 steps)
1. MySQL: create the database `ecommerce_management` (`CREATE DATABASE ecommerce_management;`). Set your password in `backend/src/main/resources/application.properties` or with the environment variable `DB_PASSWORD`.
2. Backend: `cd backend` then `./mvnw spring-boot:run` (Windows: `mvnw.cmd spring-boot:run`). Runs on http://localhost:8080. Tables are created automatically.
3. Frontend: `cd frontend`, `npm ci`, `npm start`. Open http://localhost:4200.

Optional demo data (categories, products, customers): run `database/05-demo-data.sql` in MySQL Workbench after the backend has started once.

## Payment and Google Maps (additional features)
On an order page the customer can pay by UPI, card or cash on delivery (test mode, no real money). Test values: card `4111 1111 1111 1111` succeeds, `4000 0000 0000 0002` is declined, UPI `success@upi` succeeds, `fail@upi` is declined. Cancelling a paid order refunds it and restores stock. The customer page shows the shipping address on an embedded Google Map. It works without a key; for the official Maps Embed API put your key in `frontend/src/app/config.ts`. To use Razorpay or Stripe instead of the simulated gateway, add an implementation of `PaymentGateway` (see `ORDER-MANAGEMENT-API.md`).

## Pages
`/` dashboard, `/catalogue`, `/categories`, `/products`, `/customers`, `/orders`, `/orders/new`, `/orders/:id`, `/orders/:id/history` (plus `/new`, `/:id`, `/:id/edit` for each master entity).

## Tests
Backend `./mvnw clean test` (82 tests, in-memory H2, no MySQL needed). Frontend `npm test` (114 tests) and `npm run build`.

## Report and screenshots
Read `SCREENSHOT-GUIDE.md`, take the screenshots, then `cd submission` and run `pip install reportlab`, `python build_report.py`, `python build_source_pdf.py`.

## Configuration
`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `orders.tax-rate` (default 0.18), `dashboard.low-stock-threshold` (default 5).

## If a page still looks stuck
1. Stop both servers. In `frontend` delete the `.angular` folder (cache), then `npm ci` and `npm start` again. Restart the backend too (`mvnw.cmd spring-boot:run`): the backend code changed.
2. Open the page with the browser console open (F12, Console tab). Red `[API error] ...` lines show the failing URL, status and server message. `[API slow] ...` lines show calls slower than 1.5 seconds.
3. In the Network tab check the request status: 200/201 is fine; 400 shows the validation message; 409 means the record is used elsewhere or a value must be unique; 500 means read the backend console.
4. Send me the console text and the backend console lines and I will fix the exact cause.
