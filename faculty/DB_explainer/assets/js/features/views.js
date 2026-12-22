/* Views widget showing that a view is a stored query. */
(function (App) {
  'use strict';

  const { $, tableHTML, codeBlock, rowCount, byId, DATA } = App;

  function initViews() {
    const box = $('#views-widget');
    if (!box) return;
    const VIEW_SQL = 'CREATE VIEW vw_medal_table AS\nSELECT g.game_year, g.season, e.event_name, e.gender_category,\n       a.athlete_name, c.country_name,\n       r.score, r.rank_position, r.medal\nFROM result AS r\nJOIN event AS e ON e.event_id = r.event_id\nJOIN games AS g ON g.games_id = e.games_id\nJOIN athlete AS a ON a.athlete_id = r.athlete_id\nJOIN athlete_games AS ag\n  ON ag.athlete_id = r.athlete_id AND ag.games_id = r.games_id\nJOIN country AS c ON c.country_id = ag.country_id;';
    const cols = ['game_year', 'season', 'event_name', 'gender_category', 'athlete_name', 'country_name', 'score', 'rank_position', 'medal'];
    const extraEvent = { event_id: 6, games_id: 1, sport_id: 1, event_name: '4 × 100 m', gender_category: 'men', event_date: '2024-08-09' };
    const extraResult = { event_id: 6, athlete_id: 1, games_id: 1, score: 37.5, rank_position: 1, medal: 'gold' };
    let added = false;

    function render() {
      const events = DATA.event.concat(added ? [extraEvent] : []);
      const results = DATA.result.concat(added ? [extraResult] : []);
      const rows = results.map((r) => {
        const e = events.find((x) => x.event_id === r.event_id);
        const g = byId('games', 'games_id', e.games_id);
        const a = byId('athlete', 'athlete_id', r.athlete_id);
        const ag = DATA.athlete_games.find((x) => x.athlete_id === r.athlete_id && x.games_id === r.games_id);
        const c = byId('country', 'country_id', ag.country_id);
        return {
          game_year: g.game_year, season: g.season, event_name: e.event_name, gender_category: e.gender_category,
          athlete_name: a.athlete_name, country_name: c.country_name,
          score: r.score, rank_position: r.rank_position, medal: r.medal
        };
      });
      box.innerHTML = `
        <div class="view-bar">
          <button class="btn btn-small ${added ? 'btn-plain' : 'btn-primary'}" type="button" id="view-toggle">${added ? 'Remove simulated rows (reset)' : 'Simulate INSERT into base tables (event + result)'}</button>
          <span class="view-state${added ? ' changed' : ''}">base <code>result</code> rows: <b>${results.length}</b></span>
          <span class="view-state${added ? ' changed' : ''}">view rows: <b>${rows.length}</b></span>
        </div>
        <div class="view-layout">
          <div>${codeBlock('View definition (run once)', VIEW_SQL)}</div>
          <div>
            <div class="alg-result-head"><h4>SELECT * FROM vw_medal_table</h4>${rowCount(rows.length)}</div>
            ${tableHTML(cols, rows, { rowClass: (r) => (r.event_name === '4 × 100 m' ? 'row-new' : '') })}
          </div>
        </div>
        <p class="mini">${added
          ? 'Two rows were added to the base tables, and the view immediately returns one more row — the view stores no data of its own.'
          : 'Press the button to see that a view is only a stored query: when the base tables change, the view result changes on the next read.'}</p>`;
      $('#view-toggle', box).addEventListener('click', () => { added = !added; render(); });
    }
    render();
  }

  App.registerWidget('views', initViews);
})(window.DBGuide);
