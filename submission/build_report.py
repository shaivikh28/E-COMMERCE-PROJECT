"""
Builds E-Commerce_Management_Project_Report.pdf (lab submission report).
Usage:  pip install reportlab   then   python build_report.py
Put your REAL screenshots in submission/screenshots/ named fig1.png, fig2.png, fig3a.png ... (see FIGS below).
Any figure without a file is drawn as an empty frame saying what to capture.
Also fill the TEST RESULTS in the RESULTS dict (Pass/Fail) after you run the tests.
"""
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import cm
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, Table, TableStyle,
                                Flowable, KeepTogether, PageBreak, ListFlowable, ListItem, Image)
from reportlab.lib.utils import ImageReader

HERE = os.path.dirname(os.path.abspath(__file__))
SHOT_DIR = os.path.join(HERE, "screenshots")
OUT = os.path.join(HERE, "E-Commerce_Management_Project_Report.pdf")
BLUE = colors.HexColor("#0d3b8e"); LIGHT = colors.HexColor("#eef3fb")

# ---- student details (edit if needed) -------------------------------------------------
STUDENT = "Tanmayi Vasista G"; USN = "1BM25CD114"
TITLE = "E-Commerce Management System (Order Management Module)"
COURSE = "Skill Lab, Batch 3"; DATE = "03-12-2026"

# ---- test results: change "" to "Pass" or "Fail" after you actually run each test --------
RESULTS = {f"T{i}": "" for i in range(1, 27)}

from figures import FIGS

def S(name, **kw):
    base = dict(fontName="Helvetica", fontSize=10, leading=14, textColor=colors.HexColor("#222222"))
    base.update(kw); return ParagraphStyle(name, **base)
body = S("body", spaceAfter=6)
h1 = S("h1", fontName="Helvetica-Bold", fontSize=15, leading=19, textColor=BLUE, spaceBefore=10, spaceAfter=8)
h2 = S("h2", fontName="Helvetica-Bold", fontSize=11.5, leading=15, textColor=colors.HexColor("#1a6fd4"), spaceBefore=8, spaceAfter=4)
cap = S("cap", fontName="Helvetica-BoldOblique", fontSize=9, textColor=colors.HexColor("#222222"), spaceBefore=3, spaceAfter=10)
cell = S("cell", fontSize=9, leading=12)
cellb = S("cellb", fontName="Helvetica-Bold", fontSize=9, leading=12, textColor=colors.white)
title = S("title", fontName="Helvetica-Bold", fontSize=22, leading=26, textColor=BLUE)
code = S("code", fontName="Courier", fontSize=8.5, leading=11)

def P(t, st=body): return Paragraph(t, st)
def bullets(items): return ListFlowable([ListItem(P(i), leftIndent=14) for i in items], bulletType="bullet", start="•", leftIndent=14)
def table(rows, widths, header=True):
    data = [[Paragraph(str(c), cellb if (header and r == 0) else cell) for c in row] for r, row in enumerate(rows)]
    t = Table(data, colWidths=widths, repeatRows=1 if header else 0)
    st = [("GRID", (0,0), (-1,-1), 0.5, colors.HexColor("#c8d1e0")), ("VALIGN", (0,0), (-1,-1), "TOP"),
          ("LEFTPADDING", (0,0), (-1,-1), 5), ("RIGHTPADDING", (0,0), (-1,-1), 5), ("TOPPADDING", (0,0), (-1,-1), 4), ("BOTTOMPADDING", (0,0), (-1,-1), 4)]
    if header: st.append(("BACKGROUND", (0,0), (-1,0), BLUE))
    t.setStyle(TableStyle(st)); return t

class Shot(Flowable):
    """Real screenshot if screenshots/<id>.png|jpg exists, else an empty labelled frame."""
    def __init__(self, fid, width=15.5*cm):
        super().__init__(); self.fid = fid; self.w = width; self.path = None
        for ext in ("png", "jpg", "jpeg"):
            p = os.path.join(SHOT_DIR, f"{fid}.{ext}")
            if os.path.exists(p): self.path = p
        if self.path:
            iw, ih = ImageReader(self.path).getSize(); self.h = min(self.w * ih / iw, 12.5*cm)
            self.w = self.h * iw / ih if self.h == 12.5*cm else self.w
        else: self.h = 4.4*cm
    def wrap(self, aw, ah): return self.w, self.h
    def draw(self):
        c = self.canv
        if self.path:
            c.drawImage(self.path, 0, 0, self.w, self.h); c.setStrokeColor(colors.HexColor("#bbbbbb")); c.rect(0, 0, self.w, self.h)
        else:
            c.setStrokeColor(colors.HexColor("#999999")); c.setDash(4, 3); c.rect(0, 0, self.w, self.h); c.setDash()
            c.setFillColor(colors.HexColor("#888888")); c.setFont("Helvetica-Bold", 10)
            c.drawCentredString(self.w/2, self.h/2 + 8, "[ INSERT SCREENSHOT HERE ]")
            c.setFont("Helvetica", 8.5); c.drawCentredString(self.w/2, self.h/2 - 8, "Capture: " + FIGS[self.fid][1][:95])

