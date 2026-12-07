# API Test Results

> **Status: NO API TEST HAS BEEN EXECUTED.** The authoring environment had no MySQL server, no Maven repository access and no network, so the Spring Boot backend could not even be built or started. Every row below is therefore **BLOCKED**. Nothing here is a recorded result; the "Expected" column is what the prepared tests assert.

Where the tests live: `backend/src/test/java/com/ecommerce/backend/controller/OrderApiIntegrationTest.java` (real Spring context + real SQL on in-memory H2, run by `mvn clean test`), `postman/E-Commerce-Order-Management.postman_collection.json` (26 requests with assertions) and `scripts/api-tests.sh` (curl run against the TEST MySQL database, writes `project-test-evidence/logs/api-tests-transcript.txt`).

| ID | Test case | Request | Expected result | Actual result | Status | Evidence |
|---|---|---|---|---|---|---|
| API-01 | Valid order, 2 products | `POST /api/orders` | 201; status PLACED; subtotal 249.99, tax 45.00, total 294.99; stock 10→8 and 5→4; 1 SalesOrder, 2 OrderItem, 1 OrderStatusHistory rows | Not executed | BLOCKED | Prepared in `OrderApiIntegrationTest.createOrder_returns201_calculatesTotals_deductsStock_savesRows` |
| API-02 | Duplicate product IDs | `POST /api/orders (same productId twice)` | 201; merged into ONE item; stock reduced by the sum | Not executed | BLOCKED | Prepared in `duplicateProductIds_areMergedIntoSingleItem` |
| API-03 | Missing customer | `POST /api/orders (no customerId)` | 400 {"error":…} | Not executed | BLOCKED | Prepared in `invalidRequests_return400_andChangeNothing` |
| API-04 | Invalid customer ID | `POST /api/orders (customerId 999999)` | 404; no rows written; stock unchanged | Not executed | BLOCKED | Prepared in `invalidCustomerAndProduct_return404_andChangeNothing` |
| API-05 | Invalid product ID | `POST /api/orders (productId 999999)` | 404; no rows written | Not executed | BLOCKED | Prepared in `invalidCustomerAndProduct_return404_andChangeNothing` |
| API-06 | Zero quantity | `POST /api/orders` | 400 | Not executed | BLOCKED | Prepared in `invalidRequests_return400_andChangeNothing` |
| API-07 | Negative quantity | `POST /api/orders` | 400 | Not executed | BLOCKED | Prepared in `invalidRequests_return400_andChangeNothing` |
| API-08 | Empty items / missing items / null item | `POST /api/orders` | 400 each | Not executed | BLOCKED | Prepared in `invalidRequests_return400_andChangeNothing` |
| API-09 | Malformed JSON | `POST /api/orders` | 400 {"error":…} | Not executed | BLOCKED | Prepared in `invalidRequests_return400_andChangeNothing` |
| API-10 | Insufficient stock | `POST /api/orders` | 400 "Insufficient stock…"; stock unchanged | Not executed | BLOCKED | Prepared in `insufficientStock_returns400_andStockUnchanged` |
| API-11 | Inactive product | `POST /api/orders` | 400 "…inactive…"; stock unchanged | Not executed | BLOCKED | Prepared in `inactiveProduct_returns400` |
| API-12 | Failure on 2nd product rolls back 1st | `POST /api/orders` | 400; first product's stock unchanged; no SalesOrder/OrderItem/History rows | Not executed | BLOCKED | Prepared in `failureOnSecondProduct_rollsBackStockDeductionOfFirst_andSavesNoOrder` |
| API-13 | List all orders | `GET /api/orders` | 200; contains created order | Not executed | BLOCKED | Prepared in `getAllAndGetById_returnTheCreatedOrder` |
| API-14 | Order by ID | `GET /api/orders/{id}` | 200; customer, items, totals, statusHistory | Not executed | BLOCKED | Prepared in `getAllAndGetById_returnTheCreatedOrder` |
| API-15 | Unknown order ID | `GET /api/orders/99999999` | 404 | Not executed | BLOCKED | Prepared in `unknownOrderId_returns404_andNonNumericId_returns400` |
| API-16 | Non-numeric order ID | `GET /api/orders/abc` | 400 {"error":…} | Not executed | BLOCKED | Prepared in `unknownOrderId_returns404_andNonNumericId_returns400` |
| API-17 | Tax rate | `GET /api/orders/tax-rate` | 200 {"taxRate":0.18} | Not executed | BLOCKED | Prepared in `taxRateEndpoint_returnsConfiguredRate` |
| API-18 | Valid status update + history + note | `PATCH /api/orders/{id}/status` | 200; new status; history row added with note | Not executed | BLOCKED | Prepared in `validStatusUpdate_changesStatus_andAppendsHistoryWithNote` |
| API-19 | Invalid / null / missing status, note > 500, unknown order | `PATCH /api/orders/{id}/status` | 400, 400 (was 500), 400, 400; 404 for unknown order; status unchanged | Not executed | BLOCKED | Prepared in `invalidStatusNullStatusAndUnknownOrder_areRejected` |
| API-20 | Cancellation restores stock once | `PATCH …/status CANCELLED (twice)` | 200 then 400; stock back to original, not doubled | Not executed | BLOCKED | Prepared in `cancellation_restoresStock_once_andCancelledOrderCannotChange` |
| API-21 | Update a delivered order | `PATCH …/status` | 400; stock unchanged | Not executed | BLOCKED | Prepared in `deliveredOrderCannotBeChanged` |
| API-22 | Two simultaneous orders for the last unit | `POST /api/orders ×2 in parallel` | exactly one 201 and one 400; stock 0 | Not executed | BLOCKED | Prepared in `twoSimultaneousOrdersForTheLastUnit_exactlyOneSucceeds` |
| API-23 | Existing Customer API used by orders | `GET /api/customers` | 200 list (Postman/curl only) | Not executed | BLOCKED | Prepared in `— (Postman: GET customers; scripts/api-tests.sh)` |
| API-24 | Existing Product API used by orders | `GET /api/products` | 200 list incl. `active`, `stockQuantity`, `unitPrice` (Postman/curl only) | Not executed | BLOCKED | Prepared in `— (Postman: GET products; scripts/api-tests.sh)` |

## How to obtain real results
1. Follow `TEST-EXECUTION-STEPS.md` sections 2–5.
2. Replace the *Actual result* and *Status* columns from the Postman runner export / `api-tests-transcript.txt` / `mvn` surefire report, and add the screenshot filenames from `project-test-evidence/screenshots/04-api-testing/` to *Evidence*.

## Static checks that WERE executed on the API test assets
- `postman/…collection.json` parses as JSON; all 26 request bodies parse as JSON after variable substitution (run with Python `json`).
- `scripts/api-tests.sh` passes `bash -n` (syntax only).
