# Test Execution Steps (run these on your own machine)

The authoring environment could not run MySQL, Maven or a browser, so **these steps have not been performed yet**. They are ordered so that the first failure points at the right layer. Expected time: 45–60 minutes.
Never run any of this against your real database — use `ecommerce_management_test`.

**Screenshots:** follow `SCREENSHOT-GUIDE.md` (44 numbered screenshots, rubric coverage table). This file is the technical test procedure; the guide is the order in which to take pictures.

## 0. Prerequisites
Java 21 JDK (`javac -version`), Maven 3.9+ or the wrapper (`backend/mvnw`), Node 22.x + npm, MySQL 8, MySQL Workbench, Postman, a browser (Chrome DevTools for the Network tab).
📸 `01-environment/`: `01-java-version.png`, `02-maven-version.png`, `03-node-npm-versions.png`, `04-mysql-connection.png`.

## 1. Backend build and automated tests (no MySQL needed — uses in-memory H2)
```
cd backend
./mvnw clean test          # Windows: mvnw.cmd clean test
./mvnw package
```
Expected: 82 backend test methods, 0 failures; `target/backend-0.0.1-SNAPSHOT.jar` built.
If dependency resolution fails on `spring-boot-starter-parent 4.2.0`, see "Unverified environment assumptions" in `BUGS-AND-FIXES.md`.
If a test fails, copy the failure from `backend/target/surefire-reports` into `BUGS-AND-FIXES.md`, fix, and rerun.
📸 `02-backend-build/`: `01-mvn-clean-test-success.png`, `02-mvn-package-success.png`, `03-surefire-summary.png`.

## 2. Test database
```
mysql -u root -p < database/01-create-test-database.sql
```
Start the backend on the test DB (Hibernate creates the tables):
```
# PowerShell
$env:DB_URL="jdbc:mysql://localhost:3306/ecommerce_management_test"; $env:DB_PASSWORD="<password>"; .\mvnw.cmd spring-boot:run
# macOS / Linux
DB_URL=jdbc:mysql://localhost:3306/ecommerce_management_test DB_PASSWORD='<password>' ./mvnw spring-boot:run
```
Then seed: `mysql -u root -p < database/02-seed-test-data.sql` — note the printed customerId / productId values.
📸 `02-backend-build/04-backend-startup.png`; `03-database/01-tables.png` (`SHOW TABLES`).

## 3. API tests
**Postman:** import `postman/E-Commerce-Order-Management.postman_collection.json`, set the collection variables `customerId, keyboardId, mouseId, inactiveId`, run the Collection Runner in order.
**or curl:** `CUSTOMER=1 KB=1 MS=2 OLD=3 ./scripts/api-tests.sh` (transcript in `project-test-evidence/logs/`).
Record the results into `API-TEST-RESULTS.md`.
📸 `04-api-testing/`: `01-post-order-success.png`, `02-get-all-orders.png`, `03-get-order-by-id.png`, `04-patch-status.png`, `05-invalid-customer-or-product.png`, `06-insufficient-stock.png`, `07-invalid-quantity.png`, `08-collection-runner-summary.png`.

## 4. Database verification (MySQL Workbench, `database/04-verification-queries.sql`)
- Before the first order: `SELECT productId, sku, stockQuantity FROM Product WHERE sku LIKE 'TEST-%'` → 📸 `03-database/02-stock-before.png`.
- After the valid order (keyboard ×2, mouse ×1): stock 8 and 4 → `03-stock-after-order.png`; rows in `SalesOrder` (`04-salesorder-record.png`), `OrderItem` (`05-orderitem-records.png`), `OrderStatusHistory` (`06-statushistory-records.png`).
- After cancelling an order: stock restored → `07-stock-after-cancellation.png`.
- Failed orders (insufficient stock / inactive / invalid) must leave **no** new rows and unchanged stock.
- All "must return 0 rows" queries return 0 rows (orphans, total mismatch, orders without history).

## 5. Frontend build and tests
```
cd frontend
npm ci
npm test            # 114 spec tests expected
npm run build       # production build
```
Fix any Angular/TypeScript errors (they were not compiled in the authoring environment). 📸 `05-frontend/01-npm-ci.png`, `02-npm-test-results.png`; `08-final-results/01-frontend-production-build.png`.

## 6. End-to-end in the browser (MySQL test DB + backend + `npm start`, open http://localhost:4200)
Keep DevTools **Network** and **Console** open and the backend terminal visible.
1. Orders page → list loads (📸 `05-frontend/03-orders-list.png`).
2. New order → customer and product dropdowns show the TEST data; only active products with stock appear (`04-create-order-dropdowns.png`).
3. Add Keyboard ×2 + Mouse ×1 → subtotal 249.99, tax 45.00 (18%), total 294.99 (`05-order-calculation-before-submit.png`).
4. Place order → request `POST /api/orders` returns 201 (📸 `06-integration/01-network-post-orders.png`, `02-api-response.png`) and the app opens the detail page (`05-frontend/06-order-details.png`, `07-status-history.png`).
5. MySQL shows the same order/items/history and stock 8/4 (`06-integration/03-order-in-angular.png`, `04-order-in-mysql.png`).
6. Update status to Processing with a note → Angular and MySQL both reflect it (`05-status-update-angular-and-mysql.png`; `05-frontend/08-status-updated.png`).
7. Create a second order, cancel it → stock restored (`05-frontend/09-cancellation-result.png`; `03-database/07-stock-after-cancellation.png`).
8. Error cases: quantity 0 / more than stock in the form; place an order after reducing stock in MySQL so the server rejects it (📸 `07-error-handling/01-validation-message.png`, `02-insufficient-stock-message.png`, `03-backend-offline-message.png`).
9. Open `/` — the Catalogue page still lists categories and products (existing module unaffected).
10. Browser Console must show no errors.

## 7. Cleanup
`mysql -u root -p < database/03-cleanup-test-data.sql` (deletes only `TEST-` rows in the test database).

## 8. Final evidence
📸 `08-final-results/`: `01-frontend-production-build.png`, `02-backend-build.png`, `03-final-test-summary.png`.
Then update `FINAL-ORDER-MANAGEMENT-TEST-REPORT.md` (statuses, counts, screenshot filenames) and re-zip.