def fig(fid): return KeepTogether([Shot(fid), P(FIGS[fid][0], cap)])

class Diagram(Flowable):
    def __init__(self, kind): super().__init__(); self.kind = kind; self.w = 16*cm; self.h = 9.5*cm if kind == "er" else 3.4*cm
    def wrap(self, aw, ah): return self.w, self.h
    def box(self, x, y, w, h, head, lines, col):
        c = self.canv; c.setStrokeColor(col); c.setFillColor(colors.HexColor("#f3f7ff")); c.setLineWidth(1.2); c.rect(x, y, w, h, fill=1)
        c.setFillColor(col); c.rect(x, y+h-0.55*cm, w, 0.55*cm, fill=1); c.setFillColor(colors.white); c.setFont("Helvetica-Bold", 8.5); c.drawCentredString(x+w/2, y+h-0.4*cm, head)
        c.setFillColor(colors.black); c.setFont("Helvetica", 7.2)
        for i, l in enumerate(lines): c.drawString(x+0.2*cm, y+h-0.95*cm-i*0.36*cm, l)
    def line(self, x1, y1, x2, y2, label=None):
        c = self.canv; c.setStrokeColor(colors.HexColor("#555555")); c.setLineWidth(1); c.line(x1, y1, x2, y2)
        if label: c.setFont("Helvetica", 7); c.setFillColor(colors.HexColor("#333333")); c.drawCentredString((x1+x2)/2, (y1+y2)/2+0.12*cm, label)
    def draw(self):
        c = self.canv
        if self.kind == "er":
            B = colors.HexColor("#0d3b8e"); G = colors.HexColor("#1f7a3d"); O = colors.HexColor("#b45f06")
            self.box(0, 6.5*cm, 3.6*cm, 2.9*cm, "Customer", ["customerId (PK)", "customerCode", "fullName, email", "phone", "billing/shippingAddress"], B)
            self.box(6.2*cm, 6.5*cm, 3.8*cm, 2.9*cm, "SalesOrder", ["orderId (PK)", "customerId (FK)", "subtotal, taxAmount", "grandTotal, status", "orderDate"], G)
            self.box(12.4*cm, 6.5*cm, 3.6*cm, 2.9*cm, "OrderStatusHistory", ["historyId (PK)", "orderId (FK)", "status, note", "changedAt"], O)
            self.box(6.2*cm, 3.4*cm, 3.8*cm, 2.4*cm, "OrderItem", ["orderItemId (PK)", "orderId (FK), productId (FK)", "quantity, unitPrice", "lineTotal"], G)
            self.box(6.2*cm, 0, 3.8*cm, 2.6*cm, "Product", ["productId (PK)", "sku, productName", "categoryId (FK)", "unitPrice, stockQuantity, active"], B)
            self.box(12.4*cm, 0.5*cm, 3.6*cm, 1.6*cm, "Category", ["categoryId (PK)", "categoryName, active"], B)
            self.line(3.6*cm, 7.9*cm, 6.2*cm, 7.9*cm, "1 : N"); self.line(10*cm, 7.9*cm, 12.4*cm, 7.9*cm, "1 : N")
            self.line(8.1*cm, 6.5*cm, 8.1*cm, 5.8*cm, "1 : N"); self.line(8.1*cm, 3.4*cm, 8.1*cm, 2.6*cm, "N : 1")
            self.line(10*cm, 1.3*cm, 12.4*cm, 1.3*cm, "N : 1")
            self.box(12.4*cm, 3.4*cm, 3.6*cm, 2.4*cm, "Payment", ["paymentId (PK)", "orderId (FK)", "paymentMethod, amount", "paymentStatus, reference"], O)
            self.line(10*cm, 6.8*cm, 11.2*cm, 6.8*cm); self.line(11.2*cm, 6.8*cm, 11.2*cm, 4.6*cm); self.line(11.2*cm, 4.6*cm, 12.4*cm, 4.6*cm, "1 : N")
        else:
            def node(x, w, t1, t2, col):
                c.setStrokeColor(col); c.setFillColor(colors.HexColor("#f7f9fd")); c.roundRect(x, 0.5*cm, w, 2.3*cm, 6, fill=1)
                c.setFillColor(colors.black); c.setFont("Helvetica-Bold", 9); c.drawCentredString(x+w/2, 2.1*cm, t1); c.setFont("Helvetica", 7.5)
                for i, t in enumerate(t2.split("|")): c.drawCentredString(x+w/2, 1.6*cm-i*0.36*cm, t)
            node(0, 4.2*cm, "Angular frontend", "pages, forms, validation|localhost:4200", colors.HexColor("#1a6fd4"))
            node(5.9*cm, 4.4*cm, "Spring Boot REST API", "controller, service, JPA|localhost:8080", colors.HexColor("#b45f06"))
            node(12*cm, 4*cm, "MySQL database", "ecommerce_management|tables (Hibernate)", colors.HexColor("#1f7a3d"))
            for x1, x2, l in ((4.2*cm, 5.9*cm, "HTTP / JSON"), (10.3*cm, 12*cm, "JDBC")):
                c.setStrokeColor(colors.HexColor("#555555")); c.line(x1, 1.9*cm, x2, 1.9*cm); c.line(x2, 1.9*cm, x2-0.2*cm, 2.0*cm); c.line(x2, 1.9*cm, x2-0.2*cm, 1.8*cm)
                c.line(x2, 1.2*cm, x1, 1.2*cm); c.line(x1, 1.2*cm, x1+0.2*cm, 1.3*cm); c.line(x1, 1.2*cm, x1+0.2*cm, 1.1*cm)
                c.setFont("Helvetica", 7); c.drawCentredString((x1+x2)/2, 2.05*cm, l)

