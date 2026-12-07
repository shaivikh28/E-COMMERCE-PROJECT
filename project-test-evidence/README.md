# Evidence folder

- `screenshots/` — **empty by design** (8 sub-folders with checklists). No real screenshot could be captured in the authoring environment; none were fabricated.
- `logs/` — real text output of the checks that WERE run:
  - `01-environment.txt` — tool versions and what is missing (no Maven, MySQL, browser, network).
  - `02-java-syntax-parse-check.txt` — all backend Java files parsed with the JDK compiler API: syntax only, not a compile.
  - `03-backend-pure-logic-tests-SHIM.txt` — 10 backend unit tests of `OrderCalculator`/`OrderStatusRules` executed with a minimal local JUnit shim (**not** a Maven/JUnit run).
  - `04-frontend-pure-logic-tests-SHIM.txt` — 6 frontend tests of `order-calc.ts` executed on Node with a minimal describe/it/expect shim (**not** a Vitest/Angular run).
    - `05-typescript-syntax-check.txt` — 45 TypeScript files syntax-checked with Node's TS parser (syntax only, templates/types not checked).
  - `06-frontend-pure-tests-SHIM.txt` — 18 frontend logic tests (order-calc, validators, csv) executed with the shim.
- `tools/` — the scripts that produced them.
