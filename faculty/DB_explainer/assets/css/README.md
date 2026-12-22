# CSS structure

The stylesheet is split by responsibility. There is no build step. Each file is linked in `index.html` in the order below.

## Load order

| Order | File | Responsibility |
| --- | --- | --- |
| 1 | `base.css` | Design tokens (`:root`), reset, base typography, links, code, skip link and focus outline. |
| 2 | `layout.css` | Mobile top bar, sidebar, main content shell, section heads, footer and hero. |
| 3 | `components.css` | Buttons, grids, cards, callout, lists, overflow guards, tables, badges, code blocks, timeline, glossary, closing card, slide details and exam banner. |
| 4 | `schema.css` | Data types, schema explorer, integrity counters and schema filter/jump controls. |
| 5 | `figures.css` | ER figure, star schema, transaction states flow and the slide figure library (`fig-*` classes). |
| 6 | `widgets.css` | Interactive widgets: architecture, normalization, algebra, SQL lab, joins, NULL logic, query plan, transactions, isolation, B-tree, views, security, sandbox, query builder, quiz, story, slide SQL and tab controls. |
| 7 | `responsive.css` | All width breakpoints and the reduced-motion rule. Load this file last. |

`responsive.css` must come after the component files. Its rules override grid columns, spacing, sidebar layout and the mobile figure width.

## Naming and reuse

- Use kebab-case class names. Keep the root widget class, such as `.tx-widget` or `.quiz-widget`, the same as the DOM ID in `index.html`.
- Use variables from `base.css` for shared colors, radii, shadows and fonts. Do not repeat a raw color when a token exists.
- Keep state classes short and clear: `.active`, `.changed`, `.open`, `.ok`, `.bad`, `.row-new` and `.row-warn`.
- Inline SVG figure classes use the `fig-` prefix. Text helpers such as `.fig-title`, `.fig-sub`, `.fig-note`, `.fig-label`, `.fig-white` and `.fig-mono-small` keep the diagrams consistent.
- Keep structural styles for diagrams in `figures.css`; keep schema controls in `schema.css`.
- Put static layout rules in a class, not in a `style` attribute. JavaScript may set `style` only for a computed value, such as a quiz progress width.
- Keep wide tables and code inside their scroll wrappers so the page never scrolls sideways.

## Responsive behavior

- Breakpoints live only in `responsive.css`: `1260px`, `1120px`, `1024px`, `860px`, `760px` and `620px`.
- At `1024px` and below, the sidebar moves off-screen and the top bar menu opens it.
- At `860px` and below, multi-column grids fall back to fewer columns.
- At `760px` and below, each slide figure keeps a minimum width of `920px` and scrolls inside `.fig-scroll`. This keeps the text readable on a phone without causing page overflow.
- `prefers-reduced-motion` turns off smooth scrolling and transitions.

## Add or change a style

1. Pick the file by responsibility from the table above.
2. Reuse tokens from `base.css`.
3. Add width changes to `responsive.css`, not to the component file.
4. Check the page at desktop width and at phone width (`390px`). The page must have no horizontal overflow.
5. Check that tables and figures scroll inside their own frames.

## Related files

- `assets/js/README.md` describes the widget modules that render the markup styled here.
- `index.html` links the seven files in load order.
- `exam-sheet.html` is standalone and keeps its own print styles.
