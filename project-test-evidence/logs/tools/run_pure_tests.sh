#!/bin/bash
cd /home/claude/work; S=/tmp/shim; B=E-Commerce-Project/backend/src; rm -rf out_pure; mkdir out_pure
echo "# Executed with a minimal local JUnit SHIM (java -m jdk.compiler), NOT real JUnit/Maven"
java -m jdk.compiler/com.sun.tools.javac.Main -d out_pure $S/org/junit/jupiter/api/*.java $S/org/junit/jupiter/api/function/*.java $S/Runner.java \
  $B/main/java/com/ecommerce/backend/service/OrderCalculator.java $B/main/java/com/ecommerce/backend/service/OrderStatusRules.java $B/main/java/com/ecommerce/backend/service/PaymentValidator.java $B/test/java/com/ecommerce/backend/service/PaymentValidatorTest.java \
  $B/test/java/com/ecommerce/backend/service/OrderCalculatorTest.java $B/test/java/com/ecommerce/backend/service/OrderStatusRulesTest.java 2>&1 | grep -v "Picked up"
echo "compile exit code: ${PIPESTATUS[0]}"
java -cp out_pure Runner com.ecommerce.backend.service.OrderCalculatorTest com.ecommerce.backend.service.OrderStatusRulesTest com.ecommerce.backend.service.PaymentValidatorTest 2>&1 | grep -v "Picked up"
