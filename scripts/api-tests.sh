#!/usr/bin/env bash
# Black-box API test run against a RUNNING backend using the TEST- records from database/02-seed-test-data.sql.
# Usage: CUSTOMER=1 KB=1 MS=2 OLD=3 LAST=4 ./scripts/api-tests.sh   (IDs printed by the seed script)
# Writes a transcript to project-test-evidence/logs/api-tests-transcript.txt. Needs: bash, curl.
BASE=${BASE:-http://localhost:8080/api}; CUSTOMER=${CUSTOMER:?set CUSTOMER}; KB=${KB:?set KB}; MS=${MS:?set MS}; OLD=${OLD:?set OLD}
OUT=project-test-evidence/logs/api-tests-transcript.txt; mkdir -p "$(dirname "$OUT")"; : > "$OUT"
pass=0; fail=0
call() { # name expectedStatus method path [json]
  local name=$1 exp=$2 m=$3 p=$4 d=$5 tmp; tmp=$(mktemp)
  local code; if [ -n "$d" ]; then code=$(curl -s -o "$tmp" -w '%{http_code}' -X "$m" -H 'Content-Type: application/json' -d "$d" "$BASE$p"); else code=$(curl -s -o "$tmp" -w '%{http_code}' -X "$m" "$BASE$p"); fi
  local st=FAIL; [ "$code" = "$exp" ] && { st=PASS; pass=$((pass+1)); } || fail=$((fail+1))
  printf '%s | %s %s -> expected %s, got %s | %s\n' "$st" "$m" "$p" "$exp" "$code" "$name" | tee -a "$OUT"; echo "    body: $(head -c 400 "$tmp")" >> "$OUT"
  LAST_BODY=$(cat "$tmp"); rm -f "$tmp"
}
id_of() { echo "$LAST_BODY" | sed -n 's/.*"orderId":\([0-9]*\).*/\1/p' | head -1; }
call "customers list"                 200 GET  /customers
call "products list"                  200 GET  /products
call "tax rate"                       200 GET  /orders/tax-rate
call "valid order"                    201 POST /orders "{\"customerId\":$CUSTOMER,\"items\":[{\"productId\":$KB,\"quantity\":2},{\"productId\":$MS,\"quantity\":1}]}"; O1=$(id_of)
call "duplicate product ids merged"   201 POST /orders "{\"customerId\":$CUSTOMER,\"items\":[{\"productId\":$KB,\"quantity\":1},{\"productId\":$KB,\"quantity\":1}]}"; O2=$(id_of)
call "invalid customer"               404 POST /orders "{\"customerId\":999999,\"items\":[{\"productId\":$KB,\"quantity\":1}]}"
call "invalid product"                404 POST /orders "{\"customerId\":$CUSTOMER,\"items\":[{\"productId\":999999,\"quantity\":1}]}"
call "missing customer"               400 POST /orders "{\"items\":[{\"productId\":$KB,\"quantity\":1}]}"
call "zero quantity"                  400 POST /orders "{\"customerId\":$CUSTOMER,\"items\":[{\"productId\":$KB,\"quantity\":0}]}"
call "negative quantity"              400 POST /orders "{\"customerId\":$CUSTOMER,\"items\":[{\"productId\":$KB,\"quantity\":-1}]}"
call "empty items"                    400 POST /orders "{\"customerId\":$CUSTOMER,\"items\":[]}"
call "insufficient stock"             400 POST /orders "{\"customerId\":$CUSTOMER,\"items\":[{\"productId\":$MS,\"quantity\":9999}]}"
call "inactive product"               400 POST /orders "{\"customerId\":$CUSTOMER,\"items\":[{\"productId\":$OLD,\"quantity\":1}]}"
call "malformed JSON"                 400 POST /orders "{not json"
call "get all orders"                 200 GET  /orders
call "get order by id"                200 GET  /orders/$O1
call "unknown order id"               404 GET  /orders/99999999
call "non-numeric order id"           400 GET  /orders/abc
call "status PROCESSING"              200 PATCH /orders/$O1/status '{"status":"PROCESSING","note":"Packed"}'
call "invalid status"                 400 PATCH /orders/$O1/status '{"status":"FLYING"}'
call "null status"                    400 PATCH /orders/$O1/status '{"status":null}'
call "unknown order status update"    404 PATCH /orders/99999999/status '{"status":"SHIPPED"}'
call "status SHIPPED"                 200 PATCH /orders/$O1/status '{"status":"SHIPPED"}'
call "status DELIVERED"               200 PATCH /orders/$O1/status '{"status":"DELIVERED"}'
call "update delivered order"         400 PATCH /orders/$O1/status '{"status":"CANCELLED"}'
call "cancel order 2"                 200 PATCH /orders/$O2/status '{"status":"CANCELLED","note":"test cancel"}'
call "cancel order 2 again"           400 PATCH /orders/$O2/status '{"status":"CANCELLED"}'
echo "SUMMARY: $pass passed, $fail failed (see $OUT). Now verify stock/rows in MySQL with database/04-verification-queries.sql" | tee -a "$OUT"
[ "$fail" = 0 ]
