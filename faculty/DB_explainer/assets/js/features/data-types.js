/* Data types card: SQL types counted from the schema metadata. */
(function (App) {
  'use strict';

  const { $, escapeHTML, DB } = App;

  function initDtypes() {
    const box = $('#dtype-grid');
    if (!box) return;
    const descriptions = {
      INT: '4-byte integer. Surrogate keys (IDENTITY) and id references.',
      SMALLINT: '2-byte integer. Enough for game_year (1896–2200).',
      'VARCHAR(n)': 'Variable-length text up to n characters. Use NVARCHAR for full Unicode.',
      'DECIMAL(p,s)': 'Exact fixed-point number with p digits and s decimals. Used for scores and money.',
      DATE: 'Calendar date: year, month, day.'
    };
    const usage = {};
    DB.tables.forEach((t) => t.columns.forEach((c) => {
      const base = c.type.replace(/\(\d+(,\s*\d+)?\)/, '(n)').replace('DECIMAL(n)', 'DECIMAL(p,s)');
      const key = base === 'DECIMAL(p,s)' ? 'DECIMAL(p,s)' : base;
      usage[key] = usage[key] || { count: 0, examples: [] };
      usage[key].count += 1;
      if (usage[key].examples.length < 3) usage[key].examples.push(`${t.name}.${c.name}`);
    }));
    const order = ['INT', 'SMALLINT', 'VARCHAR(n)', 'DECIMAL(p,s)', 'DATE'];
    box.innerHTML = order.filter((k) => usage[k]).map((k) =>
      `<div class="dtype-card"><b>${escapeHTML(k)}</b><span>${escapeHTML(descriptions[k] || '')}</span><span class="mini">${usage[k].count} column(s) — e.g. ${usage[k].examples.map(escapeHTML).join(', ')}</span></div>`
    ).join('');
  }

  App.registerWidget('dtypes', initDtypes);
})(window.DBGuide);
