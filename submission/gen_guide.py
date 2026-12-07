"""Writes SCREENSHOT-GUIDE.md from figures.py (run: python gen_guide.py)."""
import os
from figures import SHOTS
HERE = os.path.dirname(os.path.abspath(__file__))
rows = "\n".join(f"| {i} | {cap.split(': ',1)[1]} | {how} | {tag} |" for i, cap, how, tag in SHOTS)
text = f"""# Screenshot guide ({len(SHOTS)} screenshots)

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
{rows}

## Rubric coverage check

| Rubric item (marks) | Screenshots that prove it |
|---|---|
| 1. All entities implemented with CRUD (10) | fig06-fig11 (Category), fig12-fig16 (Product), fig17-fig20 (Customer), fig22-fig30 (Orders), fig36-fig37 (database) |
| 2. Validation at form level (5) | fig07, fig14, fig18, fig23, fig33 |
| 3. Angular to back-end integration (5) | fig34, fig35, fig24, fig36, fig37, fig41 |
| 4. Routing used (5) | address bar in every website screenshot, fig27 (/orders/id/history), fig40 |
| 5. Additional features (5) | fig45-fig48 and fig50 (payment: UPI, card, cash on delivery, decline, refund, payment history), fig49 and fig19 (Google Maps embed and link), fig05 (dashboard, low stock, revenue chart), fig31 (print invoice), fig32 (CSV export) |
"""
open(os.path.join(HERE, "..", "SCREENSHOT-GUIDE.md"), "w", encoding="utf-8").write(text)
print("guide written,", len(SHOTS), "screenshots")
