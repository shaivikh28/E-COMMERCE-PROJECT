-- Removes ONLY rows created for testing (TEST- prefix) from the dedicated TEST database.
-- Refuses to do anything useful against another database because of the USE statement.
USE ecommerce_management_test;

DELETE h FROM OrderStatusHistory h JOIN SalesOrder o ON o.orderId = h.orderId JOIN Customer c ON c.customerId = o.customerId WHERE c.customerCode LIKE 'TEST-%';
DELETE i FROM OrderItem i JOIN SalesOrder o ON o.orderId = i.orderId JOIN Customer c ON c.customerId = o.customerId WHERE c.customerCode LIKE 'TEST-%';
DELETE o FROM SalesOrder o JOIN Customer c ON c.customerId = o.customerId WHERE c.customerCode LIKE 'TEST-%';
DELETE FROM Product  WHERE sku LIKE 'TEST-%';
DELETE FROM Customer WHERE customerCode LIKE 'TEST-%';
DELETE FROM Category WHERE categoryName = 'TEST-Category';
