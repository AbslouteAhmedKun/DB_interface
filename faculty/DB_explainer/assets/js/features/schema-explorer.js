/* Schema explorer: interactive table map, table list and table details. */
(function (App) {
  'use strict';

  const { $, $$, escapeHTML, tableHTML, tableDef, relationText, DB, DATA } = App;

  function initSchema() {
    const mapBox = $('#schema-map');
    const listBox = $('#table-list');
    const detailBox = $('#table-detail');
    if (!mapBox || !listBox || !detailBox) return;

    let selected = 'result';
    let hoverRel = null;
    let filter = '';
    const W = 148, H = 48;

    function relationPath(rel) {
      const child = tableDef(rel.child);
      const parent = tableDef(rel.parent);
      const ax = child.pos.x + W / 2, ay = child.pos.y + H / 2;
      const bx = parent.pos.x + W / 2, by = parent.pos.y + H / 2;
      const dx = bx - ax, dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      const bend = Math.min(70, len * 0.16);
      const cx = (ax + bx) / 2 + (-dy / len) * bend;
      const cy = (ay + by) / 2 + (dx / len) * bend;
      const lx = 0.25 * ax + 0.5 * cx + 0.25 * bx;
      const ly = 0.25 * ay + 0.5 * cy + 0.25 * by;
      return {
        d: `M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`,
        lx, ly
      };
    }

    function renderMap() {
      let edges = '';
      let labels = '';
      DB.relations.forEach((rel, idx) => {
        const geo = relationPath(rel);
        const active = selected === rel.parent || selected === rel.child || hoverRel === idx;
        edges += `<path class="schema-edge${active ? ' active' : ''}" data-idx="${idx}" d="${geo.d}" marker-end="url(#fk-arrow)"/>`;
        edges += `<path class="schema-edge hit" data-idx="${idx}" d="${geo.d}"/>`;
        labels += `<text class="edge-label${active ? ' active' : ''}" data-idx="${idx}" x="${geo.lx.toFixed(1)}" y="${geo.ly.toFixed(1)}" text-anchor="middle">${escapeHTML(rel.fk.join(', '))}</text>`;
      });
      let nodes = '';
      DB.tables.forEach((table) => {
        const cls = `${table.kind === 'association' ? 'node-assoc ' : ''}${selected === table.name ? 'active' : ''}`;
        nodes += `<g class="schema-node ${cls}" data-table="${table.name}" tabindex="0" role="button" aria-label="Table ${table.name} (${table.columns.length} columns)">` +
          `<title>${table.name} — click to inspect</title>` +
          `<rect x="${table.pos.x}" y="${table.pos.y}" width="${W}" height="${H}" rx="12"/>` +
          `<text x="${table.pos.x + W / 2}" y="${table.pos.y + 21}">${escapeHTML(table.name)}</text>` +
          `<text class="node-sub" x="${table.pos.x + W / 2}" y="${table.pos.y + 35}">${table.columns.length} cols${table.kind === 'association' ? ' · assoc' : ''}</text></g>`;
      });
      mapBox.innerHTML = `<svg viewBox="0 0 1340 760" role="group" aria-label="Schema map: 16 tables and 21 foreign keys">` +
        `<defs><marker id="fk-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#7d9ca0"/></marker>` +
        `<marker id="fk-arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#d98200"/></marker></defs>` +
        `<g>${edges}</g><g>${labels}</g><g>${nodes}</g></svg>`;

      $$('.schema-node', mapBox).forEach((node) => {
        node.addEventListener('click', () => selectTable(node.dataset.table));
        node.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectTable(node.dataset.table); }
        });
      });
      $$('.schema-edge.hit', mapBox).forEach((edge) => {
        edge.addEventListener('mouseenter', () => { hoverRel = Number(edge.dataset.idx); applyEdgeClasses(); });
        edge.addEventListener('mouseleave', () => { hoverRel = null; applyEdgeClasses(); });
      });
    }

    function applyEdgeClasses() {
      if (!mapBox) return;
      $$('.schema-edge:not(.hit)', mapBox).forEach((edge) => {
        const idx = Number(edge.dataset.idx);
        const rel = DB.relations[idx];
        const active = selected === rel.parent || selected === rel.child || hoverRel === idx;
        edge.classList.toggle('active', active);
        edge.classList.toggle('dim', !active && selected !== null);
        edge.setAttribute('marker-end', active ? 'url(#fk-arrow-active)' : 'url(#fk-arrow)');
      });
      $$('.edge-label', mapBox).forEach((label) => {
        const idx = Number(label.dataset.idx);
        const rel = DB.relations[idx];
        const active = selected === rel.parent || selected === rel.child || hoverRel === idx;
        label.classList.toggle('active', active);
      });
    }

    function renderList() {
      const q = filter.trim().toLowerCase();
      const keep = (t) => !q || t.name.toLowerCase().includes(q);
      const core = DB.tables.filter((t) => t.kind !== 'association' && keep(t));
      const assoc = DB.tables.filter((t) => t.kind === 'association' && keep(t));
      const group = (label, tables) => (tables.length ? `<div class="table-list-label">${label}</div>` + tables.map((t) =>
        `<button class="table-btn${selected === t.name ? ' active' : ''}" type="button" data-table="${t.name}" aria-pressed="${selected === t.name}">` +
        `<span>${t.kind === 'association' ? '<i class="assoc-dot"></i>' : ''}${t.name}</span><span class="t-meta">${t.columns.length} cols</span></button>`
      ).join('') : '');
      listBox.innerHTML = (group('Core tables', core) + group('Association tables', assoc)) || '<div class="sample-empty">No table matches that filter.</div>';
      $$('.table-btn', listBox).forEach((btn) => btn.addEventListener('click', () => selectTable(btn.dataset.table)));
    }

    function selectTable(name) {
      selected = name;
      hoverRel = null;
      renderMap();
      renderList();
      renderDetail(name);
    }

    function renderDetail(name) {
      const table = tableDef(name);
      if (!table) return;
      const pk = table.columns.filter((c) => c.pk).map((c) => c.name);
      const outgoing = DB.relations.filter((r) => r.child === name);
      const incoming = DB.relations.filter((r) => r.parent === name);

      const colRows = table.columns.map((col) => {
        const badges = [];
        if (col.pk) badges.push('<span class="badge pk">PK</span>');
        if (col.fk) badges.push('<span class="badge fk">FK</span>');
        if (col.unique) badges.push('<span class="badge uq">UNIQUE</span>');
        if (col.uniqueIndex) badges.push('<span class="badge uq">UNIQUE index</span>');
        if (col.identity) badges.push('<span class="badge dim">IDENTITY</span>');
        return `<tr><td><code>${col.name}</code></td><td><code>${col.type}</code></td><td>${col.nullable ? '<span class="badge nullable">NULL</span>' : '<span class="badge nn">NOT NULL</span>'}</td><td>${badges.join(' ') || '—'}</td></tr>`;
      }).join('');

      let constraintHTML = '';
      constraintHTML += `<div class="constraint-line"><strong>Primary key:</strong> <code>(${pk.join(', ')})</code></div>`;
      table.uniques.forEach((u) => {
        constraintHTML += `<div class="constraint-line"><strong>Unique key:</strong> <code>(${u.join(', ')})</code> <span class="badge uq">UNIQUE</span></div>`;
      });
      table.checks.forEach((ch) => {
        constraintHTML += `<div class="constraint-line"><strong>CHECK</strong> <span class="row-count">${escapeHTML(ch.name)}</span> <code>${escapeHTML(ch.expr)}</code></div>`;
      });
      table.indexes.forEach((ix) => {
        constraintHTML += `<div class="constraint-line"><strong>Index</strong> <span class="row-count">${escapeHTML(ix.name)}</span> <code>${ix.unique ? 'UNIQUE ' : ''}(${escapeHTML(ix.cols.join(', '))})${ix.filter ? ' WHERE ' + escapeHTML(ix.filter) : ''}</code></div>`;
      });

      const relHTML = outgoing.map((rel) => {
        const t = relationText(rel);
        return `<li><button class="rel-goto" type="button" data-goto="${rel.parent}">${escapeHTML(t.fk)} → ${escapeHTML(rel.parent)}</button> ${escapeHTML(rel.note)} <span class="row-count">${escapeHTML(rel.parentCard)} : ${escapeHTML(rel.childCard)}</span></li>`;
      }).join('');
      const incomingHTML = incoming.map((rel) =>
        `<li><button class="rel-goto" type="button" data-goto="${rel.child}">${escapeHTML(rel.child)}.${escapeHTML(rel.fk.join(', '))} → this table</button> ${escapeHTML(rel.note)} <span class="row-count">${escapeHTML(rel.parentCard)} : ${escapeHTML(rel.childCard)}</span></li>`
      ).join('');

      const rows = DATA[name] || [];
      const sampleHTML = rows.length
        ? tableHTML(table.columns.map((c) => c.name), rows)
        : '<div class="sample-empty">This table has no rows in <code>sample_data.sql</code>. Its structure and constraints are complete, and <code>constraint_tests.sql</code> exercises it with temporary fixture rows.</div>';

      detailBox.innerHTML = `
        <div class="detail-head"><h3>${table.name}</h3><span><span class="badge ${table.kind === 'association' ? 'assoc' : 'dim'}">${table.kind === 'association' ? 'association table' : 'table'}</span> <span class="row-count">${table.columns.length} columns</span></span></div>
        <p class="detail-note">${escapeHTML(table.notes)}</p>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Column</th><th>Type</th><th>Nullability</th><th>Keys</th></tr></thead><tbody>${colRows}</tbody></table></div>
        <div class="detail-section"><h4>Keys &amp; constraints</h4>${constraintHTML}</div>
        ${relHTML ? `<div class="detail-section"><h4>Foreign keys (this table → parent)</h4><ul class="rel-list">${relHTML}</ul></div>` : ''}
        ${incomingHTML ? `<div class="detail-section"><h4>Referenced by</h4><ul class="rel-list">${incomingHTML}</ul></div>` : ''}
        <div class="detail-section"><h4>Sample rows</h4>${sampleHTML}</div>`;
      $$('[data-goto]', detailBox).forEach((btn) => btn.addEventListener('click', () => selectTable(btn.dataset.goto)));
    }

    renderMap();
    renderList();
    renderDetail(selected);
    const search = $('#schema-search');
    if (search) search.addEventListener('input', () => { filter = search.value; renderList(); });
  }

  App.registerWidget('schema', initSchema);
})(window.DBGuide);
