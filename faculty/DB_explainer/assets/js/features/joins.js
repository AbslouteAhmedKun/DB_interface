/* Join types widget with Venn diagrams, SQL and result tables. */
(function (App) {
  'use strict';

  const { $, $$, escapeHTML, tableHTML, codeBlock, rowCount, DATA } = App;

  function initJoins() {
    const box = $('#joins-widget');
    if (!box) return;

    const gameRows = DATA.games.flatMap((g) => {
      const evs = DATA.event.filter((e) => e.games_id === g.games_id);
      if (!evs.length) return [{ game_year: g.game_year, season: g.season, event_name: null }];
      return evs.map((e) => ({ game_year: g.game_year, season: g.season, event_name: e.event_name }));
    }).sort((a, b) => (b.game_year - a.game_year) || String(a.event_name || '').localeCompare(String(b.event_name || '')));
    const innerRows = gameRows.filter((r) => r.event_name !== null);
    const selfRows = [];
    DATA.event.forEach((a, i) => DATA.event.forEach((b, j) => {
      if (i < j && a.event_name === b.event_name) selfRows.push({ event_name: a.event_name, gender_a: a.gender_category, gender_b: b.gender_category });
    }));
    const crossRows = DATA.country.flatMap((c) => DATA.sport.map((s) => ({ country_name: c.country_name, sport_name: s.sport_name })))
      .sort((a, b) => a.country_name.localeCompare(b.country_name) || a.sport_name.localeCompare(b.sport_name));

    const types = [
      { id: 'inner', label: 'INNER JOIN', left: 'games', right: 'event',
        desc: 'INNER JOIN keeps only pairs that match the ON condition. The 2022 winter edition has no events, so it disappears: 5 rows.',
        sql: 'SELECT g.game_year, g.season, e.event_name\nFROM games AS g\nJOIN event AS e ON e.games_id = g.games_id\nORDER BY g.game_year DESC, e.event_name;',
        cols: ['game_year', 'season', 'event_name'], rows: innerRows },
      { id: 'left', label: 'LEFT JOIN', left: 'games', right: 'event',
        desc: 'LEFT JOIN keeps every row of the left table. Games with no matching event stay, with NULL in the right columns: 6 rows, including 2022 winter with NULL event_name.',
        sql: 'SELECT g.game_year, g.season, e.event_name\nFROM games AS g\nLEFT JOIN event AS e ON e.games_id = g.games_id\nORDER BY g.game_year DESC, e.event_name;',
        cols: ['game_year', 'season', 'event_name'], rows: gameRows },
      { id: 'right', label: 'RIGHT JOIN', left: 'games', right: 'event',
        desc: 'RIGHT JOIN keeps every row of the right table. Writing event RIGHT JOIN games gives the same rows as games LEFT JOIN event — the mirror image.',
        sql: 'SELECT g.game_year, g.season, e.event_name\nFROM event AS e\nRIGHT JOIN games AS g ON e.games_id = g.games_id\nORDER BY g.game_year DESC, e.event_name;',
        cols: ['game_year', 'season', 'event_name'], rows: gameRows },
      { id: 'full', label: 'FULL OUTER JOIN', left: 'games', right: 'event',
        desc: 'FULL OUTER JOIN keeps unmatched rows from both sides. In this sample every event has a Games, so only the games side has a missing match (2022 winter): 6 rows — the same as LEFT here.',
        sql: 'SELECT g.game_year, g.season, e.event_name\nFROM games AS g\nFULL OUTER JOIN event AS e ON e.games_id = g.games_id\nORDER BY g.game_year DESC, e.event_name;',
        cols: ['game_year', 'season', 'event_name'], rows: gameRows },
      { id: 'cross', label: 'CROSS JOIN', left: 'country', right: 'sport',
        desc: 'CROSS JOIN returns every pair of rows (the Cartesian product): 6 countries × 3 sports = 18 rows. It has no ON condition. Usually a bug unless you really want all pairs.',
        sql: 'SELECT c.country_name, s.sport_name\nFROM country AS c\nCROSS JOIN sport AS s\nORDER BY c.country_name, s.sport_name;',
        cols: ['country_name', 'sport_name'], rows: crossRows },
      { id: 'self', label: 'SELF JOIN', left: 'event', right: 'event',
        desc: 'A self join joins a table to itself using two aliases. Here it finds two events with the same name and different gender category (100 m men and 100 m women).',
        sql: 'SELECT a.event_name,\n       a.gender_category AS gender_a,\n       b.gender_category AS gender_b\nFROM event AS a\nJOIN event AS b\n  ON a.event_name = b.event_name\n AND a.event_id < b.event_id;',
        cols: ['event_name', 'gender_a', 'gender_b'], rows: selfRows }
    ];

    function vennSVG(type) {
      const id = 'venn-clip-' + type;
      const outline = '<circle cx="82" cy="60" r="44" class="venn-outline"/><circle cx="138" cy="60" r="44" class="venn-outline"/>';
      let fills = '';
      if (type === 'inner') {
        fills = `<defs><clipPath id="${id}"><circle cx="138" cy="60" r="44"/></clipPath></defs><circle cx="82" cy="60" r="44" class="venn-fill" clip-path="url(#${id})"/>`;
      } else if (type === 'left') {
        fills = '<circle cx="82" cy="60" r="44" class="venn-fill"/>';
      } else if (type === 'right') {
        fills = '<circle cx="138" cy="60" r="44" class="venn-fill-b"/>';
      } else if (type === 'full') {
        fills = '<circle cx="82" cy="60" r="44" class="venn-fill"/><circle cx="138" cy="60" r="44" class="venn-fill-b"/>';
      } else if (type === 'cross') {
        fills = '<circle cx="82" cy="60" r="44" class="venn-fill"/><circle cx="138" cy="60" r="44" class="venn-fill-b"/>';
      } else {
        fills = '<circle cx="82" cy="60" r="44" class="venn-fill"/><circle cx="138" cy="60" r="44" class="venn-fill-b"/>';
      }
      return `<svg viewBox="0 0 220 124" role="img" aria-label="${escapeHTML(type)} join diagram">${outline}${fills}<text x="30" y="20" class="venn-text">A</text><text x="190" y="20" class="venn-text">B</text></svg>`;
    }

    let active = 0;
    function render() {
      const t = types[active];
      const vennLabel = t.id === 'cross' ? 'All pairs: A × B' : t.id === 'self' ? 'Same table on both sides' : t.id === 'inner' ? 'Only A ∩ B' : t.id === 'left' ? 'All A, matching B' : t.id === 'right' ? 'Matching A, all B' : 'All A and all B (or both)';
      box.innerHTML = `
        <div class="join-tabs">${types.map((x, i) => `<button class="join-btn${i === active ? ' active' : ''}" type="button" data-join="${x.id}" aria-pressed="${i === active}">${x.label}</button>`).join('')}</div>
        <div class="join-panel">
          <div class="venn-box">${vennSVG(t.id)}<div class="venn-label"><strong>${t.left}</strong> ⋈ <strong>${t.right}</strong><br>${vennLabel}</div></div>
          <div class="join-main">
            <p class="join-note">${escapeHTML(t.desc)}</p>
            ${codeBlock('SQL · ' + t.label, t.sql)}
            <div class="alg-result-head"><h4>Result from the sample rows</h4>${rowCount(t.rows.length)}</div>
            ${tableHTML(t.cols, t.rows)}
          </div>
        </div>`;
      $$('.join-btn', box).forEach((btn) => btn.addEventListener('click', () => {
        active = types.findIndex((x) => x.id === btn.dataset.join); render();
      }));
    }
    render();
  }

  App.registerWidget('joins', initJoins);
})(window.DBGuide);
