-- Test records for manual / API / UI testing. Run ONLY against ecommerce_management_test,
-- AFTER the backend has started once (so the tables exist). All records are prefixed TEST- so
-- 03-cleanup-test-data.sql can remove exactly these rows and nothing else.
USE ecommerce_management_test;

INSERT INTO Category (categoryName, description, active) VALUES ('TEST-Category', 'Created by order-management tests', 1);
SET @cat := (SELECT categoryId FROM Category WHERE categoryName = 'TEST-Category');

INSERT INTO Customer (customerCode, fullName, email, phone, billingAddress, shippingAddress)
VALUES ('TEST-C001', 'TEST Asha Rao', 'test.asha@example.com', '9000000001', 'Bengaluru', 'Bengaluru'),
       ('TEST-C002', 'TEST Ravi Kumar', 'test.ravi@example.com', '9000000002', 'Mysuru', 'Mysuru');

INSERT INTO Product (sku, productName, categoryId, unitPrice, stockQuantity, description, active) VALUES
 ('TEST-KB',   'TEST Keyboard',      @cat, 100.00, 10, 'stock 10, price 100.00', 1),
 ('TEST-MS',   'TEST Mouse',         @cat,  49.99,  5, 'stock 5, price 49.99',   1),
 ('TEST-OLD',  'TEST Retired Item',  @cat,  10.00, 10, 'inactive product',       0),
 ('TEST-LAST', 'TEST Last Unit',     @cat,  10.00,  1, 'stock 1 (concurrency)',  1);

-- IDs to use in Postman variables / scripts/api-tests.sh:
SELECT customerId, customerCode FROM Customer WHERE customerCode LIKE 'TEST-%';
SELECT productId, sku, unitPrice, stockQuantity, active FROM Product WHERE sku LIKE 'TEST-%';
