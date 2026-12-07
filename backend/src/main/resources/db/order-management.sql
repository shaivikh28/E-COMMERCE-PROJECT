-- Run after the existing Customer and Product tables have been created.
-- Spring JPA ddl-auto=update can also create these entities automatically.
CREATE TABLE IF NOT EXISTS SalesOrder (
  orderId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  customerId INT NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  taxAmount DECIMAL(12,2) NOT NULL,
  grandTotal DECIMAL(12,2) NOT NULL,
  status VARCHAR(30) NOT NULL,
  orderDate DATETIME NOT NULL,
  CONSTRAINT fk_salesorder_customer FOREIGN KEY (customerId) REFERENCES Customer(customerId)
);
CREATE TABLE IF NOT EXISTS OrderItem (
  orderItemId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  orderId BIGINT NOT NULL,
  productId INT NOT NULL,
  quantity INT NOT NULL,
  unitPrice DECIMAL(12,2) NOT NULL,
  lineTotal DECIMAL(12,2) NOT NULL,
  CONSTRAINT fk_orderitem_order FOREIGN KEY (orderId) REFERENCES SalesOrder(orderId),
  CONSTRAINT fk_orderitem_product FOREIGN KEY (productId) REFERENCES Product(productId)
);
CREATE TABLE IF NOT EXISTS OrderStatusHistory (
  historyId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  orderId BIGINT NOT NULL,
  status VARCHAR(30) NOT NULL,
  note VARCHAR(500),
  changedAt DATETIME NOT NULL,
  CONSTRAINT fk_orderhistory_order FOREIGN KEY (orderId) REFERENCES SalesOrder(orderId)
);

-- Payments (added later). Hibernate ddl-auto=update creates these automatically; run manually only if you manage the schema yourself.
-- ALTER TABLE SalesOrder ADD COLUMN paymentMethod VARCHAR(20) NULL, ADD COLUMN paymentStatus VARCHAR(20) NULL;
CREATE TABLE IF NOT EXISTS Payment (
  paymentId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  orderId BIGINT NOT NULL,
  paymentMethod VARCHAR(20) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  paymentStatus VARCHAR(20) NOT NULL,
  paymentReference VARCHAR(60),
  gatewayMessage VARCHAR(255),
  createdAt DATETIME NOT NULL,
  CONSTRAINT fk_payment_order FOREIGN KEY (orderId) REFERENCES SalesOrder(orderId)
);