def footer(c, d):
    c.saveState(); c.setFont("Helvetica", 8); c.setFillColor(colors.HexColor("#777777"))
    c.drawCentredString(A4[0]/2, 1.1*cm, f"E-Commerce Management System | Lab Project | Page {d.page}"); c.restoreState()

def res(k): return RESULTS[k] or "<i><font color='#999999'>Run the test, then enter Pass / Fail</font></i>"


def group(ids): return [fig(i) for i in ids]
def sec(title, ids, text): return [P(title, h2)] + group(ids) + [P(text)]

story = []
story += [P("STUDENT PROJECT SUBMISSION", S("k", fontName="Helvetica-Bold", fontSize=9, textColor=colors.HexColor("#777777"))),
          P("E-Commerce Management System", title), P("Full Stack Java Project: Angular + Spring Boot + MySQL", S("sub", fontSize=12, textColor=colors.HexColor("#555555"), spaceAfter=10))]
story += [P("1. Student and Project Details", h1), table([["Student Name", STUDENT], ["Student ID / Register Number", USN], ["Project Title", "E-Commerce Management System"], ["Course / Lab / Batch", COURSE], ["Submission Date", DATE], ["Demo Link / GitHub", "______________________________ (paste your link here)"]], [6*cm, 10.5*cm], header=False)]

story += [P("2. Problem Statement and Proposed Solution", h1), P("Problem statement", h2),
 P("Small shops and college clubs that sell products often record customers, products and orders in notebooks, chats or spreadsheets. The seller then does not know how many units are really left, an item is sold twice when stock is already zero, totals and tax are calculated by hand with mistakes, and nobody can see which orders are pending, shipped or cancelled."),
 P("The users are the shop staff or admin, who need one place to manage categories, products and customers, create orders and track every order until delivery. A web application removes manual counting, checks stock before an order is accepted, calculates the amounts automatically and keeps a history of every status change."),
 P("Proposed solution", h2),
 P("The E-Commerce Management System is an Angular single-page application connected to a Spring Boot REST backend and a MySQL database. Categories, products and customers are managed with full create, view, edit and delete screens. An order is created for one customer with one or more products; the server checks the customer and products, the active flag and the stock, then saves the order, deducts the stock and calculates line totals, tax and grand total in one database transaction. Every status change is stored in a history table, and cancelling an order restores the stock. The customer can then pay the order from its page, and every payment attempt is stored in a payment table."),
 bullets(["<b>Project objective and scope:</b> a working full-stack application with CRUD for Category, Product and Customer, an Order module (create, details, status history), a dashboard summary and product search, with validation on forms and on the server.",
          "<b>Target users and key needs:</b> staff need fast data entry, correct totals and stock, and a clear status history for each order.",
          "<b>Main features or modules:</b> Dashboard; Categories; Products with search; Customer directory; Orders (list, create, details, status history, cancel); additional features (test-mode payment with UPI, card and cash on delivery, refund on cancellation and payment history; embedded Google Map for the shipping address; low-stock alert, revenue and status chart, CSV export, printable invoice).",
          "<b>Expected result and verification:</b> everything entered in the browser is saved in MySQL, and the dashboard, lists and order pages show the stored data. This is verified with the test cases in Section 9 and the screenshots in Section 7."]),
 P("<b>Assumptions and limitations:</b> there is no login. Payment runs in test mode with a simulated gateway behind a PaymentGateway interface, so no real money moves and no card data is stored; a real provider such as Razorpay or Stripe can be plugged in with a test key. The Google map works without a key and uses the official Maps Embed API when a key is set in config.ts. The tax rate is a configurable assumption (18 percent, property <font name='Courier'>orders.tax-rate</font>). DELIVERED and CANCELLED orders cannot be changed again.")]

