/* SQL query lab with example queries and live result tables. */
(function (App) {
  'use strict';

  const { $, $$, escapeHTML, tableHTML, codeBlock, rowCount, byId, sortBy, DATA } = App;

  function initSqlLab() {
    const box = $('#sql-lab');
    if (!box) return;

    const summerGames = DATA.games.filter((g) => g.season === 'summer');
    const sportsEverySummer = DATA.sport.filter((s) => summerGames.every((g) => DATA.event.some((e) => e.sport_id === s.sport_id && e.games_id === g.games_id)));
    const sportMedalCounts = DATA.sport.map((s) => ({
      sport_name: s.sport_name,
      medal_count: DATA.event.filter((e) => e.sport_id === s.sport_id)
        .reduce((n, e) => n + DATA.result.filter((r) => r.event_id === e.event_id && r.medal !== null).length, 0)
    })).filter((x) => x.medal_count >= 2).sort((a, b) => (b.medal_count - a.medal_count) || a.sport_name.localeCompare(b.sport_name));
    const scores = DATA.result.map((r) => r.score);

    const examples = [
      {
        id: 'where', kind: 'DQL', title: 'SELECT · WHERE · ORDER BY',
        desc: 'Filter rows with WHERE and sort with ORDER BY. Only athletes born in 1995 or later are returned.',
        sql: "SELECT athlete_name, date_of_birth\nFROM athlete\nWHERE date_of_birth >= '1995-01-01'\nORDER BY athlete_name;",
        cols: ['athlete_name', 'date_of_birth'],
        rows: DATA.athlete.filter((a) => a.date_of_birth >= '1995-01-01').map((a) => ({ athlete_name: a.athlete_name, date_of_birth: a.date_of_birth })).sort(sortBy('athlete_name'))
      },
      {
        id: 'join', kind: 'DQL', title: 'INNER JOIN four tables',
        desc: 'Follow the foreign keys: athlete → athlete_games → games and country. Each row is: athlete, represented country, Games edition.',
        sql: 'SELECT a.athlete_name, c.country_name, g.game_year, g.season\nFROM athlete AS a\nJOIN athlete_games AS ag ON ag.athlete_id = a.athlete_id\nJOIN games AS g ON g.games_id = ag.games_id\nJOIN country AS c ON c.country_id = ag.country_id\nORDER BY a.athlete_name;',
        cols: ['athlete_name', 'country_name', 'game_year', 'season'],
        rows: DATA.athlete_games.map((ag) => {
          const g = byId('games', 'games_id', ag.games_id);
          return {
            athlete_name: byId('athlete', 'athlete_id', ag.athlete_id).athlete_name,
            country_name: byId('country', 'country_id', ag.country_id).country_name,
            game_year: g.game_year, season: g.season
          };
        }).sort(sortBy('athlete_name'))
      },
      {
        id: 'left', kind: 'DQL', title: 'LEFT JOIN + GROUP BY',
        desc: 'Count events per Games edition. LEFT JOIN keeps the 2022 winter edition even though it has zero events — COUNT(e.event_id) returns 0, not NULL.',
        sql: 'SELECT g.game_year, g.season, COUNT(e.event_id) AS event_count\nFROM games AS g\nLEFT JOIN event AS e ON e.games_id = g.games_id\nGROUP BY g.game_year, g.season\nORDER BY g.game_year DESC;',
        cols: ['game_year', 'season', 'event_count'],
        rows: DATA.games.map((g) => ({
          game_year: g.game_year, season: g.season,
          event_count: DATA.event.filter((e) => e.games_id === g.games_id).length
        })).sort((a, b) => b.game_year - a.game_year)
      },
      {
        id: 'having', kind: 'DQL', title: 'GROUP BY + HAVING',
        desc: 'Aggregate medals per sport and keep groups with at least two medals. WHERE filters rows before grouping; HAVING filters groups after aggregation.',
        sql: 'SELECT s.sport_name, COUNT(*) AS medal_count\nFROM result AS r\nJOIN event AS e ON e.event_id = r.event_id\nJOIN sport AS s ON s.sport_id = e.sport_id\nWHERE r.medal IS NOT NULL\nGROUP BY s.sport_name\nHAVING COUNT(*) >= 2\nORDER BY medal_count DESC, s.sport_name;',
        cols: ['sport_name', 'medal_count'], rows: sportMedalCounts
      },
      {
        id: 'notexists', kind: 'DQL', title: 'Correlated subquery with NOT EXISTS',
        desc: 'Find sports with no medal-winning event in the sample data. NOT EXISTS is safer than NOT IN when the subquery can return NULL.',
        sql: 'SELECT s.sport_name\nFROM sport AS s\nWHERE NOT EXISTS (\n    SELECT 1\n    FROM event AS e\n    JOIN result AS r ON r.event_id = e.event_id\n    WHERE e.sport_id = s.sport_id\n      AND r.medal IS NOT NULL\n)\nORDER BY s.sport_name;',
        cols: ['sport_name'],
        rows: DATA.sport.filter((s) => !DATA.event.some((e) => e.sport_id === s.sport_id
          && DATA.result.some((r) => r.event_id === e.event_id && r.medal !== null))).map((s) => ({ sport_name: s.sport_name })).sort(sortBy('sport_name'))
      },
      {
        id: 'division', kind: 'DQL', title: 'Relational division with double NOT EXISTS',
        desc: 'Sports that have an event at every summer Games edition (2020 and 2024). This is the SQL way to write relational division: “there is no Games without an event for this sport”.',
        sql: "SELECT s.sport_name\nFROM sport AS s\nWHERE NOT EXISTS (\n    SELECT 1 FROM games AS g\n    WHERE g.season = 'summer'\n      AND NOT EXISTS (\n          SELECT 1 FROM event AS e\n          WHERE e.sport_id = s.sport_id AND e.games_id = g.games_id\n      )\n)\nORDER BY s.sport_name;",
        cols: ['sport_name'], rows: sportsEverySummer.map((s) => ({ sport_name: s.sport_name }))
      },
      {
        id: 'union', kind: 'DQL', title: 'UNION of two result sets',
        desc: 'Combine gold and bronze medalists into one list. UNION removes duplicate rows; the first SELECT defines the column names.',
        sql: "SELECT a.athlete_name AS name, 'gold medalist' AS note\nFROM result AS r\nJOIN athlete AS a ON a.athlete_id = r.athlete_id\nWHERE r.medal = 'gold'\nUNION\nSELECT a.athlete_name, 'bronze medalist'\nFROM result AS r\nJOIN athlete AS a ON a.athlete_id = r.athlete_id\nWHERE r.medal = 'bronze'\nORDER BY name;",
        cols: ['name', 'note'],
        rows: [
          ...DATA.result.filter((r) => r.medal === 'gold').map((r) => ({ name: byId('athlete', 'athlete_id', r.athlete_id).athlete_name, note: 'gold medalist' })),
          ...DATA.result.filter((r) => r.medal === 'bronze').map((r) => ({ name: byId('athlete', 'athlete_id', r.athlete_id).athlete_name, note: 'bronze medalist' }))
        ].sort(sortBy('name'))
      },
      {
        id: 'aggregate', kind: 'DQL', title: 'Aggregates and COUNT(column)',
        desc: 'COUNT(*) counts rows; COUNT(medal) counts only non-NULL medals. MIN and MAX ignore NULLs. In this sample every result has a medal, so the counts match — on real data they often differ.',
        sql: 'SELECT COUNT(*) AS result_rows,\n       COUNT(medal) AS medals_recorded,\n       COUNT(*) - COUNT(medal) AS missing_medals,\n       MIN(score) AS min_score,\n       MAX(score) AS max_score\nFROM result;',
        cols: ['result_rows', 'medals_recorded', 'missing_medals', 'min_score', 'max_score'],
        rows: [{
          result_rows: DATA.result.length,
          medals_recorded: DATA.result.filter((r) => r.medal !== null).length,
          missing_medals: DATA.result.filter((r) => r.medal === null).length,
          min_score: Math.min(...scores), max_score: Math.max(...scores)
        }]
      }
    ];

    let active = 0;

    function render() {
      const ex = examples[active];
      box.innerHTML = `
        <div class="lab-layout">
          <div class="lab-list" role="tablist" aria-label="SQL examples">
            ${examples.map((e, i) => `<button class="lab-btn${i === active ? ' active' : ''}" type="button" data-ex="${i}" role="tab" aria-selected="${i === active}"><span class="lab-kind">${escapeHTML(e.kind)}</span><span class="lab-title">${escapeHTML(e.title)}</span></button>`).join('')}
          </div>
          <div class="lab-main">
            <p class="lab-desc">${escapeHTML(ex.desc)}</p>
            ${codeBlock('SQL · ' + ex.kind + ' · ' + ex.title, ex.sql)}
            <div class="alg-result-head"><h4>Result from the sample rows</h4>${rowCount(ex.rows.length)}</div>
            ${tableHTML(ex.cols, ex.rows)}
          </div>
        </div>`;
      $$('.lab-btn', box).forEach((btn) => btn.addEventListener('click', () => { active = Number(btn.dataset.ex); render(); }));
    }
    render();
  }

  App.registerWidget('sql lab', initSqlLab);
})(window.DBGuide);
