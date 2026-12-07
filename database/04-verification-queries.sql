-- Read-only queries used to verify results in MySQL Workbench / mysql CLI (screenshots 03-database).
USE ecommerce_management_test;
SHOW TABLES;
SELECT * FROM SalesOrder ORDER BY orderId DESC;
SELECT * FROM OrderItem ORDER BY orderItemId DESC;
SELECT * FROM OrderStatusHistory ORDER BY historyId DESC;
SELECT productId, sku, stockQuantity FROM Product WHERE sku LIKE 'TEST-%';          -- compare before / after order and after cancellation
-- Referential integrity: each query must return 0 rows
SELECT oi.* FROM OrderItem oi LEFT JOIN SalesOrder o ON o.orderId = oi.orderId WHERE o.orderId IS NULL;
SELECT oi.* FROM OrderItem oi LEFT JOIN Product p ON p.productId = oi.productId WHERE p.productId IS NULL;
SELECT o.* FROM SalesOrder o LEFT JOIN Customer c ON c.customerId = o.customerId WHERE c.customerId IS NULL;
-- Arithmetic consistency: each query must return 0 rows
SELECT o.orderId FROM SalesOrder o JOIN (SELECT orderId, SUM(lineTotal) s FROM OrderItem GROUP BY orderId) x ON x.orderId = o.orderId WHERE x.s <> o.subtotal;
SELECT orderId FROM SalesOrder WHERE ROUND(subtotal * 0.18, 2) <> taxAmount OR subtotal + taxAmount <> grandTotal;   -- assumes tax-rate 0.18
SELECT o.orderId FROM SalesOrder o LEFT JOIN OrderStatusHistory h ON h.orderId = o.orderId WHERE h.historyId IS NULL;  -- orders without history

-- Payments
SELECT orderId, paymentMethod, paymentStatus, grandTotal FROM SalesOrder ORDER BY orderId DESC;
SELECT * FROM Payment ORDER BY paymentId DESC;
-- must return 0 rows: a PAID order without a PAID payment row
SELECT o.orderId FROM SalesOrder o WHERE o.paymentStatus = 'PAID' AND NOT EXISTS (SELECT 1 FROM Payment p WHERE p.orderId = o.orderId AND p.paymentStatus = 'PAID');
-- must return 0 rows: a payment row that does not belong to an order
SELECT p.paymentId FROM Payment p LEFT JOIN SalesOrder o ON o.orderId = p.orderId WHERE o.orderId IS NULL;
