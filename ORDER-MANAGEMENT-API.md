# Order Management API
Base URL: `http://localhost:8080/api`

All amounts are decimal currency values (INR in the supplied UI). Tax is currently configured as 18% by default through `orders.tax-rate` in `application.properties`; set the value to the applicable tax rate (for example `0.05` for 5%). The existing Product model does not include a GST/tax category, so this is a project-level assumption, not product-specific tax calculation.

## Endpoints

### Create order
`POST /orders` — returns `201 Created`.

```json
{
  "customerId": 1,
  "items": [
    { "productId": 2, "quantity": 2 },
    { "productId": 3, "quantity": 1 }
  ]
}
```

Customer and products must exist; products must be active; quantities must be positive; stock must be sufficient. Repeated product IDs are consolidated. Stock deduction and order creation run in one transaction, with pessimistic product-row locks to prevent simultaneous overselling. Unit prices are snapshotted into OrderItem.

### List orders
`GET /orders`

### Order details and history
`GET /orders/{id}`

### Tax rate used by the server
`GET /orders/tax-rate` — returns `{ "taxRate": 0.18 }` (the configured `orders.tax-rate`). The Angular create-order page uses it so its preview matches the saved order.

### Update status
`PATCH /orders/{id}/status`

```json
{ "status": "PROCESSING", "note": "Packed for dispatch" }
```

Allowed values: `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`. A delivered or cancelled order is terminal. `status` is required and case-sensitive; `note` is optional (max 500 characters). Cancelling an order restores its item quantities to stock. New orders start at `PLACED`, and each status change is appended to `OrderStatusHistory`.

## Response shape
The create, list and detail endpoints return `orderId`, `customerId`, `customerName`, `orderDate`, `status`, `subtotal`, `taxAmount`, `grandTotal`, `items[]` and `statusHistory[]`. Each item includes product ID, SKU, name, quantity, snapshotted unit price and line total. Each history entry includes status, note and timestamp.

## Errors
Every error body is `{ "error": "<message>" }`.
- `400 Bad Request`: invalid/malformed request body, non-numeric id, zero/negative quantity, empty items, inactive product, insufficient stock, missing/invalid status, note too long, or a change to a delivered/cancelled order.
- `404 Not Found`: unknown customer, product or order.
- `409 Conflict`: the database was busy (lock timeout/deadlock — safe to retry), or a delete/update conflicts with existing data (for example deleting a product that is used by an order).


## Master data and dashboard endpoints (Work 1)

Base URL `http://localhost:8080/api`. All error bodies are `{ "error": "<message>" }`.

| Resource | Endpoints | Notes |
|---|---|---|
| Categories | `GET /categories`, `GET /categories/{id}`, `POST /categories`, `PUT /categories/{id}`, `DELETE /categories/{id}` | `categoryName` 2-100 chars and unique; `active` required. Delete is refused (409) while products use the category. |
| Products | `GET /products`, `GET /products?search=text`, `GET /products/{id}`, `POST /products`, `PUT /products/{id}`, `DELETE /products/{id}` | Body: `sku`, `productName`, `category: { categoryId }`, `unitPrice` (> 0, 2 decimals), `stockQuantity` (>= 0), `description`, `active`. Search matches name, SKU, description and category name (case-insensitive). 409 for a duplicate SKU or a product that is used by an order. |
| Customers | `GET /customers`, `GET /customers/{id}`, `POST /customers`, `PUT /customers/{id}`, `DELETE /customers/{id}` | `customerCode` (unique) and `fullName` (3-150) required; optional valid `email`; optional `phone` (7-20 digits, `+ - space`). 409 for a duplicate code or a customer that has orders. |
| Dashboard | `GET /dashboard` | Counts of customers, categories, products (and active), total stock units, orders, revenue (cancelled orders excluded), orders by status, low-stock products (<= `dashboard.low-stock-threshold`, default 5) and the 5 latest orders. |

Create calls return `201 Created`; unknown ids return `404`; validation failures return `400`.


## Payment endpoints (additional feature)

Test-mode payment: a simulated gateway behind the `PaymentGateway` interface, so no real money moves. To use Razorpay or Stripe, add another implementation of that interface with your test key and mark it `@Primary`.

| Method | Endpoint | Notes |
|---|---|---|
| POST | `/api/orders/{id}/payments` | Body: `{ "method": "UPI", "upiId": "success@upi" }`, `{ "method": "CARD", "cardNumber": "4111 1111 1111 1111", "cardHolder": "Asha Rao", "expiry": "12/30", "cvv": "123" }` or `{ "method": "COD" }`. Returns `201` with `{ paymentId, orderId, method, amount, status, reference, message, createdAt }`. |
| GET | `/api/orders/{id}/payments` | Payment history of the order (attempts, refunds). |

Order responses now also contain `paymentMethod` and `paymentStatus` (`UNPAID`, `PENDING`, `PAID`, `FAILED`, `REFUNDED`). Orders created before this feature count as `UNPAID`.

Rules: the amount is always the order's grand total. A declined payment is saved as `FAILED` and can be retried (`201`, status `FAILED`). Invalid input (bad card number, expired card, bad UPI id, unknown method) returns `400` and nothing is saved. A paid, refunded, cash-on-delivery or cancelled order cannot be paid again (`400`). Cash on delivery is `PENDING` and becomes `PAID` when the order is set to DELIVERED. Cancelling a `PAID` order sets `REFUNDED` and adds a refund record. Card numbers and CVV are validated and discarded, never stored or returned.

Test values: card `4111 1111 1111 1111` succeeds, `4000 0000 0000 0002` is declined, UPI `success@upi` succeeds, `fail@upi` is declined.
