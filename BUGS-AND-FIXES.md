# Bugs and Fixes

All findings below come from **reading the source and running the checks listed in the report**. The backend could not be compiled or run and the frontend could not be built or run in the authoring environment (no network, Maven, MySQL, browser). "Fix verified" therefore states exactly *how* each fix was verified. Where it says *not run*, the fix is written and unit/integration tests exist for it, but nobody has executed them yet.

Original files are preserved in `E-Commerce-Project.ORIGINAL-BACKUP` (inside the authoring workspace; the original ZIP you supplied is unchanged).

## Defects found and corrected

| # | Severity | Layer | Problem (cause) | Fix | Fix verified |
|---|---|---|---|---|---|
| B1 | High | Backend | `PATCH /orders/{id}/status` with `{"status":null}` threw `NullPointerException` (`Set.of(...).contains(null)`), producing HTTP 500 instead of 400. Controller used `getOrDefault`, which returns `null` when the key is present with a null value. | `OrderStatusRules.validate` null-checks; controller uses `get`. | Rule logic **executed** (shim, test `unknownNullAndLowercaseStatusesAreRejected`: PASS). HTTP 400 end-to-end: *not run*. |
| B2 | High | Backend | Concurrent cancellations of the same order could both pass the "not cancelled" check and **restore stock twice**. | Order row is loaded with `PESSIMISTIC_WRITE` (`SalesOrderRepository.findByIdForUpdate`) before the status check. | Written + test `cancellation_restoresStock_once…`; *not run*. |
| B3 | High | Backend | Cancellation restored stock on **unlocked** product rows read-modify-write → lost update against a simultaneous new order for the same product. | Products are re-read with `findByIdForUpdate` and updated from the locked row. | *Not run*. |
| B4 | High | Backend | Product rows were locked in **request order**. Two orders containing products A,B and B,A could **deadlock**. | Quantities are consolidated into a `TreeMap`, so every transaction locks products in ascending id order. DB deadlock/lock-timeout now maps to HTTP 409 (retry). | Ordering logic **executed** (shim, `duplicateProductIdsAreMergedAndSortedByProductId`: PASS). Real concurrency: *not run*. |
| B5 | Medium | Backend | Duplicate product lines were merged with `Integer::sum`; `[2147483647, 1]` overflowed to a **negative quantity**, which passes the stock check and would *increase* stock. | `Math::addExact`; overflow → 400. | **Executed** (shim, `quantityOverflowIsRejectedInsteadOfWrappingNegative`: PASS). |
| B6 | Medium | Backend | `items: [null]` caused `NullPointerException` (HTTP 500). | `List<@NotNull @Valid Item>` + defensive check in `OrderCalculator.consolidate`. | Defensive check **executed** (shim: PASS); bean-validation path *not run*. |
| B7 | Medium | Backend | Status `note` longer than the 500-character column caused a database error (HTTP 500). | Validated in `OrderStatusRules` (400); UI input `maxlength=500`. | **Executed** (shim, `noteLongerThanColumnIsRejected`: PASS). |
| B8 | Medium | Backend | Malformed JSON, a non-numeric `{id}`, lock failures and FK violations returned Spring's default error body (no `error` key), so the UI showed only generic text; deleting a product used by an order returned 500. | `ApiExceptionHandler` now returns `{"error": …}` for these (400 / 400 / 409 / 409). Validation errors now include the failing field names. **Note:** the FK/409 handler is global, so it also changes the error response of the existing Product/Customer delete endpoints from 500 to 409 (no code of those modules was edited). | *Not run*. |
| B9 | Medium | Backend tests | `BackendApplicationTests.contextLoads` and any new `@SpringBootTest` needed a live MySQL with the real database. | `src/test/resources/application.properties` points tests at in-memory H2 (MySQL mode); `h2` + `spring-boot-starter-test` added as `test` dependencies. The real database is never touched by tests. | *Not run*. |
| B10 | Medium | Backend config | Datasource URL/user/password hard-coded; CORS allowed only `localhost:4200`. | `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` env overrides (same defaults); `127.0.0.1:4200` also allowed. | *Not run*. |
| B11 | High | Frontend tests | `services/product.spec.ts` and `category.spec.ts` did `TestBed.inject(Product)` / `inject(Category)` — those are **interfaces**, a TypeScript error (TS2693) that stops `ng test` from compiling. | Rewritten for `ProductService` / `CategoryService` with `HttpTestingController`. | *Not run* (no Angular toolchain). |
| B12 | High | Frontend tests | `app.spec.ts` asserted an `<h1>` containing "Hello, frontend", which the app never renders → guaranteed failure. | Replaced by tests of the real brand and navigation. | *Not run*. |
| B13 | Medium | Frontend | Create-order page hard-coded **18% tax** while the backend rate is configurable (`orders.tax-rate`); preview used floating-point rounding that can differ by 1 paisa from the server's `BigDecimal HALF_UP`. | New `GET /api/orders/tax-rate`; UI shows the server's rate; calculation moved to `order-calc.ts` using whole-paise arithmetic. | `order-calc.ts` **executed** (Node shim, 6 tests PASS). Page itself *not run*. |
| B14 | Low | Frontend | No loading states; orders list flashed "No orders yet" before data arrived; detail page showed nothing while loading; status button could be double-clicked; non-numeric order id still called the API; "Update status" offered the order's current status. | Loading flags, disabled buttons while busy, id validation, current status removed from options (UI-only convenience; backend rule unchanged). Product list refreshes after a rejected order so stock is current. | Component specs written; *not run*. |

