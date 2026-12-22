# Olympics Database — UML Diagram Set

This folder contains 11 editable UML 2.5 diagrams for the Olympics database. Every file is a single-page diagrams.net (draw.io) file in plain XML, so it opens offline and its changes are easy to review in git.

The diagrams use the same facts as [`olympics.sql`](../olympics.sql), [`sample_data.sql`](../sample_data.sql), [`../README.md`](../README.md) and the guide metadata in [`assets/js/data.js`](../../assets/js/data.js): **16 tables**, **21 foreign-key relations**, **5 association tables**, **6 unique keys**, **7 CHECK constraints**, the filtered unique index `ux_organizer_email` and the trigger `trg_event_referee_sport`. The class and behavior diagrams also follow the guide's sample procedure `usp_register_result`.

## Diagram catalogue

| # | File | Preview | UML type | What it shows |
|---|---|---|---|---|
| 01 | [`01-use-case-diagram.drawio`](01-use-case-diagram.drawio) | [PNG](previews/01-use-case-diagram.png) | Use case | Actors (read-only user/reporting app, event manager, DBA), system boundary, 11 actor-facing use cases and the shared «include» **Validate constraints** use case. |
| 02 | [`02-class-diagram.drawio`](02-class-diagram.drawio) | [PNG](previews/02-class-diagram.png) | Class | 16 «entity» and «association table» classes with columns, «PK»/«FK» markers, key and CHECK notes, selected domain operations, and all 21 associations with multiplicities. |
| 03 | [`03-object-diagram.drawio`](03-object-diagram.drawio) | [PNG](previews/03-object-diagram.png) | Object | One real snapshot from `sample_data.sql`: Paris 2024, Noah Lyles, 100 m, `athlete_games` and the gold-medal `result`, with composite keys. |
| 04 | [`04-package-diagram.drawio`](04-package-diagram.drawio) | [PNG](previews/04-package-diagram.png) | Package | Five schema packages (reference data, Games & participation, competition, sponsorship & organization, ticketing) and their «use» dependencies. |
| 05 | [`05-component-diagram.drawio`](05-component-diagram.drawio) | [PNG](previews/05-component-diagram.png) | Component | Web UI, application service, data access layer, DBMS subsystems (query, transaction, security, storage, recovery) and the `.mdf`, `.ndf`, `.ldf` artifacts. |
| 06 | [`06-deployment-diagram.drawio`](06-deployment-diagram.drawio) | [PNG](previews/06-deployment-diagram.png) | Deployment | Three-tier «device» nodes, «execution environment» boxes, deployed artifacts, DBA workstation, SQL Server TCP 1433, data disk and log disk. |
| 07 | [`07-sequence-diagram.drawio`](07-sequence-diagram.drawio) | [PNG](previews/07-sequence-diagram.png) | Sequence | Registering a result through `usp_register_result`: BEGIN, event/Games check, optional `athlete_games` insert, `result` insert, constraint check, CATCH rollback and WAL commit. |
| 08 | [`08-communication-diagram.drawio`](08-communication-diagram.drawio) | [PNG](previews/08-communication-diagram.png) | Communication | The same collaboration as diagram 07 on object links, with numbered messages (`1`–`9`) and returns. |
| 09 | [`09-activity-diagram.drawio`](09-activity-diagram.drawio) | [PNG](previews/09-activity-diagram.png) | Activity | Result-entry workflow in three partitions (Event Manager/UI, Application/DAL, DBMS) with input loop, event check, `athlete_games` step, constraint check and commit/rollback. |
| 10 | [`10-state-machine-diagram.drawio`](10-state-machine-diagram.drawio) | [PNG](previews/10-state-machine-diagram.png) | State machine | Transaction states: Active → Partially committed → Committed, or Failed → Aborted, with notes on buffering, WAL flush and undo. |
| 11 | [`11-interaction-overview-diagram.drawio`](11-interaction-overview-diagram.drawio) | [PNG](previews/11-interaction-overview-diagram.png) | Interaction overview | Control-flow overview built from «ref» frames that point to the detailed sequence (07) and activity (09) diagrams. |

