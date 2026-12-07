# Screenshot guide (50 screenshots)

Save each screenshot into `submission/screenshots/` with EXACTLY the file name in the first column plus `.png` (for example `fig05.png`). Then run `python build_report.py` and the PDF fills itself with your real screenshots, in the right places, with the right captions.

Rules: take real screenshots of your own running project (Windows: Win+Shift+S). Keep the browser address bar visible on website screenshots (it proves routing). Use only dummy data. Never fake or edit a screenshot.

## Do it in this order (about 60 minutes)

1. Install: JDK 21, MySQL 8, Node 22, VS Code. In MySQL Workbench run `CREATE DATABASE ecommerce_management;`.
2. Open `backend/src/main/resources/application.properties` and check the MySQL password (or set the `DB_PASSWORD` environment variable).
3. Terminal 1: `cd backend` then `./mvnw spring-boot:run` (Windows: `mvnw.cmd spring-boot:run`). Wait for 'Started BackendApplication'. Take **fig02**.
4. Workbench: `SHOW TABLES;` take **fig03**. Then run `database/05-demo-data.sql` (File > Open SQL Script > run).
5. Terminal 2: `cd frontend`, `npm ci`, `npm start`. Take **fig04**. Open http://localhost:4200.
6. Take **fig01** (VS Code folders) and the code screenshots **fig38 to fig41** any time.
7. Follow the table below from fig05 downward. Create 2 or 3 orders first so the dashboard and history screens are not empty (Create order page), then continue. Payment screenshots (fig45 to fig48): use the test values in the table; they need no real card and no key.
8. Last: stop the backend for **fig33**, then run the tests for **fig42 to fig44**.

## Screenshot list