story += [P("3. Webpage Design and Frontend Implementation", h1),
 P("The interface is an Angular single-page application with a top navigation bar (Dashboard, Catalogue, Categories, Products, Customers, Orders, New order). Every screen is a standalone Angular component reached through the Angular Router. Only technologies actually used are listed."),
 table([["Technology", "How it is used in this project"],
  ["HTML", "Angular templates (inside the component files) contain all page structure: tables, forms, dropdowns, buttons and navigation links."],
  ["CSS", "styles.css gives the theme, cards, tables, coloured status badges, form panels, dashboard cards and bars, print styles for the invoice, and a mobile layout using media queries (flexbox and grid)."],
  ["TypeScript", "Component logic, form validation (validators.ts), order calculation (order-calc.ts), CSV export (csv.ts) and typed models for every entity."],
  ["Angular 22", "Standalone components; Angular Router with route parameters (:id) for 18 routes; FormsModule (ngModel) for forms; HttpClient services for every REST call."]], [3.2*cm, 13.3*cm]),
 P("Routing", h2),
 table([["Route", "Page"],
  ["/", "Dashboard summary"], ["/catalogue", "Read-only catalogue with search"],
  ["/categories, /categories/new, /categories/:id, /categories/:id/edit", "Category list, create, view, edit"],
  ["/products, /products/new, /products/:id, /products/:id/edit", "Product list with search, create, view, edit"],
  ["/customers, /customers/new, /customers/:id, /customers/:id/edit", "Customer directory, create, view, edit"],
  ["/orders, /orders/new, /orders/:id, /orders/:id/history", "Order list, create order, order details, order status history"]], [8*cm, 8.5*cm]),
 P("Key pages and behaviour", h2),
 bullets(["<b>Dashboard:</b> cards for customers, categories, products, stock units, orders and revenue; orders-by-status bars; low-stock alert; five recent orders.",
  "<b>Category, Product and Customer screens:</b> a list with search, a form used for both create and edit (pre-filled in edit mode), a view page, and Delete with a confirmation dialog. The product list searches through the backend (name, SKU, description, category) and has a category filter.",
  "<b>Create order:</b> customer and product dropdowns loaded from the database (only active products with stock); quantity; Add item / Remove; live subtotal, tax and grand total; Place order opens the new order.",
  "<b>Order details and status history:</b> customer, items, totals, payment status, status update with note (hidden once DELIVERED or CANCELLED) and a separate Order Status History page with a timeline.",
  "<b>Payment (additional feature):</b> a Payment panel on the order page with UPI, card and cash on delivery. The form validates the UPI id, card number (Luhn check), holder, expiry (MM/YY, not expired) and CVV before sending. Result messages: success with a reference, declined with the reason and a retry, or cash on delivery pending. Payment history is listed; the orders list shows a payment badge.",
  "<b>Customer page with Google Maps:</b> the shipping address is shown on an embedded Google Map and as an Open in Google Maps link.",
  "<b>Validation (form level):</b> required fields, length limits, valid email and phone, SKU and code format, price greater than 0 with 2 decimals, stock a whole number 0 or more, quantity at least 1 and not above stock. Red messages appear under each field before anything is sent; the server repeats the same rules and its messages are also shown (duplicate SKU, insufficient stock, and so on).",
  "<b>Responsive layout:</b> grid and flex with media queries stack forms and panels on phones; the menu wraps."])]