## Open business-rule questions (NOT changed — need team confirmation)

1. **Tax rate** — 18% is a project assumption (documented in the original README). The `Product` entity has no tax slab. Confirm the agreed rate, or set `orders.tax-rate`.
2. **Status transitions** — the documented rule is only "DELIVERED and CANCELLED are terminal". The backend therefore still allows e.g. `PLACED → DELIVERED` and `SHIPPED → PROCESSING`, and repeating the same status. If the team wants a strict forward-only flow, `OrderStatusRules.validate` is the single place to change.
3. **Cancellation restores stock** — implemented as documented; confirm it is the intended behaviour for a cancelled order that was already `SHIPPED`.

## Observations in other members' modules (reported, NOT modified)

- `GET /api/products/{id}` and `GET /api/customers/{id}` return HTTP 200 with an empty body for an unknown id (`orElse(null)`).
- `PUT /api/products/{id}` replaces the whole row including `stockQuantity`; a stale edit form can overwrite stock changed by an order (no `@Version`).
- Customer/Product/Category endpoints have no validation annotations; `POST` accepts an incomplete body and fails at the database (500).
- No authentication/authorization on any endpoint; `GET /api/orders` has no pagination and issues N+1 queries (acceptable at coursework scale).
- `frontend/src/index.html` title is still "Frontend".

## Unverified environment assumptions

- **Spring Boot 4.2.0** (`pom.xml`): a web search showed 4.2.0 milestones up to RC2 (30 Oct 2026) but did not confirm a GA release. If `mvn` cannot resolve `4.2.0`, use the newest 4.1.x (or the 4.2.x release that exists) — nothing in the application code depends on 4.2-only features.
- **Angular 22.3 / TypeScript 6 / Vitest 5 / npm 12.2.3** (`package.json`) were not verifiable offline.


## Completion work (rubric and Work 1-4 coverage)

Added so that every entity has working screens and the course rubric is met. All of it is written but **not yet compiled or run**; only syntax checks and the pure-logic tests were executed.

| Area | Change |
|---|---|
| Backend | Bean Validation on Customer, Category, Product; `@Valid` + HTTP 201 on creates; `404` instead of empty 200 for unknown ids; category resolved by id for products; product search `GET /api/products?search=`; `GET /api/dashboard` (counts, revenue, status counts, low stock, recent orders). Duplicate/used-record errors now say so (409). |
| Frontend | New: Dashboard; Category, Product, Customer list / form / view screens; Order Status History page; services for CRUD and dashboard; `validators.ts`; 18 routes; navigation; styles. |
| Additional features | Low-stock alert, revenue and status chart, CSV export of orders, printable invoice, Google Maps link for customer addresses. |
| Tests | +5 backend integration tests (master data, search, validation, dashboard); +38 frontend specs (validators, CSV/maps, CRUD services, list/form/dashboard/history components). |
| Docs | `README.md`, `SCREENSHOT-GUIDE.md`, `database/05-demo-data.sql`, report and source-code PDF generators in `submission/`. |


## Integration fixes (pages stuck on "Loading", edit / delete / place order not working, slow pages)

Reported symptoms: dashboard stays on "Loading summary..." although GET /api/dashboard returns 200; edit pages for products and customers do not load; delete does nothing visible; Place order hangs; Orders page sometimes stays on "Loading orders..."; pages are slow.
**Honest status:** the code was traced end to end by reading it and every fix is written, but nothing could be executed here (no MySQL, Maven, npm or browser). Cause 1 is a configuration defect that fits every symptom; it is a diagnosis, not an observed reproduction. Steps to confirm are in README.md ("If a page still looks stuck").

