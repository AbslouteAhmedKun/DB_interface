# JavaScript structure

The guide uses plain classic scripts. There is no build step, and the page works when opened directly from disk or from a local server.

## Load order

Every script uses `defer`, so the browser runs them in this order:

1. `data.js` sets `window.OLYMPICS_DB` with schema metadata and sample rows.
2. `core.js` creates `window.DBGuide`. It holds shared helpers and the widget registry.
3. `clipboard.js` and `navigation.js` add page-level behavior.
4. Each file in `features/` registers one widget.
5. `main.js` starts every registered widget after the DOM is ready.

Scripts are loaded in `index.html` in that order. `main.js` must stay last.

## Shared core

`core.js` exposes one global object: `window.DBGuide`. Feature files receive it as `App`. Each file takes only the helpers it uses.

| Member | Purpose |
| --- | --- |
| `DB` | Schema metadata and table relations. |
| `DATA` | Sample rows keyed by table name. |
| `$`, `$$` | `querySelector` and `querySelectorAll` helpers. |
| `escapeHTML`, `valueHTML` | Escape text, or show `NULL` for a missing value. |
| `tableHTML` | Build a data table from columns and rows. |
| `codeBlock`, `rowCount` | Build a code block with a copy button, or a row-count badge. |
| `byId`, `byName`, `tableDef` | Look up a row or a table definition. |
| `sortBy`, `relationText` | Sort rows by a key, or format a foreign-key relation. |
| `registerWidget`, `start` | Add a widget initializer and run all initializers safely. |

If one widget throws an error, `start` logs it and continues with the other widgets.

## Page-level modules

| File | Widget name | What it does | Main DOM hooks |
| --- | --- | --- | --- |
| `clipboard.js` | `copy` | Copies code blocks and shows the `Copied` state. | `[data-copy]`, `.code-block` |
| `navigation.js` | `nav` | Opens and closes the mobile menu; highlights the active table-of-contents link. | `#nav-toggle`, `#nav-overlay`, `.toc-link` |

## Feature modules

Each module in `features/` is an isolated function scope. It reads data from `App`, renders into one root element, binds its own events, and registers its initializer at the end.

| File | Widget name | Widget root | Section content |
| --- | --- | --- | --- |
| `architecture.js` | `architecture` | `#arch-widget` | Logical and physical change buttons; data independence message. |
| `schema-explorer.js` | `schema` | `#schema-map`, `#table-list`, `#table-detail` | Table map, search filter and table details. |
| `data-types.js` | `dtypes` | `#dtype-grid` | SQL data type cards counted from metadata. |
| `integrity-catalogue.js` | `constraints` | `#integrity-cards`, `#constraint-catalogue` | Integrity counters and the constraint catalogue. |
| `normalization.js` | `normalization` | `#norm-widget` | 0NF to 3NF stepper with tables, functional dependencies and notes. |
| `algebra.js` | `algebra` | `#algebra-widget` | Relational algebra operator tabs and result tables. |
| `sql-lab.js` | `sql lab` | `#sql-lab` | SQL example list and live sample results. |
| `joins.js` | `joins` | `#joins-widget` | Join types with Venn diagrams, SQL and results. |
| `null-logic.js` | `null logic` | `#null-widget` | Three-valued truth table and selectable values. |
| `query-plan.js` | `plan` | `#plan-widget` | Index seek versus table scan plan. |
| `transactions.js` | `transactions` | `#tx-widget` | Begin, insert, commit, rollback and crash recovery demo. |
| `isolation.js` | `isolation` | `#isolation-widget` | Read anomaly tabs and the isolation-level matrix. |
| `btree.js` | `btree` | `#btree-widget` | B+ tree search visual and page statistics. |
| `views.js` | `views` | `#views-widget` | View definition and simulated base-table changes. |
| `security.js` | `security` | `#security-widget` | Role tabs, permission grid and grants. |
| `constraint-sandbox.js` | `sandbox` | `#sandbox-widget` | Simulated `INSERT` forms that enforce the real constraints. |
| `query-builder.js` | `builder` | `#query-builder` | Live `SELECT` generator over the sample rows. |
| `hostel-story.js` | `hostel story` | `#hostel-widget` | Five-step related-tables story. |
| `slide-sql.js` | `slide sql` | `#slide-sql` | Customers, aggregate and window-function examples. |
| `question-bank.js` | `quiz` | `#quiz-widget` | Group tabs, scoring and explanations for all questions. |

## Conventions

- Keep each file focused on one widget or one page task.
- Use `'use strict'` and an IIFE that receives `App`. Do not add new globals.
- Take only the helpers you need from `App`.
- Escape every value that is placed into HTML with `escapeHTML` or `tableHTML`.
- Build text with clear names. Remove code that nothing calls.
- Keep static styles out of JavaScript. Use a class in `assets/css/` instead. Inline `style` is allowed only for a computed value, such as a progress width.
- Keep DOM IDs in `index.html` and selectors in the feature module in sync.

## Add a widget

1. Create `features/<name>.js` with an IIFE that receives `App`.
2. Write an `init<Name>` function that checks its root element and returns when the element is absent.
3. Bind events inside the function and render with the shared helpers.
4. End the file with `App.registerWidget('<name>', init<Name>);`.
5. Add `<script src="assets/js/features/<name>.js" defer></script>` in `index.html` before `main.js`.
6. Add styles to the right stylesheet and document the module in the table above.

## Check the code

Run a syntax check on every script:

```bash
for file in assets/js/*.js assets/js/features/*.js; do node --check "$file"; done
```

Then open `index.html` and check the browser console. It must stay empty.