The set covers the structural views (class, object, package, component, deployment) and the behavioral/interaction views (use case, sequence, communication, activity, state machine, interaction overview) of this database.

## Previews

Each PNG is exported from its `.drawio` file with draw.io desktop 33.0.6 at 2× scale, light theme and 16 px border. Select a preview to open the full-resolution PNG.

### 01 Use case diagram

[![use case diagram preview](previews/01-use-case-diagram.png)](previews/01-use-case-diagram.png)

### 02 Class diagram

[![class diagram preview](previews/02-class-diagram.png)](previews/02-class-diagram.png)

### 03 Object diagram

[![object diagram preview](previews/03-object-diagram.png)](previews/03-object-diagram.png)

### 04 Package diagram

[![package diagram preview](previews/04-package-diagram.png)](previews/04-package-diagram.png)

### 05 Component diagram

[![component diagram preview](previews/05-component-diagram.png)](previews/05-component-diagram.png)

### 06 Deployment diagram

[![deployment diagram preview](previews/06-deployment-diagram.png)](previews/06-deployment-diagram.png)

### 07 Sequence diagram

[![sequence diagram preview](previews/07-sequence-diagram.png)](previews/07-sequence-diagram.png)

### 08 Communication diagram

[![communication diagram preview](previews/08-communication-diagram.png)](previews/08-communication-diagram.png)

### 09 Activity diagram

[![activity diagram preview](previews/09-activity-diagram.png)](previews/09-activity-diagram.png)

### 10 State machine diagram

[![state machine diagram preview](previews/10-state-machine-diagram.png)](previews/10-state-machine-diagram.png)

### 11 Interaction overview diagram

[![interaction overview diagram preview](previews/11-interaction-overview-diagram.png)](previews/11-interaction-overview-diagram.png)

## Existing diagrams

Two older editable diagrams stay in their original folders:

- [`../ER diagram/database-ER-diagram.drawio`](<../ER diagram/database-ER-diagram.drawio>) — conceptual ER view.
- [`../readme/database-Mapping.drawio`](../readme/database-Mapping.drawio) — UML-to-table mapping with all 21 relations.

The new set adds the standard UML views; it does not replace those two files.

## How to open and edit

1. Open [app.diagrams.net](https://app.diagrams.net), the draw.io desktop app, or the Draw.io VS Code extension.
2. Choose **File → Open from → Device** and pick the `.drawio` file, or drag the file onto the canvas.
3. Edit labels, boxes and connectors directly. Each diagram is one page; use the page tab or **View → Page View** to see the page bounds.
4. Save as `.drawio` to keep the file editable. To refresh the PNG previews, export each file at 2× scale and replace the matching file in `previews/`.

All files share one style: teal `#09555B` and `#0B6F76`, dark blue lines `#0B4D6A`, amber `#D98200` for decisions and notes, and the same markers `«…»` used in the guide.

## What to update when the schema changes

- Add or remove tables, columns, keys or checks in `olympics.sql` first.
- Update the class diagram (02), the ER diagram and the table mapping for schema changes.
- Update the package diagram (04) when a table moves between packages.
- Update the sequence (07), communication (08), activity (09), state machine (10) and interaction overview (11) diagrams when procedure, trigger or transaction behavior changes.
- Keep the guide metadata in `assets/js/data.js` and the table summary in `../README.md` in sync.
- Re-export the PNG files in `previews/` after any diagram change.

## Notes on the model

- The stems `«entity»` and `«association table»` separate base tables from the five M:N association tables (`athlete_games`, `athlete_coach`, `event_referee`, `event_sponsor`, `event_organizer`).
- Class operations in diagram 02 are illustrative domain operations; SQL Server enforces the actual primary keys, foreign keys, unique keys, CHECK constraints, filtered index and trigger.
- Multiplicities read from the source end to the target end. All 21 relations are `1 : 0..*`, except the optional `country` → `sponsor` relation (`0..1 : 0..*`) through `sponsor.home_country_id`.
- Behavior diagrams use `usp_register_result` from the guide's views/security section as the transaction boundary. The procedure inserts a missing `athlete_games` row with `country_id` before inserting `result`.
