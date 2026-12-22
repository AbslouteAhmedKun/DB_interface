/* Shared helpers, sample data access and widget registry for the DBMS visual guide. */
(function (global) {
  'use strict';

  const DB = global.OLYMPICS_DB;
  const DATA = DB.data;

  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

  const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);

  const valueHTML = (value) => (value === null || value === undefined)
    ? '<span class="null">NULL</span>'
    : escapeHTML(value);

  /* columns: array of key strings or {key, label} */
  function tableHTML(columns, rows, options) {
    const opts = options || {};
    const cols = columns.map((column) => (typeof column === 'string' ? { key: column, label: column } : column));
    const list = opts.maxRows ? rows.slice(0, opts.maxRows) : rows;
    const head = cols.map((column) => `<th>${escapeHTML(column.label)}</th>`).join('');
    const body = list.map((row) => {
      const rowClass = opts.rowClass ? opts.rowClass(row) : '';
      const cells = cols.map((column) => `<td>${valueHTML(row[column.key])}</td>`).join('');
      return `<tr${rowClass ? ` class="${rowClass}"` : ''}>${cells}</tr>`;
    }).join('');
    const more = opts.maxRows && rows.length > opts.maxRows
      ? `<tr><td colspan="${cols.length}">… ${rows.length - opts.maxRows} more row(s)</td></tr>` : '';
    const empty = `<tr><td colspan="${cols.length}">No rows</td></tr>`;
    return `<div class="table-wrap"><table class="data-table"><thead><tr>${head}</tr></thead><tbody>${body || empty}${more}</tbody></table></div>`;
  }

  function codeBlock(label, code, extraClass) {
    const classes = extraClass ? `code-block ${extraClass}` : 'code-block';
    return `<div class="${classes}"><div class="code-head"><span>${escapeHTML(label)}</span><button class="copy-btn" type="button" data-copy>Copy</button></div><pre><code>${escapeHTML(code)}</code></pre></div>`;
  }

  const rowCount = (count) => `<span class="row-count">${count} row${count === 1 ? '' : 's'}</span>`;

  /* Lookup helpers over the embedded sample data */
  const byId = (table, key, id) => DATA[table].find((row) => row[key] === id);
  const byName = (table, key, name) => DATA[table].find((row) => row[key] === name);
  const tableDef = (name) => DB.tables.find((table) => table.name === name);
  const sortBy = (key) => (first, second) => (first[key] > second[key] ? 1 : first[key] < second[key] ? -1 : 0);

  /* Format the foreign-key columns and the referenced parent key of a relation. */
  function relationText(relation) {
    const parent = tableDef(relation.parent);
    const primaryKey = parent ? parent.columns.filter((column) => column.pk).map((column) => column.name).join(', ') : '';
    const foreignKey = relation.fk.length > 1 ? `(${relation.fk.join(', ')})` : relation.fk[0];
    const reference = relation.fk.length > 1
      ? `(${relation.parent}(${relation.fk.join(', ')}))`
      : `${relation.parent}(${primaryKey})`;
    return { fk: foreignKey, ref: reference };
  }

  const widgets = [];

  const registerWidget = (name, init) => {
    widgets.push({ name, init });
  };

  const start = () => {
    widgets.forEach(({ name, init }) => {
      try {
        init();
      } catch (error) {
        console.error('Widget failed: ' + name, error);
      }
    });
  };

  global.DBGuide = {
    DB, DATA, $, $$, escapeHTML, valueHTML, tableHTML, codeBlock,
    rowCount, byId, byName, tableDef, sortBy, relationText, registerWidget, start
  };
})(window);