story += [P("4. Entities, Tables, and CRUD Operations", h1),
 P("The database has seven tables. Category, Product and Customer hold master data; SalesOrder, OrderItem, OrderStatusHistory and Payment store orders and their payments. All entities are implemented with their repositories, services and controllers, and each has screens in the Angular application."),
 table([["Entity", "Fields", "Create", "Read / List", "Update", "Delete"],
  ["Category", "categoryId (PK), categoryName (unique), description, active", "Category form", "Category list and view; Dashboard", "Edit form (PUT)", "Delete + confirm (409 if used by products)"],
  ["Product", "productId (PK), sku (unique), productName, categoryId (FK), unitPrice, stockQuantity, description, active", "Product form", "Product list with search, view page", "Edit form (PUT)", "Delete + confirm (409 if used by an order)"],
  ["Customer", "customerId (PK), customerCode (unique), fullName, email, phone, billingAddress, shippingAddress", "Customer form", "Customer directory and view page", "Edit form (PUT)", "Delete + confirm (409 if the customer has orders)"],
  ["SalesOrder", "orderId (PK), customerId (FK), orderDate, status, subtotal, taxAmount, grandTotal, paymentMethod, paymentStatus", "Create order page (POST)", "Order list, details, status history", "Status update with note (PATCH)", "Cancel order (status CANCELLED, stock restored)"],
  ["OrderItem", "orderItemId (PK), orderId (FK), productId (FK), quantity, unitPrice, lineTotal", "Saved with the order", "Order details", "Not edited separately", "Removed only with the order"],
  ["OrderStatusHistory", "historyId (PK), orderId (FK), status, note, changedAt", "Added on every status change", "Order Status History page", "Not edited (audit trail)", "Not deleted"],
  ["Payment", "paymentId (PK), orderId (FK), paymentMethod, amount, paymentStatus, paymentReference, gatewayMessage, createdAt", "Pay form (POST /api/orders/:id/payments)", "Payment panel history (GET)", "Changes by new records: FAILED, PAID, REFUNDED", "Not deleted (audit trail)"]],
  [2.2*cm, 4.4*cm, 2.2*cm, 2.8*cm, 2.4*cm, 2.5*cm]),
 P("CRUD flow for the Order entity", h2),
 bullets(["<b>Create:</b> POST /api/orders validates customer, products, active flag and stock, locks the product rows, saves SalesOrder, OrderItem and the first history row (PLACED), deducts stock and returns the order (201).",
  "<b>Read:</b> GET /api/orders (newest first) and GET /api/orders/:id (items and history).",
  "<b>Update:</b> PATCH /api/orders/:id/status with PROCESSING, SHIPPED, DELIVERED or CANCELLED and an optional note; a history row is added.",
  "<b>Delete / Cancel:</b> orders are cancelled, not erased: status CANCELLED restores the stock of every item."]),
 P("Entity relationship", h2),
 P("One customer has many orders; one order has many items, many status-history rows and many payment attempts; one category has many products; one product appears in many order items (all one-to-many). Foreign keys enforce these links in MySQL."),
 Diagram("er"), P("Figure: ER diagram of the E-Commerce database", cap)]

story += [P("5. Frontend, Backend, Database, and Connectivity", h1),
 P("Data flows from the Angular UI to the Spring Boot REST API, which reads and writes MySQL through JPA/Hibernate, and back again."),
 Diagram("arch"), P("Figure: Application architecture and data flow", cap),
 table([["Layer", "What is used in this project"],
  ["Frontend", "Angular 22 standalone components, TypeScript and CSS at http://localhost:4200 (pages in src/app/ with folders dashboard, categories, products, customers, orders)."],
  ["Connectivity / API layer", "Angular HttpClient services (CategoryService, ProductService, CustomerService, OrderService, DashboardService). JSON in and out; errors are caught and the server's message is shown. CORS allows http://localhost:4200."],
  ["Backend", "Spring Boot (Java 21): REST controllers, @Transactional services (stock, totals, status rules, dashboard), Spring Data JPA repositories, Bean Validation (@Valid) and a central exception handler returning {\"error\": \"...\"} with 400, 404 or 409, and a payment module (PaymentService with a simulated PaymentGateway). Runs at http://localhost:8080."],
  ["Database / tables", "MySQL 8 database ecommerce_management. Hibernate creates the tables from the entities; reference SQL is in backend/src/main/resources/db/order-management.sql and database/. Pessimistic row locks stop two orders buying the same last item."],
  ["Testing / development tools", "VS Code, JDK 21, Maven wrapper, Node.js and npm, MySQL Workbench, browser developer tools (Network tab) and Postman."]], [4*cm, 12.5*cm])]

story += [P("6. REST API and Database Used", h1),
 P("The backend is a real Spring Boot REST API with a MySQL database. URL, user and password are set in application.properties (or the DB_URL, DB_USERNAME and DB_PASSWORD environment variables)."),
 bullets(["<b>Start commands and base URLs:</b> backend <font name='Courier'>./mvnw spring-boot:run</font> (http://localhost:8080); frontend <font name='Courier'>npm start</font> (http://localhost:4200)."]),
 table([["Operation", "Method", "Endpoint"],
  ["List / read", "GET", "/api/categories, /api/products (optional ?search=), /api/customers, /api/orders, /api/orders/{id}, /api/orders/tax-rate, /api/dashboard, and /{id} for each master entity"],
  ["Create", "POST", "/api/categories, /api/products, /api/customers, /api/orders"],
  ["Update", "PUT / PATCH", "PUT /api/categories/{id}, /api/products/{id}, /api/customers/{id}; PATCH /api/orders/{id}/status"],
  ["Payment", "POST / GET", "POST /api/orders/{id}/payments (UPI, CARD or COD); GET /api/orders/{id}/payments (history)"],
  ["Delete", "DELETE", "/api/categories/{id}, /api/products/{id}, /api/customers/{id}"]], [3*cm, 2.6*cm, 10.9*cm]),
 P("<b>How the Angular frontend uses the responses:</b> after a GET, the JSON is stored in a component property and rendered with *ngFor. After a POST, PUT or PATCH succeeds, the app returns to the list or opens the order page; on an error it shows the message from the server."),
 P("<b>Limitation:</b> no authentication and no real payment gateway.")]

