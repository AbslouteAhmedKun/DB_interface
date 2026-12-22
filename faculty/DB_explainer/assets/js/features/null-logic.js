/* NULL logic widget with the three-valued truth table. */
(function (App) {
  'use strict';

  const { $ } = App;

  function initNull() {
    const box = $('#null-widget');
    if (!box) return;
    let a = 'TRUE';
    let b = 'UNKNOWN';
    const values = ['TRUE', 'FALSE', 'UNKNOWN'];
    const and3 = (x, y) => (x === 'FALSE' || y === 'FALSE' ? 'FALSE' : x === 'TRUE' && y === 'TRUE' ? 'TRUE' : 'UNKNOWN');
    const or3 = (x, y) => (x === 'TRUE' || y === 'TRUE' ? 'TRUE' : x === 'FALSE' && y === 'FALSE' ? 'FALSE' : 'UNKNOWN');
    const not3 = (x) => (x === 'TRUE' ? 'FALSE' : x === 'FALSE' ? 'TRUE' : 'UNKNOWN');
    const cell = (x) => `<td class="tv-${x.toLowerCase()}">${x}</td>`;

    function render() {
      const rows = [];
      values.forEach((x) => values.forEach((y) => {
        rows.push(`<tr${x === a && y === b ? ' class="row-warn"' : ''}><td><code>${x}</code></td><td><code>${y}</code></td>${cell(and3(x, y))}${cell(or3(x, y))}${cell(not3(x))}</tr>`);
      }));
      box.innerHTML = `
        <div class="null-controls">
          <label>A = <select id="null-a">${values.map((v) => `<option value="${v}"${v === a ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
          <label>B = <select id="null-b">${values.map((v) => `<option value="${v}"${v === b ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        </div>
        <table class="tv-table">
          <caption class="mini tv-caption">Three-valued truth table (UNKNOWN represents a condition that involves NULL)</caption>
          <thead><tr><th>A</th><th>B</th><th>A AND B</th><th>A OR B</th><th>NOT A</th></tr></thead>
          <tbody>${rows.join('')}</tbody>
        </table>
        <div class="null-live">
          <p>Selected: <code>A = ${a}, B = ${b}</code> → <code>A AND B = ${and3(a, b)}</code>, <code>A OR B = ${or3(a, b)}</code>, <code>NOT A = ${not3(a)}</code>.</p>
          <p class="null-live-note">A row in <code>sponsor</code> with <code>home_country_id = NULL</code>:<br><code>home_country_id = 1</code> → UNKNOWN · <code>home_country_id &lt;&gt; 1</code> → UNKNOWN · <code>home_country_id IS NULL</code> → TRUE.</p>
        </div>`;
      $('#null-a', box).addEventListener('change', (e) => { a = e.target.value; render(); });
      $('#null-b', box).addEventListener('change', (e) => { b = e.target.value; render(); });
    }
    render();
  }

  App.registerWidget('null logic', initNull);
})(window.DBGuide);
