# Work distribution (Work 1 to 4 and Common Work)

| Work | Scope | Where in the project |
|---|---|---|
| Work 1 Project Setup and Backend | Angular, Spring Boot, MySQL setup; database; Product, Category, Customer CRUD; Angular to backend connection; dashboard summary; product search | `backend/.../entity/{Product,Category,Customer}.java`, `controller/`, `service/`, `repository/`, `DashboardController`, `application.properties`; `frontend/src/app/services/`, `dashboard/`, `app.routes.ts`, `validators.ts` |
| Work 2 Order Backend | SalesOrder, OrderItem entities; repositories, services, controllers; multi-product orders; line total, tax, order total; stock validation; status history | `backend/.../entity/{SalesOrder,OrderItem,OrderStatusHistory}.java`, `service/{OrderService,OrderCalculator,OrderStatusRules}.java`, `controller/OrderController.java`, `db/order-management.sql` |
| Work 3 Catalogue and Customer Frontend | Category, Product, Customer screens; customer directory; create, edit, view, delete | `frontend/src/app/categories/`, `products/`, `customers/` |
| Work 4 Order Frontend and Integration | Create Order, Order Details, Order Status History pages; connect to order APIs; test the whole workflow | `frontend/src/app/orders/` (create, list, detail, history), `order.service.ts`; `TEST-EXECUTION-STEPS.md` |
| Common Work | Report, documentation, screenshots, integration and testing, final submission | `submission/` (report + source PDF generators), `README.md`, `ORDER-MANAGEMENT-API.md`, `SCREENSHOT-GUIDE.md`, `project-test-evidence/`, tests in `backend/src/test` and `frontend/src` |

## Rubric coverage
| Rubric item (marks) | Implemented by |
|---|---|
| All entities with CRUD (10) | Category, Product, Customer screens + REST; Orders create/read/status/cancel |
| Validation at form level (5) | `validators.ts` on every form + server Bean Validation |
| Angular to back-end integration (5) | HttpClient services to the Spring Boot API, data in MySQL |
| Routing (5) | 18 Angular routes with `:id` parameters |
| Additional features (5) | Dashboard chart, low-stock alert, product search, CSV export, printable invoice, Google Maps link |