story += [PageBreak(), P("7. Screenshots: Step-by-Step Evidence", h1),
 P("All screenshots below are captured from the working project running locally (Angular at localhost:4200, Spring Boot at localhost:8080, MySQL). The app uses dummy data only and has no passwords or tokens. The browser address bar is visible to show routing.")]
story += sec("Screenshot 1 - Project setup and run", ["fig01","fig02","fig03","fig04"], "The folders, the backend and frontend started, and the six database tables created by Hibernate.")
story += sec("Screenshot 2 - Dashboard summary", ["fig05"], "Summary of customers, categories, products, stock, orders and revenue, with orders by status, a low-stock alert and the latest orders.")
story += sec("Screenshot 3 - Category CRUD", ["fig06","fig07","fig08","fig09","fig10","fig11"], "Category list, blank-name validation, create, view with its products, edit, and delete confirmation.")
story += sec("Screenshot 4 - Product CRUD and search", ["fig12","fig13","fig14","fig15","fig16"], "Product list, search by keyword, validation of price and stock, create, and the view page.")
story += sec("Screenshot 5 - Customer CRUD", ["fig17","fig18","fig19","fig20"], "Customer directory, validation of email and phone, the view page with orders and a Google Maps link, and the edit form.")
story += sec("Screenshot 6 - Order workflow", ["fig21","fig22","fig23","fig24","fig25","fig26","fig27","fig28"], "Stock before ordering, creating an order with live totals, stock validation, the order details page, stock deducted, a status update with note, the Order Status History page and the Orders list.")
story += sec("Screenshot 7 - Cancel and stock restore", ["fig29","fig30"], "Cancelling an order sets CANCELLED and puts the units back into stock.")
story += sec("Screenshot 8 - Additional features and error handling", ["fig31","fig32","fig33"], "Printable invoice, CSV export of orders, and the message shown when the backend is not running.")
story += sec("Screenshot 9 - Payment and Google Maps", ["fig45","fig46","fig47","fig48","fig49","fig50"], "Test-mode payment on an order page (form validation, success with a reference, declined payment, refund after cancelling), the embedded Google Map on the customer page, and the Payment rows in MySQL.")
story += sec("Screenshot 10 - API and database evidence", ["fig34","fig35","fig36","fig37"], "The Network tab shows POST /api/orders returning 201; Postman shows a direct API call; MySQL holds the same order, items and history.")
story += sec("Screenshot 11 - Source code evidence", ["fig38","fig39","fig40","fig41"], "Entity validation, the order service with transaction and stock logic, the Angular routes and an Angular HTTP service.")
story += sec("Screenshot 12 - Automated tests and build", ["fig42","fig43","fig44"], "Backend tests, frontend tests and the production build.")

story += [P("8. Source Code and GitHub Link", h1),
 P("The complete source code is submitted as a separate PDF (<b>E-Commerce_Source_Code.pdf</b>), and the project ZIP is shared with a Demo / GitHub link."),
 bullets(["<b>Source code PDF:</b> E-Commerce_Source_Code.pdf contains the backend and frontend source, configuration and SQL. node_modules and build output are excluded.",
  "<b>Demo link / GitHub / Google Drive link:</b> ______________________________ (paste your link here)",
  "<b>README:</b> README.md, ORDER-MANAGEMENT-API.md and SCREENSHOT-GUIDE.md are in the ZIP. No real passwords or tokens are included."]),
 P("Setup and run instructions", h2),
 bullets(["Install JDK 21, Node.js 22 and MySQL 8. Create the database: <font name='Courier'>CREATE DATABASE ecommerce_management;</font>",
  "Set your MySQL password in application.properties, or with the DB_PASSWORD environment variable.",
  "Backend: <font name='Courier'>cd backend</font>, then <font name='Courier'>./mvnw spring-boot:run</font> (Windows: mvnw.cmd spring-boot:run). Tables are created automatically.",
  "Optional demo data: run database/05-demo-data.sql in MySQL Workbench.",
  "Frontend: <font name='Courier'>cd frontend</font>, <font name='Courier'>npm ci</font>, <font name='Courier'>npm start</font>. Open http://localhost:4200."])]

