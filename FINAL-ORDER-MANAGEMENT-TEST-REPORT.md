# FINAL ORDER MANAGEMENT TEST REPORT

> **Update (completion pass):** after this audit the project was extended with Category, Product and Customer screens (create, view, edit, delete), a dashboard, product search, form validation, an Order Status History page and extra features (see `BUGS-AND-FIXES.md`, section "Completion work"). The statements below about what could and could not be executed still apply, now to the larger code base: **46 logic tests executed and passed (16 Java, 30 TypeScript); everything else is BLOCKED until you run `TEST-EXECUTION-STEPS.md` on your machine.**

**Project:** E-Commerce Management — Order Management (Friend 2 backend: Spring Boot/Java/MySQL; Friend 4 frontend: Angular)
**Report date:** 03 Dec 2026

## ⚠️ Read this first — what this report is and is not

This is an **audit, correction and test-preparation report. It is NOT a record of a successful full test run.**
The environment in which the work was done had **no network, no Maven, no MySQL, no browser, no `node_modules` and a JRE without `javac`** (evidence: `project-test-evidence/logs/01-environment.txt`). Consequently:

- The backend was **never compiled against Spring, never started, never connected to MySQL**.
- The Angular app was **never built, never served, never opened in a browser**; its tests were **never run** under Angular/Vitest.
- **No screenshots exist.** None were generated or simulated. The folders contain checklists only.
- What *was* executed: a Java syntax parse of all backend files, 10 backend and 6 frontend unit tests of the pure calculation/rule logic (under small local shims instead of JUnit/Vitest), and syntax checks of the Postman/curl assets. Total executed: **7 PASS rows, 18 BLOCKED rows** in the table in section 17.

The source was audited by reading, defects were fixed, and a full test suite plus an execution guide (`TEST-EXECUTION-STEPS.md`) were prepared so the remaining verification is mechanical. **Code I changed has not been compiled**, so the first `mvn clean test` / `npm test` may surface compile errors — fix them before demonstration.

## 1. Project overview
Order Management add-on for the E-Commerce Management project: create orders (customer + products, stock check/deduction in one transaction with pessimistic locks), list/view orders, subtotal/tax/grand total, status updates with history, cancellation that restores stock. The Angular UI has an orders list, a create-order page and an order-detail page, integrated with the existing Customer, Product and Category modules (not rewritten).

## 2. Architecture
```
Angular 22 (standalone components, :4200)  --HTTP/JSON-->  Spring Boot (:8080)  --JPA/Hibernate-->  MySQL 8 (ecommerce_management)
  orders/*.component.ts, OrderService                       controller -> service -> repository         tables: Customer, Product, Category (existing)
  catalogue.component (existing)                                                                         SalesOrder, OrderItem, OrderStatusHistory (new)
```
Order entities reference the **existing** `Customer` and `Product` entities (no duplicates); prices are snapshotted into `OrderItem`.

## 3. Technologies and versions
Declared: Spring Boot 4.2.0 parent, Java 21, MySQL Connector/J, Angular ^22.3, TypeScript ~6.0, Vitest ^5, zone.js ^0.16.3, Node 22.22.3+ (README). Present in the authoring environment: OpenJDK 21.0.13 (JRE), Node 22.23.5, npm 10.9.9. **Not verifiable offline:** that Spring Boot 4.2.0 GA and Angular 22.3 resolve from the registries (a web search found Boot 4.2.0 up to RC2 only — see `BUGS-AND-FIXES.md`).

## 4. Files inspected
Every file under `backend/src` (29 Java files, `application.properties`, `order-management.sql`, `pom.xml`), every file under `frontend/src/app`, `angular.json`, `package.json`, tsconfig files, `index.html`, `main.ts`, `ORDER-MANAGEMENT-API.md`, `README-ORDER-MANAGEMENT.md`. Existing Customer/Product/Category code was read but not modified. The only "original vs updated" comparison possible was against the single supplied ZIP (no separate earlier version was provided).

## 5. Problems discovered / 6. Bugs corrected
14 corrected defects (B1–B14), 3 open business-rule questions and 5 observations about other members' modules — full table in **`BUGS-AND-FIXES.md`**. Highlights: null status → HTTP 500 (B1); double stock restoration on concurrent cancel (B2); lost update on cancel (B3); product-lock deadlock risk (B4); integer-overflow stock inflation (B5); two scaffold spec files that cannot compile and one that always fails (B11, B12); hard-coded 18% tax in the UI (B13).

