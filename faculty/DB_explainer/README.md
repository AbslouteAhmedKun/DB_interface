# DB_explainer

Interactive visual guide to DBMS concepts, built on the Olympics database in `olympics-database/`.

## DBMS visual guide

Open [`index.html`](index.html) to see the guide. It explains every core DBMS concept with the Olympics schema and sample data: ER model, keys, normalization, constraints, relational algebra, SQL, joins, NULL logic, transactions, concurrency, indexing, views, security, recovery and more. All examples run in the browser; no server or build step is needed.

### How to open it locally

**Option 1 — open the file directly.** Double-click `index.html`, or open it in a browser with the full file path (for example `file:///path/to/DB_explainer/index.html`). The CSS and JavaScript are in `assets/` and load from the relative path.

**Option 2 — serve the folder with Python.** Run this command in the project root, then open the shown address in your browser:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then go to `http://127.0.0.1:8000/`. Stop the server with `Ctrl+C`.

### Files

- `index.html` — main page with all sections and interactive widgets.
- `exam-sheet.html` — standalone printable exam sheet with all slide questions and a separate answer key. Open it in a browser and print or save it as PDF.
- `assets/css/` — split stylesheets for base, layout, components, schema, figures, widgets and responsive rules. See [`assets/css/README.md`](assets/css/README.md).
- `assets/js/` — shared core, page features, one module per widget in `features/`, and schema/sample data in `data.js`. See [`assets/js/README.md`](assets/js/README.md).
- `olympics-database/` — the SQL schema, sample data, constraint tests and diagrams. The UML set (11 editable `.drawio` files) is indexed in [`olympics-database/uml/README.md`](olympics-database/uml/README.md).
