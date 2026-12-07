-- Demo data for the REAL project database (ecommerce_management) so the website looks complete in screenshots.
-- Safe to run more than once: INSERT IGNORE skips rows whose unique value (category name / SKU / customer code) already exists.
-- It never updates or deletes anything. Run AFTER the backend has started once (so Hibernate has created the tables):
--     mysql -u root -p ecommerce_management < database/05-demo-data.sql
USE ecommerce_management;

INSERT IGNORE INTO Category (categoryName, description, active) VALUES
 ('Electronics',     'Phones, accessories and gadgets', 1),
 ('Books',           'Textbooks and novels',            1),
 ('Fashion',         'Clothing and footwear',           1),
 ('Home & Kitchen',  'Appliances and home essentials',  1);

INSERT IGNORE INTO Product (sku, productName, categoryId, unitPrice, stockQuantity, description, active) VALUES
 ('EL-001', 'Wireless Mouse',        (SELECT categoryId FROM Category WHERE categoryName='Electronics'),    499.00, 40, '2.4 GHz wireless mouse',          1),
 ('EL-002', 'Mechanical Keyboard',   (SELECT categoryId FROM Category WHERE categoryName='Electronics'),   2499.00, 15, 'Blue switch keyboard',           1),
 ('EL-003', 'USB-C Cable (1 m)',     (SELECT categoryId FROM Category WHERE categoryName='Electronics'),    199.00,  3, 'Fast charging cable',            1),
 ('EL-004', 'Bluetooth Speaker',     (SELECT categoryId FROM Category WHERE categoryName='Electronics'),   1799.00, 12, 'Portable speaker',               1),
 ('BK-001', 'Data Structures Textbook', (SELECT categoryId FROM Category WHERE categoryName='Books'),       650.00, 25, 'Engineering textbook',            1),
 ('BK-002', 'Java Programming Guide',   (SELECT categoryId FROM Category WHERE categoryName='Books'),       550.00,  2, 'Beginner to advanced Java',       1),
 ('BK-003', 'Fiction Novel',         (SELECT categoryId FROM Category WHERE categoryName='Books'),          299.00, 30, 'Bestselling novel',               1),
 ('FA-001', 'Cotton T-Shirt',        (SELECT categoryId FROM Category WHERE categoryName='Fashion'),        399.00, 60, 'Unisex round neck',               1),
 ('FA-002', 'Running Shoes',         (SELECT categoryId FROM Category WHERE categoryName='Fashion'),       1999.00,  8, 'Lightweight sports shoes',        1),
 ('HK-001', 'Steel Water Bottle',    (SELECT categoryId FROM Category WHERE categoryName='Home & Kitchen'), 349.00, 50, '1 litre insulated bottle',        1),
 ('HK-002', 'Mixer Grinder',         (SELECT categoryId FROM Category WHERE categoryName='Home & Kitchen'),3299.00,  5, '500 W, 3 jars',                   1),
 ('HK-003', 'Old Model Toaster',     (SELECT categoryId FROM Category WHERE categoryName='Home & Kitchen'), 899.00, 10, 'Discontinued (inactive demo)',    0);

INSERT IGNORE INTO Customer (customerCode, fullName, email, phone, billingAddress, shippingAddress) VALUES
 ('CUST-001', 'Asha Rao',     'asha.rao@example.com',    '9876500001', '12 MG Road, Bengaluru 560001',  '12 MG Road, Bengaluru 560001'),
 ('CUST-002', 'Ravi Kumar',   'ravi.kumar@example.com',  '9876500002', '45 Gandhi Nagar, Mysuru 570001','45 Gandhi Nagar, Mysuru 570001'),
 ('CUST-003', 'Meera Nair',   'meera.nair@example.com',  '9876500003', '7 Beach Road, Mangaluru 575001','7 Beach Road, Mangaluru 575001'),
 ('CUST-004', 'Kiran Shetty', 'kiran.shetty@example.com','9876500004', '88 Lake View, Hubballi 580020',  '88 Lake View, Hubballi 580020'),
 ('CUST-005', 'Divya Iyer',   'divya.iyer@example.com',  '9876500005', '3 Temple Street, Chennai 600001','3 Temple Street, Chennai 600001');

SELECT 'categories' AS item, COUNT(*) AS rows_now FROM Category
UNION ALL SELECT 'products',  COUNT(*) FROM Product
UNION ALL SELECT 'customers', COUNT(*) FROM Customer;
