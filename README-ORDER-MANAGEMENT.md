# E-Commerce Management — Order Management Add-on

## Run requirements
- Java 21 (the supplied backend POM now targets Java 21; the original value was 27).
- Maven 3.9+ (or use `backend/mvnw` where Maven Wrapper can download Maven).
- MySQL 8+ with database `ecommerce_management`.
- Node.js 22.22.3+ and npm 10+ for the supplied Angular 22.3 frontend.

## Database setup
Create the database and configure credentials in `backend/src/main/resources/application.properties`:

```sql
CREATE DATABASE ecommerce_management;
```

Update `spring.datasource.username` and `spring.datasource.password` to match the local MySQL account. Keep the existing Customer, Product and Category tables/data. The Order entities are managed by Hibernate with `ddl-auto=update`; reference DDL is in `backend/src/main/resources/db/order-management.sql` and must be run only after the existing Customer and Product tables exist.

The default tax rate is 18% (`orders.tax-rate=0.18`). This is a configurable project assumption because the existing Product entity has no GST slab/tax code. Update it to the rate agreed by the project team.

## Start backend
```bash
cd backend
./mvnw spring-boot:run
```
Backend: `http://localhost:8080`.

## Start frontend
```bash
cd frontend
npm ci
npm start
```
Frontend: `http://localhost:4200`.

The supplied project is Angular 22.3 and requires a compatible Node runtime (22.22.3 or newer in the Node 22 line). API documentation is in `ORDER-MANAGEMENT-API.md`.

## Order pages
- `/orders` — order list
- `/orders/new` — create order
- `/orders/:id` — order detail, totals, status history and status update
- `/` — existing catalogue dashboard

## Integration notes
Order creation reuses existing `/api/customers` and `/api/products` data. It does not create duplicate Customer/Product/Category entities. Stock deduction and order persistence are transactional. Product row locks are used while checking and deducting stock. Cancelling an order restores stock.

## Configuration overrides (added)
`application.properties` now reads `DB_URL`, `DB_USERNAME` and `DB_PASSWORD` environment variables and falls back to the previous values (`jdbc:mysql://localhost:3306/ecommerce_management`, `root`, empty password). Use them to point the backend at a dedicated test database without editing files.

## Tests
- Backend: `cd backend && ./mvnw clean test` — runs against an in-memory H2 database (see `backend/src/test/resources/application.properties`); no MySQL needed for the automated tests.
- Frontend: `cd frontend && npm ci && npm test && npm run build`.
- API / database / browser tests and the evidence checklist: see `TEST-EXECUTION-STEPS.md`. **Read `FINAL-ORDER-MANAGEMENT-TEST-REPORT.md` first: it states exactly what has and has not been executed.**
