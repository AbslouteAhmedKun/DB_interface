/* Integrity counters and the constraint catalogue. */
(function (App) {
  'use strict';

  const { $, escapeHTML, tableHTML, relationText, DB } = App;

  function initConstraints() {
    const cardsBox = $('#integrity-cards');
    const catBox = $('#constraint-catalogue');
    if (!cardsBox || !catBox) return;

    const notNull = DB.tables.reduce((n, t) => n + t.columns.filter((c) => !c.nullable).length, 0);
    const identity = DB.tables.reduce((n, t) => n + t.columns.filter((c) => c.identity).length, 0);
    const uniques = DB.tables.reduce((n, t) => n + t.uniques.length, 0);
    const checks = DB.tables.reduce((n, t) => n + t.checks.length, 0);
    const filtered = DB.tables.reduce((n, t) => n + t.indexes.filter((i) => i.unique).length, 0);
    const compositePK = DB.tables.filter((t) => t.columns.filter((c) => c.pk).length > 1).length;
    const compositeFK = DB.relations.filter((r) => r.fk.length > 1).length;

    const cards = [
      [DB.tables.length, 'Primary keys', 'One per table; ' + compositePK + ' are composite keys. Never NULL, never duplicate. Tested with 16 PK tests.'],
      [DB.relations.length, 'Foreign keys', 'Referential links across 16 tables. ' + compositeFK + ' are composite keys on result. 21 rejection tests.'],
      [uniques, 'Unique constraints', 'country_name, sport_name, (game_year, season), two on event, company_name. 5 direct tests; the event(event_id, games_id) candidate key is covered by its PK test.'],
      [checks, 'CHECK rules', 'Year range, season values, positive rank, medal list, non-negative amount/price/quantity. All 7 tested.'],
      [notNull, 'NOT NULL columns', 'Required values. The 37 non-identity columns each have a NULL-rejection test; the ' + identity + ' identity keys are NOT NULL implicitly.'],
      [filtered, 'Filtered unique index', 'ux_organizer_email: unique emails only where organizer_email IS NOT NULL. Tested with error 2601.'],
      [compositeFK, 'Composite foreign keys', 'Both on result: (event_id, games_id) → event and (athlete_id, games_id) → athlete_games keep the Games consistent.'],
      [DB.meta.tests, 'Constraint rejection tests', 'Every rule proven by an invalid row in constraint_tests.sql: 87 tests run, 87 passed, fixtures rolled back.']
    ];
    cardsBox.innerHTML = cards.map((c) =>
      `<article class="card int-card"><span class="int-num">${c[0]}</span><span class="int-name">${escapeHTML(c[1])}</span><p>${escapeHTML(c[2])}</p></article>`
    ).join('');

    const uniqueRows = DB.tables.flatMap((t) => t.uniques.map((u) =>
      `<div class="cg-row"><span class="cg-tag">${t.name}</span> <code>(${escapeHTML(u.join(', '))})</code></div>`
    )).join('');
    const checkRows = DB.tables.flatMap((t) => t.checks.map((ch) =>
      `<div class="cg-row"><span class="cg-tag">${t.name}</span> <code>${escapeHTML(ch.expr)}</code></div>`
    )).join('');
    const indexRows = DB.tables.flatMap((t) => t.indexes.map((ix) =>
      `<div class="cg-row"><span class="cg-tag">${t.name}</span> <code>${ix.unique ? 'UNIQUE ' : ''}INDEX ${escapeHTML(ix.name)} (${escapeHTML(ix.cols.join(', '))}) WHERE ${escapeHTML(ix.filter)}</code></div>`
    )).join('');
    const fkRows = DB.relations.map((rel) => {
      const t = relationText(rel);
      return { child: rel.child, cols: rel.fk.join(', '), parent: rel.parent, parentKey: rel.parent === 'event' && rel.fk.length > 1 ? '(event_id, games_id)' : rel.fk.length > 1 ? `(${rel.fk.join(', ')})` : '(PK)', card: `${rel.parentCard} : ${rel.childCard}`, optional: rel.fk.includes('home_country_id') ? 'Optional (NULL allowed)' : 'Required' };
    });

    catBox.innerHTML = `
      <div class="cat-grid">
        <div class="constraint-group"><h4>UNIQUE constraints (${uniques})</h4>${uniqueRows}</div>
        <div class="constraint-group"><h4>CHECK constraints (${checks})</h4>${checkRows}</div>
        <div class="constraint-group"><h4>Filtered unique index (${filtered})</h4>${indexRows}<div class="cg-row"><span class="cg-tag">note</span> The filtered index is not a table constraint, but it behaves like a partial unique rule.</div></div>
      </div>
      <h4 class="constraint-table-title">All ${DB.relations.length} foreign keys</h4>
      ${tableHTML([{ key: 'child', label: 'Child table' }, { key: 'cols', label: 'FK columns' }, { key: 'parent', label: 'Parent table' }, { key: 'parentKey', label: 'References' }, { key: 'card', label: 'Parent : child' }, { key: 'optional', label: 'Nullability' }], fkRows)}`;
  }

  App.registerWidget('constraints', initConstraints);
})(window.DBGuide);