## 7. Backend modifications
`OrderService` (sorted locking, locked cancel, calculator/rules, constructor-injected tax rate), new pure classes `OrderCalculator` and `OrderStatusRules`, `SalesOrderRepository.findByIdForUpdate`, `CreateOrderRequest` (non-null items), `OrderController` (`GET /api/orders/tax-rate`, null-safe status), `ApiExceptionHandler` (consistent `{"error": "…"}` bodies, 409 for lock/FK conflicts — also affects other modules' delete errors), `CorsConfig` (+127.0.0.1), `application.properties` (env overrides, same defaults), `pom.xml` (test dependencies `spring-boot-starter-test`, `h2`). Business rules were **not** changed (see open questions).

## 8. Frontend modifications
`order-calc.ts` (new, whole-paise arithmetic), `OrderService.taxRate()`, rewritten `order-list`, `create-order` and `order-detail` components (loading/empty/error states, server tax rate, input validation, busy-state buttons, id validation), fixed `app.spec.ts`, `product.spec.ts`, `category.spec.ts`, and new specs (44 tests total). Existing catalogue component untouched.

## 9. Database modifications
No schema change (entities and `order-management.sql` unchanged; Hibernate `ddl-auto=update` as before). New scripts: `database/01-create-test-database.sql`, `02-seed-test-data.sql`, `03-cleanup-test-data.sql` (only `TEST-` rows, only the test DB), `04-verification-queries.sql`. **None were executed.** The real database was never accessed.

## 10. Maven build results
**BLOCKED** — Maven not installed; Maven Central unreachable. No build or test count exists.
## 11. Automated backend test results
Prepared: 82 test methods. Executed: 16 (pure logic incl. payment rules, shim) — all passed. Remaining 66: **BLOCKED**.
## 12. Angular build results
**BLOCKED** — dependencies cannot be installed.
## 13. Frontend test results
Prepared: 114 tests. Executed: 30 (`order-calc`, `validators`, `csv`, `payment-validators` specs, shim) — all passed. Remaining 84: **BLOCKED**.
## 14. API testing results
**BLOCKED** — see `API-TEST-RESULTS.md` (24 cases prepared; Postman collection and curl script provided).
## 15. Database verification results
**BLOCKED** — no MySQL. Scripts and queries prepared.
## 16. End-to-end integration results / 17. Test results table
End-to-end: **BLOCKED**. Table (statuses limited to PASS / FAIL / BLOCKED / NOT TESTED; no FAIL was observed because nothing beyond the listed PASS rows could be executed):

| Test Case | Expected Result | Actual Result | Status | Evidence |
|---|---|---|---|---|
| Backend Java syntax (all 33 source+test files) | No syntax errors | 33 files parsed, 0 syntax errors (syntax only; types/imports NOT resolved) | PASS | project-test-evidence/logs/02-java-syntax-parse-check.txt |
| OrderCalculatorTest (6) — line total, tax HALF_UP, grand total, duplicate merge + sorted keys, invalid qty, overflow | All assertions hold | 6/6 passed — run with a minimal local JUnit **shim**, not Maven/JUnit | PASS | project-test-evidence/logs/03-backend-pure-logic-tests-SHIM.txt |
| OrderStatusRulesTest (4) — allowed/invalid/null status, terminal states, note length | All assertions hold | 4/4 passed — shim | PASS | project-test-evidence/logs/03-backend-pure-logic-tests-SHIM.txt |
| Subtotal 249.99 / tax 45.00 / grand total 294.99 arithmetic (backend `OrderCalculator`) | 249.99 / 45.00 / 294.99 | Matches (inside OrderCalculatorTest, shim) | PASS | project-test-evidence/logs/03-backend-pure-logic-tests-SHIM.txt |
| order-calc.spec.ts (6) — frontend calculation + quantity validation | All assertions hold, same figures as backend | 6/6 passed on Node 22 with a describe/it/expect **shim**, not Vitest/Angular | PASS | project-test-evidence/logs/04-frontend-pure-logic-tests-SHIM.txt |
| Postman collection JSON validity + request bodies | Valid JSON, 26 requests | Valid; 0 bad bodies | PASS | Python json check (not saved as a file) |
| `scripts/api-tests.sh` syntax | `bash -n` OK | OK (syntax only — script not run) | PASS | shell |
| `mvn clean test` (45 backend tests: 1 context, 6 + 4 + 19 + 15) | 0 failures | Not run: Maven not installed, no network to Maven Central | BLOCKED | — |
| `mvn package` | Jar built | Not run (same reason) | BLOCKED | — |
| Backend compiles against Spring Boot 4.2 (all imports/types) | Compiles | Not run — `javac` absent and no Spring jars; only syntax verified | BLOCKED | — |
| OrderServiceTest (19, Mockito): create, totals, stock deduction, history, duplicates, invalid/inactive/insufficient, status update, cancel+restore, double-cancel, terminal, invalid/null status, unknown order | Pass | Not run | BLOCKED | — |
| OrderApiIntegrationTest (15, real Spring + SQL on H2): rollback, concurrency, all error codes | Pass | Not run | BLOCKED | — |
| BackendApplicationTests.contextLoads on H2 test config | Context starts | Not run | BLOCKED | — |
| MySQL: tables created, foreign keys, mappings | Tables SalesOrder/OrderItem/OrderStatusHistory with FKs | Not run: no MySQL server or client | BLOCKED | — |
| MySQL: order/items/history rows saved; stock deducted; stock restored on cancel; no rows for failed orders | Rows present; stock 10→8; restored; none for failures | Not run | BLOCKED | — |
| All 24 API cases (see `API-TEST-RESULTS.md`) | See that file | Not run: backend could not start | BLOCKED | — |
| Concurrency: two simultaneous orders for last unit | 1×201, 1×400, stock 0 | Not run | BLOCKED | — |
| `npm ci` | Dependencies install | Not run: npm registry unreachable | BLOCKED | — |
| `npm test` (44 spec tests: 2+2+6+11+6+8+5+2) | 0 failures | Not run: no node_modules (Angular/Vitest not installed) | BLOCKED | — |
| `npm run build` (production) | Build succeeds | Not run | BLOCKED | — |
| Angular TypeScript/template compile of rewritten components | No errors | Not run | BLOCKED | — |
| Orders list / Create order / Order details pages in a browser | As specified in Phase 6 | Not run: no browser, no running backend | BLOCKED | — |
| End-to-end: Angular → Spring Boot → MySQL (create, status update, cancel, errors, existing Customer/Product/Category pages) | Phase 8 checklist | Not run | BLOCKED | — |
| Browser console / Network tab inspection | No errors; POST /api/orders 201 | Not run | BLOCKED | — |
| Screenshots (8 folders) | Real screenshots | None captured; none fabricated | BLOCKED | project-test-evidence/screenshots/*/README.md |

## 18. Error-handling results
Error-path *logic* for status/quantity/overflow/note length is covered by the 10 executed backend tests (PASS). HTTP-level and UI-level error messages: **BLOCKED**.

## 19. Screenshots and filenames
**None captured.** `project-test-evidence/screenshots/01-environment … 08-final-results` each contain a `README.md` listing the expected filenames (e.g. `01-java-version.png`, `01-post-order-success.png`, `06-order-details.png`, `07-stock-after-cancellation.png`) with status BLOCKED.

## 20. Remaining issues and tests that could not be executed
Everything marked BLOCKED above. Environment causes: no network (Maven/npm registries unreachable), Maven/MySQL/browser/Postman/Workbench not installed, JRE without compiler. Plus the open business-rule questions (tax rate, status transitions, cancellation after shipping) and verification of the Spring Boot 4.2.0 / Angular 22.3 versions.

## 21. Final assessment
**Not yet ready to be declared "fully tested". Ready for a verification run.**
- The code has been audited and materially hardened, and tests exist for every requirement in the brief — but compilation, the Maven/npm test suites, the MySQL checks, the API checks, the browser walk-through and the screenshots have **not** been performed.
- Do not submit or demo as "tested" until you have completed `TEST-EXECUTION-STEPS.md` and updated this report with real results and real screenshots. Expect to fix a few compile or test issues on the first run, because the changes could not be compiled here.
- The modules most worth a close look on the first run: `ApiExceptionHandler` (new Spring imports), `OrderApiIntegrationTest` (H2 + concurrency), and the Angular component specs.
