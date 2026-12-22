/* Query builder: live SELECT generator on the sample data. */
(function (App) {
  'use strict';

  const { $, $$, escapeHTML, tableHTML, codeBlock, rowCount, tableDef, DB, DATA } = App;

  function initBuilder() {
    const box = $('#query-builder');
    if (!box) return;
    const populated = ['country', 'sport', 'games', 'athlete', 'athlete_games', 'event', 'result'];
    const isNumeric = (type) => /^(INT|SMALLINT|DECIMAL)/.test(type || '');
    const pkOf = (table) => {
      const col = tableDef(table).columns.find((c) => c.pk);
      return col ? col.name : tableDef(table).columns[0].name;
    };

    let base = 'athlete';
    let related = 'athlete_games';
    let join = 'INNER';
    let cols = null;
    let whereCol = '';
    let op = '=';
    let whereVal = '';
    let orderCol = '';
    let dir = 'ASC';

    function relatedOptions(baseName) {
      const out = [];
      const seen = new Set();
      DB.relations.forEach((r) => {
        if (r.fk.length !== 1) return;
        let other = null;
        if (r.parent === baseName && r.child !== baseName) other = r.child;
        else if (r.child === baseName && r.parent !== baseName) other = r.parent;
        if (!other || !populated.includes(other) || seen.has(other)) return;
        seen.add(other);
        out.push({ table: other, label: other + '  (via ' + r.fk[0] + ')' });
      });
      return out;
    }

    function columnSpecs() {
      const baseCols = tableDef(base).columns.map((c) => ({
        table: base, alias: 'a', col: c.name, key: 'a.' + c.name, type: c.type
      }));
      let relCols = [];
      if (related !== 'NONE') {
        relCols = tableDef(related).columns.map((c) => ({
          table: related, alias: 'b', col: c.name, key: 'b.' + c.name, type: c.type
        }));
      }
      const baseNames = new Set(baseCols.map((c) => c.col));
      const relNames = new Set(relCols.map((c) => c.col));
      const all = baseCols.concat(relCols);
      all.forEach((c) => {
        const otherNames = c.alias === 'a' ? relNames : baseNames;
        c.label = otherNames.has(c.col) ? c.col + ' (' + c.table + ')' : c.col;
      });
      return all;
    }

    function defaultCols() {
      const all = columnSpecs();
      const picks = all.filter((c) => c.alias === 'a').slice(0, 2).map((c) => c.key);
      if (related !== 'NONE') {
        const firstRel = all.find((c) => c.alias === 'b');
        if (firstRel) picks.push(firstRel.key);
      }
      return picks;
    }
    if (!cols) cols = defaultCols();

    function joinInfo() {
      if (related === 'NONE') return null;
      const rel = DB.relations.find((r) => r.fk.length === 1 &&
        ((r.parent === base && r.child === related) || (r.child === base && r.parent === related)));
      if (!rel) return null;
      return { fk: rel.fk[0], pk: pkOf(rel.parent), baseIsParent: rel.parent === base };
    }

    function buildRows(info) {
      const baseRows = DATA[base] || [];
      if (!info) {
        return baseRows.map((r) => {
          const o = {};
          tableDef(base).columns.forEach((c) => { o['a.' + c.name] = r[c.name]; });
          return o;
        });
      }
      const relRows = DATA[related] || [];
      const baseCols = tableDef(base).columns;
      const relCols = tableDef(related).columns;
      const out = [];
      baseRows.forEach((r) => {
        const aVals = {};
        baseCols.forEach((c) => { aVals['a.' + c.name] = r[c.name]; });
        let matches;
        if (info.baseIsParent) {
          const keyVal = r[info.pk];
          matches = relRows.filter((rr) => rr[info.fk] === keyVal);
        } else {
          const fkVal = r[info.fk];
          matches = relRows.filter((rr) => rr[info.pk] === fkVal);
        }
        if (!matches.length) {
          if (join === 'LEFT') {
            const o = Object.assign({}, aVals);
            relCols.forEach((c) => { o['b.' + c.name] = null; });
            out.push(o);
          }
          return;
        }
        matches.forEach((rr) => {
          const o = Object.assign({}, aVals);
          relCols.forEach((c) => { o['b.' + c.name] = rr[c.name]; });
          out.push(o);
        });
      });
      return out;
    }

    const sqlLiteral = (raw, numeric) => (numeric ? String(Number(raw)) : "'" + String(raw).replace(/'/g, "''") + "'");

    function passes(row, spec) {
      const v = row[spec.key];
      if (op === 'IS NULL') return v === null || v === undefined;
      if (op === 'IS NOT NULL') return v !== null && v !== undefined;
      if (v === null || v === undefined) return false;
      if (op === 'LIKE') {
        const pattern = whereVal.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.');
        return new RegExp('^' + pattern + '$', 'i').test(String(v));
      }
      const numeric = isNumeric(spec.type);
      let cmp;
      if (numeric) {
        const right = Number(whereVal.trim());
        if (!Number.isFinite(right)) return false;
        const left = Number(v);
        cmp = left < right ? -1 : left > right ? 1 : 0;
      } else {
        const left = String(v).toLowerCase();
        const right = whereVal.trim().toLowerCase();
        cmp = left < right ? -1 : left > right ? 1 : 0;
      }
      if (op === '=') return cmp === 0;
      if (op === '<>') return cmp !== 0;
      if (op === '<') return cmp < 0;
      if (op === '<=') return cmp <= 0;
      if (op === '>') return cmp > 0;
      if (op === '>=') return cmp >= 0;
      return true;
    }

    function updateOutput() {
      const out = $('#qb-output', box);
      if (!out) return;
      const all = columnSpecs();
      const byKey = {};
      all.forEach((c) => { byKey[c.key] = c; });
      const selectedSpecs = cols.map((k) => byKey[k]).filter(Boolean);
      const valInput = $('#qb-where-val', box);
      const nullOp = op === 'IS NULL' || op === 'IS NOT NULL';
      if (valInput) valInput.disabled = !whereCol || nullOp;
      if (!selectedSpecs.length) {
        out.innerHTML = '<p class="note">Select at least one column to build a SQL query.</p>';
        return;
      }
      const info = joinInfo();
      let fromSQL = base + ' AS a';
      if (info) {
        const on = info.baseIsParent ? 'b.' + info.fk + ' = a.' + info.pk : 'a.' + info.fk + ' = b.' + info.pk;
        fromSQL += '\n' + join + ' JOIN ' + related + ' AS b ON ' + on;
      }
      const wSpec = whereCol ? byKey[whereCol] : null;
      const useFilter = !!(wSpec && (nullOp || whereVal.trim() !== ''));
      let whereClause = '';
      if (useFilter) {
        if (nullOp) whereClause = wSpec.alias + '.' + wSpec.col + ' ' + op;
        else whereClause = wSpec.alias + '.' + wSpec.col + ' ' + op + ' ' + sqlLiteral(whereVal.trim(), isNumeric(wSpec.type));
      }
      const selectSQL = selectedSpecs.map((c) => c.alias + '.' + c.col).join(', ');
      let sql = 'SELECT ' + selectSQL + '\nFROM ' + fromSQL;
      if (whereClause) sql += '\nWHERE ' + whereClause;
      if (orderCol && byKey[orderCol]) sql += '\nORDER BY ' + orderCol + ' ' + dir;
      sql += ';';

      let rows = buildRows(info);
      if (useFilter) rows = rows.filter((row) => passes(row, wSpec));
      if (orderCol && byKey[orderCol]) {
        const oKey = orderCol;
        rows = rows.slice().sort((x, y) => {
          const a = x[oKey], b = y[oKey];
          const aNull = a === null || a === undefined;
          const bNull = b === null || b === undefined;
          if (aNull && bNull) return 0;
          if (aNull) return dir === 'ASC' ? -1 : 1;
          if (bNull) return dir === 'ASC' ? 1 : -1;
          let cmp;
          if (typeof a === 'number' && typeof b === 'number') cmp = a - b;
          else cmp = String(a).toLowerCase().localeCompare(String(b).toLowerCase());
          return dir === 'ASC' ? cmp : -cmp;
        });
      }
      const resultCols = selectedSpecs.map((c) => ({ key: c.label, label: c.label }));
      const resultRows = rows.map((row) => {
        const o = {};
        selectedSpecs.forEach((c) => { o[c.label] = row[c.key]; });
        return o;
      });
      out.innerHTML = `
        <div class="qb-sql">${codeBlock('Generated SQL — runs on the sample rows as you change controls', sql)}</div>
        <div class="qb-result-head"><h4>Result</h4>${rowCount(resultRows.length)}</div>
        ${tableHTML(resultCols, resultRows)}`;
    }

    function render() {
      const all = columnSpecs();
      const relOpts = relatedOptions(base);
      if (related !== 'NONE' && !relOpts.some((o) => o.table === related)) related = relOpts.length ? relOpts[0].table : 'NONE';
      const validCols = cols.filter((k) => all.some((c) => c.key === k));
      if (!validCols.length) cols = defaultCols();
      const ops = ['=', '<>', '>', '<', '>=', '<=', 'LIKE', 'IS NULL', 'IS NOT NULL'];
      box.innerHTML = `
        <div class="qb-grid">
          <div class="qb-field"><label for="qb-base">Base table</label><select id="qb-base">${populated.map((t) => `<option value="${t}"${t === base ? ' selected' : ''}>${t}${DATA[t].length ? ' · ' + DATA[t].length + ' rows' : ' · no sample rows'}</option>`).join('')}</select></div>
          <div class="qb-field"><label for="qb-related">Join table (optional)</label><select id="qb-related"><option value="NONE"${related === 'NONE' ? ' selected' : ''}>No join</option>${relOpts.map((o) => `<option value="${o.table}"${o.table === related ? ' selected' : ''}>${escapeHTML(o.label)}</option>`).join('')}</select></div>
          <div class="qb-field"><label for="qb-join">Join type</label><select id="qb-join"${related === 'NONE' ? ' disabled' : ''}><option value="INNER"${join === 'INNER' ? ' selected' : ''}>INNER JOIN</option><option value="LEFT"${join === 'LEFT' ? ' selected' : ''}>LEFT JOIN</option></select></div>
          <div class="qb-field"><label for="qb-op">Filter operator</label><select id="qb-op">${ops.map((o) => `<option value="${escapeHTML(o)}"${o === op ? ' selected' : ''}>${escapeHTML(o)}</option>`).join('')}</select></div>
        </div>
        <div class="qb-grid">
          <div class="qb-field"><label for="qb-where-col">Filter column</label><select id="qb-where-col"><option value=""${whereCol === '' ? ' selected' : ''}>No filter</option>${all.map((c) => `<option value="${escapeHTML(c.key)}"${c.key === whereCol ? ' selected' : ''}>${escapeHTML(c.label)}</option>`).join('')}</select></div>
          <div class="qb-field"><label for="qb-where-val">Filter value</label><input id="qb-where-val" type="text" value="${escapeHTML(whereVal)}" placeholder="e.g. 1995-01-01 or gold"></div>
          <div class="qb-field"><label for="qb-order">Sort by</label><select id="qb-order"><option value=""${orderCol === '' ? ' selected' : ''}>No sort</option>${all.map((c) => `<option value="${escapeHTML(c.key)}"${c.key === orderCol ? ' selected' : ''}>${escapeHTML(c.label)}</option>`).join('')}</select></div>
          <div class="qb-field"><label for="qb-dir">Sort direction</label><select id="qb-dir"><option value="ASC"${dir === 'ASC' ? ' selected' : ''}>ASC</option><option value="DESC"${dir === 'DESC' ? ' selected' : ''}>DESC</option></select></div>
        </div>
        <div class="qb-cols"><span class="qb-cols-label">Columns to show</span>${all.map((c) => `<label><input type="checkbox" data-qb-col="${escapeHTML(c.key)}"${cols.includes(c.key) ? ' checked' : ''}> ${escapeHTML(c.label)}</label>`).join('')}</div>
        <div id="qb-output"></div>`;

      $('#qb-base', box).addEventListener('change', (e) => {
        base = e.target.value;
        const opts = relatedOptions(base);
        related = opts.length ? opts[0].table : 'NONE';
        whereCol = ''; orderCol = ''; whereVal = ''; op = '=';
        cols = defaultCols();
        render();
      });
      $('#qb-related', box).addEventListener('change', (e) => {
        related = e.target.value;
        whereCol = ''; orderCol = '';
        cols = defaultCols();
        render();
      });
      $('#qb-join', box).addEventListener('change', (e) => { join = e.target.value; updateOutput(); });
      $('#qb-op', box).addEventListener('change', (e) => { op = e.target.value; updateOutput(); });
      $('#qb-where-col', box).addEventListener('change', (e) => { whereCol = e.target.value; updateOutput(); });
      $('#qb-where-val', box).addEventListener('input', (e) => { whereVal = e.target.value; updateOutput(); });
      $('#qb-order', box).addEventListener('change', (e) => { orderCol = e.target.value; updateOutput(); });
      $('#qb-dir', box).addEventListener('change', (e) => { dir = e.target.value; updateOutput(); });
      $$('[data-qb-col]', box).forEach((cb) => cb.addEventListener('change', () => {
        cols = $$('[data-qb-col]', box).filter((x) => x.checked).map((x) => x.dataset.qbCol);
        updateOutput();
      }));
      updateOutput();
    }
    render();
  }

  App.registerWidget('builder', initBuilder);
})(window.DBGuide);
