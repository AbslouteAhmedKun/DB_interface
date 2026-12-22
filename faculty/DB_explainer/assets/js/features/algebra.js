/* Relational algebra workbench on the Olympics sample rows. */
(function (App) {
  'use strict';

  const { $, $$, escapeHTML, tableHTML, codeBlock, rowCount, byId, sortBy, DATA } = App;

  function medalAthletes(medal) {
    return DATA.result
      .filter((r) => r.medal === medal)
      .map((r) => ({ athlete_name: byId('athlete', 'athlete_id', r.athlete_id).athlete_name }))
      .sort(sortBy('athlete_name'));
  }

  function initAlgebra() {
    const box = $('#algebra-widget');
    if (!box) return;

    const evCols = ['event_id', 'games_id', 'sport_id', 'event_name', 'gender_category', 'event_date'];
    const summerGames = DATA.games.filter((g) => g.season === 'summer');
    const sportsEverySummer = DATA.sport.filter((s) => summerGames.every((g) => DATA.event.some((e) => e.sport_id === s.sport_id && e.games_id === g.games_id)));
    const goldAthletes = medalAthletes('gold');
    const bronzeAthletes = medalAthletes('bronze');
    const allMedalAthletes = DATA.result.map((r) => byId('athlete', 'athlete_id', r.athlete_id).athlete_name);
    const unionNames = Array.from(new Set([...goldAthletes, ...bronzeAthletes].map((r) => r.athlete_name))).sort();
    const nonGoldNames = Array.from(new Set(allMedalAthletes)).filter((n) => !goldAthletes.some((g) => g.athlete_name === n)).sort();

    const ops = [
      {
        id: 'select', btn: 'σ select rows', title: 'Selection · σ',
        expr: "σ <sub>gender_category = 'women'</sub> (event)",
        desc: 'Select keeps only the rows that satisfy a condition. It is the SQL WHERE clause.',
        sql: "SELECT *\nFROM event\nWHERE gender_category = 'women';",
        cols: evCols, rows: DATA.event.filter((e) => e.gender_category === 'women')
      },
      {
        id: 'project', btn: 'π project columns', title: 'Projection · π',
        expr: 'π <sub>athlete_name</sub> (athlete)',
        desc: 'Projection keeps only the listed columns and removes duplicates in the pure relational model. SQL SELECT DISTINCT matches it.',
        sql: 'SELECT DISTINCT athlete_name\nFROM athlete\nORDER BY athlete_name;',
        cols: ['athlete_name'], rows: DATA.athlete.map((a) => ({ athlete_name: a.athlete_name })).sort(sortBy('athlete_name'))
      },
      {
        id: 'join', btn: '⋈ natural join', title: 'Join · ⋈',
        expr: 'π <sub>athlete_name, game_year, season, country_name</sub> (athlete ⋈ athlete_games ⋈ games ⋈ country)',
        desc: 'Join combines rows from two relations that agree on the common key. This chain answers: which country did each athlete represent, and at which Games?',
        sql: 'SELECT a.athlete_name, g.game_year, g.season, c.country_name\nFROM athlete AS a\nJOIN athlete_games AS ag ON ag.athlete_id = a.athlete_id\nJOIN games AS g ON g.games_id = ag.games_id\nJOIN country AS c ON c.country_id = ag.country_id\nORDER BY a.athlete_name;',
        cols: ['athlete_name', 'game_year', 'season', 'country_name'],
        rows: DATA.athlete_games.map((ag) => {
          const a = byId('athlete', 'athlete_id', ag.athlete_id);
          const g = byId('games', 'games_id', ag.games_id);
          const c = byId('country', 'country_id', ag.country_id);
          return { athlete_name: a.athlete_name, game_year: g.game_year, season: g.season, country_name: c.country_name };
        }).sort(sortBy('athlete_name'))
      },
      {
        id: 'union', btn: '∪ union', title: 'Union · ∪',
        expr: "π <sub>athlete_name</sub> (σ medal = 'gold' (result ⋈ athlete)) ∪ π <sub>athlete_name</sub> (σ medal = 'bronze' (result ⋈ athlete))",
        desc: 'Union merges two union-compatible results and removes duplicates. SQL UNION does the same; UNION ALL keeps duplicates.',
        sql: "SELECT a.athlete_name\nFROM result AS r\nJOIN athlete AS a ON a.athlete_id = r.athlete_id\nWHERE r.medal = 'gold'\nUNION\nSELECT a.athlete_name\nFROM result AS r\nJOIN athlete AS a ON a.athlete_id = r.athlete_id\nWHERE r.medal = 'bronze'\nORDER BY athlete_name;",
        cols: ['athlete_name'], rows: unionNames.map((n) => ({ athlete_name: n }))
      },
      {
        id: 'diff', btn: '− difference', title: 'Set difference · −',
        expr: "π <sub>athlete_name</sub> (result ⋈ athlete) − π <sub>athlete_name</sub> (σ medal = 'gold' (result ⋈ athlete))",
        desc: 'Difference keeps rows in the first result that are not in the second. SQL uses EXCEPT (or NOT IN / NOT EXISTS).',
        sql: "SELECT a.athlete_name\nFROM result AS r\nJOIN athlete AS a ON a.athlete_id = r.athlete_id\nEXCEPT\nSELECT a.athlete_name\nFROM result AS r\nJOIN athlete AS a ON a.athlete_id = r.athlete_id\nWHERE r.medal = 'gold'\nORDER BY athlete_name;",
        cols: ['athlete_name'], rows: nonGoldNames.map((n) => ({ athlete_name: n }))
      },
      {
        id: 'product', btn: '× Cartesian product', title: 'Cartesian product · ×',
        expr: 'athlete × sport',
        desc: 'Cartesian product pairs every row of the first relation with every row of the second. 5 athletes × 3 sports = 15 rows. Without a join condition the result is rarely useful; CROSS JOIN builds it explicitly.',
        sql: 'SELECT a.athlete_name, s.sport_name\nFROM athlete AS a\nCROSS JOIN sport AS s\nORDER BY a.athlete_name, s.sport_name;',
        cols: ['athlete_name', 'sport_name'],
        rows: DATA.athlete.flatMap((a) => DATA.sport.map((s) => ({ athlete_name: a.athlete_name, sport_name: s.sport_name })))
          .sort((x, y) => (x.athlete_name + x.sport_name).localeCompare(y.athlete_name + y.sport_name))
      },
      {
        id: 'divide', btn: '÷ division', title: 'Division · ÷',
        expr: "π <sub>sport_name</sub> ( (π <sub>sport_id, games_id</sub> (event) ÷ π <sub>games_id</sub> (σ season = 'summer' (games))) ⋈ sport )",
        desc: 'Division answers “for all”: sports that have an event at every summer Games edition in the table (2020 and 2024). SQL has no ÷ operator; the standard translation uses two NOT EXISTS (relational division).',
        sql: "SELECT s.sport_name\nFROM sport AS s\nWHERE NOT EXISTS (\n    SELECT 1\n    FROM games AS g\n    WHERE g.season = 'summer'\n      AND NOT EXISTS (\n          SELECT 1\n          FROM event AS e\n          WHERE e.sport_id = s.sport_id\n            AND e.games_id = g.games_id\n      )\n)\nORDER BY s.sport_name;",
        cols: ['sport_name'], rows: sportsEverySummer.map((s) => ({ sport_name: s.sport_name }))
      },
      {
        id: 'rename', btn: 'ρ rename', title: 'Rename · ρ',
        expr: 'ρ <sub>podium</sub> (π <sub>athlete_name, medal</sub> (result ⋈ athlete))',
        desc: 'Rename gives a relation or column a new name. SQL uses table aliases and AS for columns — useful for self-joins and readable reports.',
        sql: 'SELECT a.athlete_name AS athlete, r.medal AS podium_result\nFROM result AS r\nJOIN athlete AS a ON a.athlete_id = r.athlete_id\nORDER BY a.athlete_name;',
        cols: [{ key: 'athlete', label: 'athlete_name' }, { key: 'podium_result', label: 'medal' }],
        rows: DATA.result.map((r) => ({ athlete: byId('athlete', 'athlete_id', r.athlete_id).athlete_name, podium_result: r.medal })).sort(sortBy('athlete'))
      }
    ];

    let active = 0;

    function render() {
      const op = ops[active];
      box.innerHTML = `
        <div class="op-tabs">${ops.map((o, i) => `<button class="op-btn${i === active ? ' active' : ''}" type="button" data-op="${i}" aria-pressed="${i === active}"><span class="op-sym">${escapeHTML(o.btn.split(' ')[0])}</span>${escapeHTML(o.btn.split(' ').slice(1).join(' '))}</button>`).join('')}</div>
        <div class="alg-expr"><strong>${escapeHTML(op.title)}:</strong> ${op.expr}</div>
        <p class="alg-desc">${escapeHTML(op.desc)}</p>
        ${codeBlock('SQL equivalent', op.sql)}
        <div class="alg-result-head"><h4>Result from the sample rows</h4>${rowCount(op.rows.length)}</div>
        ${tableHTML(op.cols, op.rows)}`;
      $$('.op-btn', box).forEach((btn) => btn.addEventListener('click', () => { active = Number(btn.dataset.op); render(); }));
    }
    render();
  }

  App.registerWidget('algebra', initAlgebra);
})(window.DBGuide);
