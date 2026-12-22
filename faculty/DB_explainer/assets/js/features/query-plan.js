/* Query processing widget: index seek versus table scan plan. */
(function (App) {
  'use strict';

  const { $, escapeHTML, codeBlock } = App;

  function initPlan() {
    const box = $('#plan-widget');
    if (!box) return;
    const sql = 'SELECT a.athlete_name, c.country_name\nFROM athlete_games AS ag\nJOIN athlete AS a ON a.athlete_id = ag.athlete_id\nJOIN country AS c ON c.country_id = ag.country_id\nWHERE ag.games_id = 1\nORDER BY a.athlete_name;';

    function render(useIndex) {
      const ops = useIndex
        ? [
            ['SEEK', 'Index seek on IX_athlete_games_games (games_id = 1) — reads only matching index entries', 'seek'],
            ['LOOKUP', 'Key lookup into athlete_games for the matching rows', ''],
            ['JOIN', 'Nested loops join athlete (PK seek on athlete_id), then country (PK seek on country_id)', ''],
            ['SORT', 'Sort by athlete_name (or avoid it with an index on athlete_name)', ''],
            ['SELECT', 'Project athlete_name, country_name and return rows', '']
          ]
        : [
            ['SCAN', 'Clustered index scan on athlete_games — reads every row, then filters games_id = 1', 'scan'],
            ['JOIN', 'Hash or nested loops join athlete (PK lookup) and country (PK lookup)', ''],
            ['SORT', 'Sort the joined rows by athlete_name', ''],
            ['SELECT', 'Project athlete_name, country_name and return rows', '']
          ];
      box.innerHTML = `
        <div class="plan-control"><label><input type="checkbox" id="plan-index-toggle"${useIndex ? ' checked' : ''}> Assume an index on <code>athlete_games(games_id)</code></label></div>
        <div class="plan-query">${codeBlock('Query', sql)}</div>
        <div class="plan-ops">${ops.map((o) => `<div class="plan-op ${o[2]}"><span class="op-icon">${o[0]}</span><span>${escapeHTML(o[1])}</span></div>`).join('')}</div>
        <p class="plan-cost">${useIndex
          ? 'With the index the engine seeks directly to games_id = 1: cost grows like log(n) plus the matching rows. On the 5-row sample both plans are instant; on a table with a million rows the difference is huge.'
          : 'Without a suitable index the engine scans all rows of athlete_games: cost grows linearly with the table size. The primary key (athlete_id, games_id) does not help because games_id is not its leading column.'}</p>`;
      $('#plan-index-toggle', box).addEventListener('change', (e) => render(e.target.checked));
    }
    render(false);
  }

  App.registerWidget('plan', initPlan);
})(window.DBGuide);