| File (.png) | Screen | What must be visible / how to take it | Rubric / work item |
|---|---|---|---|
| fig01 | Project folder structure in VS Code | VS Code Explorer with backend/ and frontend/ expanded: backend/src/main/java/com/ecommerce/backend (controller, service, entity, repository) and frontend/src/app visible. | Work 1 - setup |
| fig02 | Spring Boot backend started | Terminal after running ./mvnw spring-boot:run. Capture the lines 'Tomcat started on port 8080' and 'Started BackendApplication'. | Work 1 - setup |
| fig03 | MySQL database and tables | MySQL Workbench: run  USE ecommerce_management; SHOW TABLES;  The 6 tables must be listed (Category, Customer, Product, SalesOrder, OrderItem, OrderStatusHistory). | Work 1 - database |
| fig04 | Angular frontend started | Terminal after npm start showing 'Local: http://localhost:4200'. | Work 1 - Angular setup |
| fig05 | Dashboard summary | Browser at http://localhost:4200/ (address bar visible): summary cards, orders by status bars, low stock alert and recent orders. Do this AFTER loading demo data and placing 2-3 orders. | Work 1 - dashboard; Routing; Additional feature |
| fig06 | Category list | http://localhost:4200/categories with the 4 demo categories and View / Edit / Delete links. | Entity CRUD (Read); Work 3 |
| fig07 | Category form validation | http://localhost:4200/categories/new : leave the name empty and press Create category. The red message must be visible. | Validation at form level |
| fig08 | Category created | Create a category named 'Sports' (description optional). Screenshot the list after it returns, showing the new row. | Entity CRUD (Create) |
| fig09 | Category view page | Click View on Electronics: http://localhost:4200/categories/1 showing the products inside it. | Entity CRUD (Read); Work 3 (view) |
| fig10 | Category edit form | Click Edit on 'Sports': form pre-filled, address bar shows /categories/<id>/edit. Change the description and save, then capture the filled form BEFORE saving. | Entity CRUD (Update) |
| fig11 | Delete confirmation | Click Delete on 'Sports': capture the browser confirmation dialog 'Delete category ...?'. Press OK afterwards so the row disappears. | Entity CRUD (Delete) |
| fig12 | Product list | http://localhost:4200/products with prices, stock badges and status. | Entity CRUD (Read); Work 1/3 |
| fig13 | Product search | Type 'mouse' (or 'java') in the search box: the list shows only matching products. Address bar and search text visible. | Work 1 - product search |
| fig14 | Product form validation | http://localhost:4200/products/new : press Create with empty fields, or enter price 0 and stock -1. Red messages visible. | Validation at form level |
| fig15 | Product created | Add a product (SKU TEST-100, 'Phone Stand', category Electronics, price 299, stock 20). Capture the list showing it. | Entity CRUD (Create) |
| fig16 | Product view page | Click View on any product: /products/<id> with category, price, stock, Edit and Delete buttons. | Entity CRUD (Read); Work 3 (view) |
| fig17 | Customer directory | http://localhost:4200/customers with the demo customers and the search box. | Entity CRUD (Read); Work 3 - customer directory |
| fig18 | Customer form validation | http://localhost:4200/customers/new : type name 'Al', email 'abc', phone 'xyz' and press Create. Red messages visible. | Validation at form level |
| fig19 | Customer view with orders and Google Maps link | Open a customer who has at least one order: /customers/<id>. Show the orders list and the 'Open in Google Maps' link. | Entity CRUD (Read); Additional feature (Google Maps) |
| fig20 | Customer edit form | Click Edit on a customer: pre-filled form, address bar /customers/<id>/edit. | Entity CRUD (Update) |
| fig21 | Stock before placing an order | http://localhost:4200/products : note the stock of 'Wireless Mouse' (for example 40). | Work 2 - stock |
| fig22 | Create order form with items | http://localhost:4200/orders/new : choose a customer, add Wireless Mouse x2 and Mechanical Keyboard x1. Subtotal, tax and grand total must be visible before pressing Place order. | Work 4 - Create Order page; Work 2 - totals |
| fig23 | Order validation / insufficient stock | In Create order enter a quantity larger than the stock (e.g. 500) and press Add item. The red message must be visible. | Validation at form level; Work 2 - stock validation |
| fig24 | Order details page | After Place order the app opens /orders/<id>: customer, items, subtotal, tax, grand total, status PLACED. | Work 4 - Order Details page; Integration |
| fig25 | Stock after placing the order | Products list again: Wireless Mouse stock reduced by 2 (40 to 38). | Work 2 - stock deduction |
| fig26 | Update order status with a note | On the order details page choose Shipped, type a note such as 'Handed to courier' (before pressing Update status). | Work 4; Work 2 - status history |
| fig27 | Order status history page | Click 'View status history' : /orders/<id>/history shows PLACED and SHIPPED with notes and times. | Work 4 - Order Status History page; Routing |
| fig28 | Orders list | http://localhost:4200/orders with several orders, status badges, View links and the Export CSV button. | Work 4; Entity CRUD (Read) |
| fig29 | Cancelled order | Create one more order, change its status to Cancelled with a note. Capture the details page showing CANCELLED (the update panel disappears). | Entity CRUD (Delete/cancel); Work 2 |
| fig30 | Stock restored after cancellation | Products list: the stock of the cancelled order's products is back to the earlier value. | Work 2 - stock restore |
| fig31 | Print invoice preview | On an order details page press Print invoice. Capture the browser print preview (navigation and buttons hidden). | Additional feature |
| fig32 | Orders exported to CSV | Press Export CSV on the Orders page and open the downloaded orders.csv in Excel or Notepad. | Additional feature |
| fig33 | Backend-offline message | Stop the Spring Boot app (Ctrl+C), then open /orders or /products: the red 'Could not load ... backend is running' message. | Validation / error handling; Integration |
| fig45 | Payment panel on the order page | Open a freshly placed order (/orders/<id>): the Payment panel with status UNPAID, the method dropdown, the test-mode hint and the Pay button. Choose Card so the card fields are visible. | Additional feature (payment); Form validation |
| fig46 | Successful payment | Pay with UPI id success@upi (or card 4111 1111 1111 1111, holder Asha Rao, expiry 12/30, CVV 123). Capture the page after it: 'Payment successful. Reference ...', status PAID in the summary and the payment history line. | Additional feature (payment) |
| fig47 | Declined payment and payment validation | On another unpaid order pay with card 4000 0000 0000 0002 (valid form): the red 'Card declined (test card). You can try again.' message and the FAILED history line. Optionally take one more with a wrong card number to show the red field message. | Additional feature (payment); Validation |
| fig48 | Refund after cancelling a paid order | Cancel a PAID order (status Cancelled): the summary shows payment REFUNDED and the history shows PAID then REFUNDED. | Additional feature (payment); Work 2 |
| fig49 | Embedded Google Map on the customer page | Open a customer with a shipping address (/customers/<id>): the 'Shipping location (Google Maps)' panel with the map loaded (needs internet). | Additional feature (Google Maps) |
| fig50 | Payment rows in MySQL | Workbench: SELECT orderId, paymentMethod, paymentStatus FROM SalesOrder;  and  SELECT * FROM Payment;  The payments you made must appear (no card number or CVV column exists). | Integration; Additional feature (payment) |
| fig34 | Browser Network tab, POST /api/orders returns 201 | Open DevTools (F12) > Network, place an order, click the 'orders' request: Status 201 and the response JSON. | Front-end to back-end integration |
| fig35 | Postman API test | Postman: GET http://localhost:8080/api/products?search=mouse (Status 200) OR POST /api/customers with a bad email (Status 400 with the error message). | Integration; Validation (server side) |
| fig36 | SalesOrder rows in MySQL | Workbench: SELECT * FROM SalesOrder;  The order you created in the browser must be there. | Integration; Work 2 |
| fig37 | OrderItem and OrderStatusHistory rows in MySQL | Workbench: SELECT * FROM OrderItem; and SELECT * FROM OrderStatusHistory; (two result tabs or two screenshots joined). | Integration; Work 2 |
| fig38 | Entity with validation annotations | VS Code: backend/.../entity/Product.java (or Customer.java) showing @NotBlank, @Size, @DecimalMin. | Validation; Entity implemented |
| fig39 | Order creation service (transaction, stock, totals) | VS Code: backend/.../service/OrderService.java, the create() method. | Work 2 - Order backend |
| fig40 | Angular routing configuration | VS Code: frontend/src/app/app.routes.ts (all routes visible). | Routing used |
| fig41 | Angular service calling the backend | VS Code: frontend/src/app/orders/order.service.ts or services/product.ts (HttpClient calls). | Front-end to back-end integration |
| fig42 | Backend tests result | Terminal in backend/: ./mvnw clean test. Capture 'Tests run: 82, Failures: 0' and BUILD SUCCESS. | Testing |
| fig43 | Frontend tests result | Terminal in frontend/: npm test. Capture the pass summary. | Testing |
| fig44 | Frontend production build | Terminal in frontend/: npm run build. Capture the successful build output. | Testing |

## Rubric coverage check

| Rubric item (marks) | Screenshots that prove it |
|---|---|
| 1. All entities implemented with CRUD (10) | fig06-fig11 (Category), fig12-fig16 (Product), fig17-fig20 (Customer), fig22-fig30 (Orders), fig36-fig37 (database) |
| 2. Validation at form level (5) | fig07, fig14, fig18, fig23, fig33 |
| 3. Angular to back-end integration (5) | fig34, fig35, fig24, fig36, fig37, fig41 |
| 4. Routing used (5) | address bar in every website screenshot, fig27 (/orders/id/history), fig40 |
| 5. Additional features (5) | fig45-fig48 and fig50 (payment: UPI, card, cash on delivery, decline, refund, payment history), fig49 and fig19 (Google Maps embed and link), fig05 (dashboard, low stock, revenue chart), fig31 (print invoice), fig32 (CSV export) |
