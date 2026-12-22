/* B+ tree index visual with key search and page statistics. */
(function (App) {
  'use strict';

  const { $, escapeHTML } = App;

  function initBtree() {
    const box = $('#btree-widget');
    if (!box) return;
    const keys = ['Faith Kipyegon', 'Leon Marchand', 'Noah Lyles', 'Shelly-Ann Fraser-Pryce', 'Yui Ohashi'];
    const rootKeys = ['Leon Marchand', 'Shelly-Ann Fraser-Pryce'];
    const leaves = [
      { x: 16, w: 172, keys: ['Faith Kipyegon'] },
      { x: 246, w: 232, keys: ['Leon Marchand', 'Noah Lyles'] },
      { x: 512, w: 232, keys: ['Shelly-Ann Fraser-Pryce', 'Yui Ohashi'] }
    ];
    const root = { x: 220, y: 22, w: 320, h: 52 };
    const leafY = 168, leafH = 62;
    let selected = keys[1];

    function leafIndex(key) {
      if (key < rootKeys[0]) return 0;
      if (key < rootKeys[1]) return 1;
      return 2;
    }

    function render() {
      const li = leafIndex(selected);
      const leaf = leaves[li];
      let svg = '<svg viewBox="0 0 760 260" class="btree-svg" role="img" aria-label="B plus tree index search for ' + escapeHTML(selected) + '">';
      // connectors
      svg += `<line class="tree-edge${li === 0 ? ' active' : ''}" x1="290" y1="${root.y + root.h}" x2="${leaves[0].x + leaves[0].w / 2}" y2="${leafY}"/>`;
      svg += `<line class="tree-edge${li === 1 ? ' active' : ''}" x1="380" y1="${root.y + root.h}" x2="${leaves[1].x + leaves[1].w / 2}" y2="${leafY}"/>`;
      svg += `<line class="tree-edge${li === 2 ? ' active' : ''}" x1="470" y1="${root.y + root.h}" x2="${leaves[2].x + leaves[2].w / 2}" y2="${leafY}"/>`;
      // root
      svg += `<g class="tree-node active"><rect x="${root.x}" y="${root.y}" width="${root.w}" height="${root.h}" rx="10"/>` +
        `<line x1="${root.x + root.w / 3}" y1="${root.y}" x2="${root.x + root.w / 3}" y2="${root.y + root.h}" stroke="#7fa6aa" stroke-width="1"/>` +
        `<line x1="${root.x + 2 * root.w / 3}" y1="${root.y}" x2="${root.x + 2 * root.w / 3}" y2="${root.y + root.h}" stroke="#7fa6aa" stroke-width="1"/>` +
        `<text x="${root.x + root.w / 6}" y="${root.y + 31}" font-size="9">‹ Leon Marchand</text>` +
        `<text x="${root.x + root.w / 2}" y="${root.y + 31}" font-size="9">‹ Shelly-Ann F.</text>` +
        `<text x="${root.x + 5 * root.w / 6}" y="${root.y + 31}" font-size="9">≥ …</text></g>`;
      // leaves
      leaves.forEach((lf, idx) => {
        svg += `<g class="tree-node${idx === li ? ' active' : ''}"><rect x="${lf.x}" y="${leafY}" width="${lf.w}" height="${leafH}" rx="10"/>`;
        const n = lf.keys.length;
        lf.keys.forEach((k, i) => {
          const y = n === 1 ? leafY + 36 : leafY + 25 + i * 18;
          svg += `<text x="${lf.x + lf.w / 2}" y="${y}" class="${idx === li && k === selected ? 'tree-key-hit' : ''}">${escapeHTML(k)}</text>`;
        });
        svg += '</g>';
      });
      svg += '</svg>';

      box.innerHTML = `
        <div class="btree-controls"><label for="btree-select">Teaching index on <code>athlete(athlete_name)</code> — search for:</label>
          <select id="btree-select">${keys.map((k) => `<option value="${escapeHTML(k)}"${k === selected ? ' selected' : ''}>${escapeHTML(k)}</option>`).join('')}</select></div>
        ${svg}
        <div class="btree-stats">
          <div class="btree-stat"><b>${escapeHTML(selected)}</b><span>search key · visible in orange</span></div>
          <div class="btree-stat"><b>Root → leaf ${li + 1}</b><span>B+ tree levels: root internal node + leaf</span></div>
          <div class="btree-stat"><b>2 index pages + 1 row</b><span>index seek cost on this 5-row sample</span></div>
          <div class="btree-stat"><b>≤ 5 vs ≤ 1,000,000</b><span>rows scanned: linear scan vs logarithmic index seek</span></div>
        </div>
        <p class="mini btree-note">The schema has no index on athlete_name — this is a teaching example. The real filtered index in <code>olympics.sql</code> is <code>ux_organizer_email</code> on <code>organizer(organizer_email) WHERE organizer_email IS NOT NULL</code>; primary keys also create clustered B-tree indexes.</p>`;
      $('#btree-select', box).addEventListener('change', (e) => { selected = e.target.value; render(); });
    }
    render();
  }

  App.registerWidget('btree', initBtree);
})(window.DBGuide);
