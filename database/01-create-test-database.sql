-- Creates a DEDICATED test database. The real database (ecommerce_management) is never touched.
-- Run once:  mysql -u root -p < database/01-create-test-database.sql
CREATE DATABASE IF NOT EXISTS ecommerce_management_test CHARACTER SET utf8mb4;
-- Then start the backend against it so Hibernate (ddl-auto=update) creates all tables there:
--   Windows PowerShell: $env:DB_URL="jdbc:mysql://localhost:3306/ecommerce_management_test"; $env:DB_PASSWORD="<your password>"; .\mvnw.cmd spring-boot:run
--   macOS/Linux:        DB_URL=jdbc:mysql://localhost:3306/ecommerce_management_test DB_PASSWORD='<your password>' ./mvnw spring-boot:run