T = [("T1","Dashboard summary","Open /","Counts, revenue, status bars, low-stock list shown","fig05"),
 ("T2","Category create / view / edit / delete","Use the category screens","Each action works; list updates","fig06-fig11"),
 ("T3","Product create / view / edit / delete","Use the product screens","Each action works; list updates","fig12-fig16"),
 ("T4","Product search","Type a keyword in the product search","Only matching products listed","fig13"),
 ("T5","Customer create / view / edit / delete","Use the customer screens","Each action works; list updates","fig17-fig20"),
 ("T6","Form validation (all forms)","Submit blank / invalid values","Red messages shown, nothing saved","fig07, fig14, fig18"),
 ("T7","Create order with several products","Add 2 products, Place order","Order saved, details page opens, status PLACED","fig22, fig24"),
 ("T8","Totals","2 x Rs.499.00 + 1 x Rs.2499.00, 18% tax","Subtotal 3497.00, tax 629.46, total 4126.46","fig22, fig24"),
 ("T9","Stock deduction","Compare stock before / after","Stock reduced by the ordered quantity","fig21, fig25"),
 ("T10","Insufficient stock","Quantity above stock","Message shown; no order saved","fig23"),
 ("T11","Update status with note","Choose Shipped with a note","New status and a history row","fig26"),
 ("T12","Order Status History page","Open /orders/:id/history","All status changes with notes and times","fig27"),
 ("T13","Cancel order","Cancel an order","Status CANCELLED; stock restored","fig29, fig30"),
 ("T14","Closed order locked","Open a DELIVERED or CANCELLED order","Update panel hidden; server refuses changes","fig29"),
 ("T15","Orders list and routing","Use the menu and links","Every route opens the right page","fig28, fig40"),
 ("T16","Front end to back end integration","Place an order; check Network tab and MySQL","POST /api/orders 201; rows saved","fig34, fig36, fig37"),
 ("T17","Printable invoice","Print invoice on order details","Clean invoice print preview","fig31"),
 ("T18","CSV export","Export CSV on Orders page","orders.csv with all orders","fig32"),
 ("T19","Google Maps link","Open a customer with an address","Link opens the address in Google Maps","fig19"),
 ("T20","Backend offline","Stop Spring Boot, open Orders","Message that the backend must be running","fig33"),
 ("T21","Payment form validation","Pay with a wrong card number, expired card or bad UPI id","Red message under the field; nothing sent","fig45, fig47"),
 ("T22","Pay by UPI or card","Pay with success@upi or card 4111 1111 1111 1111","Payment successful with a reference; order shows PAID","fig46"),
 ("T23","Declined payment and retry","Pay with card 4000 0000 0000 0002, then pay again with success@upi","FAILED with reason, then PAID; history shows both","fig47"),
 ("T24","Cash on delivery","Choose cash on delivery, then set the order to Delivered","PENDING, then PAID automatically","fig45"),
 ("T25","Refund on cancel","Cancel a PAID order","Payment REFUNDED; stock restored","fig48, fig30"),
 ("T26","Google Map and payment rows","Open a customer with an address; query the Payment table","Map loads; Payment rows match the screen","fig49, fig50")]
rows = [["Test case", "Steps / input", "Expected result", "Actual result"]]
for k, n, s, e, f in T: rows.append([n, s, e, f"{res(k)} <font size=8>({f})</font>"])
story += [P("9. Testing and Results", h1),
 P("The test cases below are run on the working application; figure references point to the screenshots in Section 7. Enter Pass or Fail in the Actual result column only after running each test."),
 P("<b>Automated tests:</b> the project contains 82 backend tests (unit and integration, run with <font name='Courier'>./mvnw clean test</font>) and 114 frontend tests (run with <font name='Courier'>npm test</font>). Results: backend ______ passed / ______ failed (fig42); frontend ______ passed / ______ failed (fig43)."),
 table(rows, [3.4*cm, 4.2*cm, 4.9*cm, 4*cm])]