| # | Cause found | Evidence in the code | Fix |
|---|---|---|---|
| 1 | **Zone.js was loaded only by `import 'zone.js'` in `main.ts`; `angular.json` had no `polyfills`.** Angular's build only handles Zone.js correctly (including converting native async/await) when it is listed in `polyfills`. Otherwise change detection is not triggered reliably after HTTP responses, so a component keeps showing the old screen ("Loading...") until another event such as a click happens. Every page here keeps its state in plain properties and relies on that refresh. The original project had the same setup (and was described as not functional). | `main.ts`, `angular.json` (build options had no polyfills), `app.config.ts` (`provideZoneChangeDetection`) | `angular.json`: `"polyfills": ["zone.js"]`; removed the import from `main.ts` (loading it twice throws "Zone already loaded"). |
| 2 | Nothing guaranteed a screen refresh or an end to waiting if a request never answered, and failures were silent. | no interceptor, no timeout | New `http-refresh.interceptor.ts`: after every response or error the screen is re-rendered; a request with no answer fails after 30 s (pages already show an error message); failed and slow (> 1.5 s) calls are logged in the browser console. Registered in `app.config.ts`. |
| 3 | Dashboard could throw while rendering when orders/products were zero or a list was missing. | `dashboard.component.ts` read arrays and counts directly | Response normalised (empty arrays, 0 revenue, `?? 0` counts). |
| 4 | **Slow pages:** the orders list and the dashboard loaded every order's customer, items, products and history with separate queries (N+1), and `spring.jpa.show-sql=true` printed each query to the console. Every PUT / PATCH / DELETE also paid a CORS preflight round trip. | `OrderService.all()` used `findAll()`; `DashboardService` used `findAll()`; `application.properties` | `SalesOrderRepository.findAllDetailed()` + `fetchHistories()` (2 queries total), `findAllWithCustomer()` for the dashboard; `show-sql=false`; CORS `maxAge(3600)`. |
| 5 | A database error during a save/delete could appear only at commit time and come back as an unhelpful HTTP 500 (for example editing a product to an existing SKU, or deleting a product used by an order). | services used `save()` / `deleteById()` without flushing | `saveAndFlush()` and `flush()` inside the service methods, so the error becomes a clear 409 message. |
| 6 | **Order placement could fail on older database rows.** Placing an order updates each product's stock; Hibernate then re-validated the whole product against the newly added rules, so a product that predates them (for example a blank description rule or price rule) made the order fail. | validation annotations added to entities | `spring.jpa.properties.jakarta.persistence.validation.mode=none`: requests are still validated by `@Valid` in the controllers; stored rows are no longer re-validated during stock updates. |
| 7 | Unexpected exceptions returned no usable message. | no fallback handler | `ApiExceptionHandler`: `ConstraintViolationException` -> 400, framework errors keep their status, anything else is logged and returned as `{"error": "..."}` (HTTP 500), so the UI always shows a message. |

New tests: `http-refresh.interceptor.spec.ts` (3), two dashboard tests (zero orders, request failure), and backend `MasterDataApiIntegrationTest` additions: duplicate-SKU update returns 409, unknown URL / wrong method keep their status with a JSON body, and `completeWorkflow_overHttpOnly` (create category, product and customer, place order, check subtotal 300.00 / tax 54.00 / total 354.00, stock 10 -> 7, list and dashboard, status flow, cancel restores stock to 10, used product / customer cannot be deleted).


## Additional features added for rubric item 5: payment and Google Maps

| Feature | What it does | Files |
|---|---|---|
| Test-mode payment | On an order page the customer pays by UPI, card or cash on delivery. A simulated gateway (`SimulatedPaymentGateway`) sits behind the `PaymentGateway` interface; no real money moves. Payment status on every order (UNPAID, PENDING, PAID, FAILED, REFUNDED), a Payment table with the history of attempts, decline and retry, cash on delivery becomes PAID when the order is delivered, cancelling a PAID order refunds it (and restores stock as before). Card number and CVV are validated and discarded, never stored or returned. | backend: `entity/Payment`, `repository/PaymentRepository`, `service/{PaymentValidator,PaymentGateway,SimulatedPaymentGateway,PaymentService}`, `controller/PaymentController`, `dto/{PaymentRequest,PaymentResponse}`; `SalesOrder` (+2 columns), `OrderResponse` (+2 fields), `OrderService` (settles payment on status change). frontend: `orders/payment-validators.ts`, `order-detail.component.ts` (Payment panel), `order-list.component.ts` (badge), `order.service.ts`, `csv.ts` |
| Google Maps embed | Customer page shows the shipping address on an embedded Google Map. Works without a key; with a key in `config.ts` it uses the official Maps Embed API. The Open in Google Maps link stays. | `frontend/src/app/config.ts`, `orders/maps.ts`, `customers/customer-detail.component.ts` |

Database: Hibernate `ddl-auto=update` adds the nullable columns `paymentMethod` and `paymentStatus` to `SalesOrder` and creates the `Payment` table; existing orders and data are untouched and count as UNPAID. Reference SQL is in `db/order-management.sql`.

Decision for you: this is a simulated gateway because no Razorpay / Stripe test key was available. It is a real payment flow in the sense of validation, statuses, history, retry and refund, but it is not a call to an external provider. If you want the real API, create a free Razorpay or Stripe test account and I can add an implementation of `PaymentGateway` with your test key; nothing else in the project changes.

Tests added: backend `PaymentValidatorTest` (6, executed here with the shim), `PaymentServiceTest` (13), `PaymentApiIntegrationTest` (9, real HTTP flow on H2); frontend `payment-validators.spec` (8, executed here), payment tests in `order-detail.component.spec` (10), `customer-detail.component.spec` (3), map and CSV additions. Everything except the shim runs is written but not yet executed.

Risks to check on the first run: the new `Payment` entity and the two new `SalesOrder` columns (Hibernate creates them on start-up), `PaymentServiceTest` (Mockito), and the order-detail payment specs.