R = [["1", "All entities implemented and CRUD as expected (10)", "Category, Product, Customer: list, create, view, edit, delete screens and REST APIs. SalesOrder, OrderItem, OrderStatusHistory: create, read, status update, cancel.", "Sections 4, 6; fig06-fig20, fig22-fig30, fig36-fig37"],
 ["2", "Validation done at form level (5)", "validators.ts checks every form before sending: required fields, lengths, email, phone, SKU/code format, price, stock, quantity. Server repeats the rules with Bean Validation and returns messages that the forms display.", "Section 3; fig07, fig14, fig18, fig23, fig38"],
 ["3", "Front-end (Angular) to back-end integration (5)", "HttpClient services call the Spring Boot REST API; data saved in MySQL; errors shown from server responses. CORS configured.", "Sections 5, 6; fig34, fig35, fig36, fig37, fig41"],
 ["4", "Routing used (5)", "Angular Router with 18 routes, route parameters (:id) and navigation after save; menu links on every page.", "Section 3 routing table; fig27, fig40"],
 ["5", "Additional features (5)", "Payment module (test-mode gateway: UPI, card with Luhn and expiry checks, cash on delivery; payment status on every order, payment history, decline and retry, refund on cancellation; PaymentGateway interface ready for Razorpay or Stripe). Google Maps embed on the customer page (Maps Embed API when a key is set) plus a Maps link. Dashboard with revenue and status chart; low-stock alert; product keyword search; CSV export of orders; printable invoice; stock-safe order locking.", "fig45-fig50, fig05, fig19, fig31, fig32, fig13"]]
W = [["Work 1 - Project Setup and Backend", "Angular, Spring Boot and MySQL setup; database; Product, Category and Customer CRUD; Angular to backend connection; dashboard summary; product search", "backend: entity/Product, Category, Customer; controller, service, repository; DashboardController. frontend: services/, dashboard/, validators.ts, app.routes.ts"],
 ["Work 2 - Order Backend", "SalesOrder and OrderItem entities; repositories, services, controllers; multi-product orders; line total, tax and order total; stock validation; status history; payment (additional)", "backend: entity/SalesOrder, OrderItem, OrderStatusHistory, Payment; OrderService, OrderCalculator, OrderStatusRules, PaymentService, PaymentGateway; OrderController, PaymentController"],
 ["Work 3 - Catalogue and Customer Frontend", "Category, Product and Customer screens; customer directory; create, edit, view, delete", "frontend: categories/, products/, customers/"],
 ["Work 4 - Order Frontend and Integration", "Create Order, Order Details and Order Status History pages; connection to the order APIs; payment panel; complete workflow test", "frontend: orders/ (create, list, detail, history, payment-validators.ts), order.service.ts"],
 ["Common Work", "Report, technical documentation, screenshots, final integration and testing, final compilation and submission", "This report, ORDER-MANAGEMENT-API.md, README.md, SCREENSHOT-GUIDE.md, TEST-EXECUTION-STEPS.md, tests in backend/src/test and frontend/src"]]
story += [P("10. Evaluation Rubric Mapping", h1),
 P("Each rubric item from the course evaluation is listed with where it is implemented and which screenshots prove it."),
 table([["#", "Rubric item (marks)", "How the project satisfies it", "Evidence"]] + R, [0.8*cm, 3.6*cm, 8.1*cm, 4*cm]),
 P("11. Work Distribution", h1),
 table([["Work package", "Scope", "Where in the project"]] + W, [3.8*cm, 6.2*cm, 6.5*cm])]

story += [P("12. Conclusion and Future Improvements", h1),
 P("The project delivers a full-stack E-Commerce Management system with an Angular interface, a Spring Boot REST API and a MySQL database. All entities have CRUD screens or workflows, forms are validated, routing connects every page, and orders are stock-safe with automatic totals, a status history and cancellation. Additional features include a test-mode payment module (UPI, card, cash on delivery, refunds and payment history), an embedded Google Map for shipping addresses, a dashboard with charts and low-stock alerts, CSV export and a printable invoice."),
 P("Possible improvements: login with roles, connecting the PaymentGateway interface to a real provider (Razorpay or Stripe) with live keys and webhooks, product images, per-product tax slabs, invoice PDF and email confirmation, and pagination for long lists."),
 P("13. Final Submission Checklist", h1),
 bullets(["[ ] Student name and ID are included.", "[ ] Problem statement, objectives and proposed solution are explained.",
  "[ ] Technologies used are explained (HTML, CSS, TypeScript, Angular, Spring Boot, MySQL).", "[ ] All entities and fields are listed.",
  "[ ] CRUD operations are described and shown for each entity.", "[ ] Validation, integration, routing and additional features are shown (Section 10).",
  "[ ] Screenshots are inserted, numbered and captioned (real ones only).", "[ ] Source code PDF and Demo / GitHub link are included.",
  "[ ] Test results are filled in (Section 9).", "[ ] No passwords, secrets or personal data are exposed."])]

doc = BaseDocTemplate(OUT, pagesize=A4, leftMargin=2.2*cm, rightMargin=2.2*cm, topMargin=2*cm, bottomMargin=2*cm,
                      title="E-Commerce Management System - Project Report", author=STUDENT)
doc.addPageTemplates([PageTemplate(id="p", frames=[Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="f")], onPage=footer)])
doc.build(story)
print("written", OUT)
