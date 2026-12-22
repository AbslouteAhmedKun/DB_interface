/* Normalization stepper: 0NF to 3NF with tables and notes. */
(function (App) {
  'use strict';

  const { $, $$, escapeHTML, tableHTML, byId, DATA } = App;

  function initNorm() {
    const box = $('#norm-widget');
    if (!box) return;

    const ev = DATA.event;
    const gamesYear = (id) => byId('games', 'games_id', id);
    const sportName = (id) => byId('sport', 'sport_id', id).sport_name;
    const countryName = (id) => byId('country', 'country_id', id).country_name;
    const athleteName = (id) => byId('athlete', 'athlete_id', id).athlete_name;
    const resultFor = (eventId) => DATA.result.find((r) => r.event_id === eventId);

    const flatRows = ev.map((e) => {
      const g = gamesYear(e.games_id);
      const r = resultFor(e.event_id);
      const ag = DATA.athlete_games.find((a) => a.athlete_id === r.athlete_id && a.games_id === e.games_id);
      return {
        event_id: e.event_id, event_name: e.event_name, gender_category: e.gender_category, event_date: e.event_date,
        games_year: g.game_year, season: g.season, host_city: g.host_city, host_country: countryName(g.host_country_id),
        sport_name: sportName(e.sport_id), athlete_id: r.athlete_id, athlete_name: athleteName(r.athlete_id),
        athlete_country: countryName(ag.country_id), medal: r.medal
      };
    });

    const steps = [
      {
        label: '0NF', title: 'Unnormalized flat table',
        sub: 'One row per Games edition. Cells hold repeating groups: sport names, events and results are lists inside a single value.',
        fds: [],
        tables: [{
          name: 'games_summary (unnormalized)', cols: ['game_year', 'season', 'host_city', 'host_country', 'sports_held', 'events_results'],
          rows: [
            { game_year: 2024, season: 'summer', host_city: 'Paris', host_country: 'France', sports_held: 'Athletics, Swimming', events_results: '100 m men: Noah Lyles (United States) — gold; 100 m women: Shelly-Ann Fraser-Pryce (Jamaica) — bronze; 1500 m women: Faith Kipyegon (Kenya) — gold; 200 m butterfly men: Leon Marchand (France) — gold' },
            { game_year: 2020, season: 'summer', host_city: 'Tokyo', host_country: 'Japan', sports_held: 'Swimming', events_results: '400 m individual medley women: Yui Ohashi (Japan) — gold' },
            { game_year: 2022, season: 'winter', host_city: 'Beijing', host_country: 'China', sports_held: '—', events_results: '(no events in the sample data)' }
          ]
        }],
        notes: [
          '<strong>Insertion anomaly:</strong> Basketball is a sport in the database, but you cannot write it here until it has an event with a result.',
          '<strong>Update anomaly:</strong> correcting the host city of Paris 2024 means editing every result that will be added for that Games; miss one and the table contradicts itself.',
          '<strong>Deletion anomaly:</strong> deleting the last event row of an edition also erases the edition and its sports from the table.',
          'Not 1NF: <code>sports_held</code> and <code>events_results</code> are multivalued.'
        ]
      },
      {
        label: '1NF', title: 'First normal form: atomic values',
        sub: 'Split repeating groups so every cell holds one atomic value. One row now describes one athlete’s result in one event. Candidate key: (event_id, athlete_id).',
        fds: [
          'event_id → event_name, gender_category, event_date, games_year, season, host_city, host_country, sport_name',
          'athlete_id → athlete_name, athlete_country',
          '(event_id, athlete_id) → medal'
        ],
        tables: [{ name: 'flat_event_results — candidate key (event_id, athlete_id)', cols: ['event_id', 'event_name', 'gender_category', 'event_date', 'games_year', 'season', 'host_city', 'host_country', 'sport_name', 'athlete_id', 'athlete_name', 'athlete_country', 'medal'], rows: flatRows }],
        notes: [
          'All values are atomic now, so the table is in 1NF. But the functional dependencies show <strong>partial dependencies</strong>: attributes like <code>event_name</code> or <code>sport_name</code> depend only on <code>event_id</code>, and <code>athlete_country</code> depends only on <code>athlete_id</code>, not on the whole composite key.',
          'Redundancy is still present: host city/country repeat for every event of a Games, and athlete data repeats for every event an athlete enters. This is not 2NF.'
        ]
      },
      {
        label: '2NF', title: 'Second normal form: no partial dependencies',
        sub: 'Move attributes that depend on part of the composite key into their own tables. Now each non-key column depends on the whole key of its table.',
        fds: [
          'event_info: event_id → event_name, gender_category, event_date, games_year, season, host_city, host_country, sport_name',
          'athlete_result: (event_id, athlete_id) → medal ; athlete_id → athlete_name, athlete_country'
        ],
        tables: [
          { name: 'event_info — PK (event_id)', cols: ['event_id', 'event_name', 'gender_category', 'event_date', 'games_year', 'season', 'host_city', 'host_country', 'sport_name'], rows: flatRows.map((r) => ({ event_id: r.event_id, event_name: r.event_name, gender_category: r.gender_category, event_date: r.event_date, games_year: r.games_year, season: r.season, host_city: r.host_city, host_country: r.host_country, sport_name: r.sport_name })) },
          { name: 'athlete_result — PK (event_id, athlete_id)', cols: ['event_id', 'athlete_id', 'athlete_name', 'athlete_country', 'medal'], rows: flatRows.map((r) => ({ event_id: r.event_id, athlete_id: r.athlete_id, athlete_name: r.athlete_name, athlete_country: r.athlete_country, medal: r.medal })) }
        ],
        notes: [
          'Partial dependencies are gone: an event’s data no longer depends on the athlete, and an athlete’s data no longer depends on the event.',
          'But <strong>transitive dependencies</strong> remain. In <code>event_info</code>, <code>host_city</code> and <code>host_country</code> really depend on <code>(games_year, season)</code>, and <code>sport_name</code> should be a separate reference table. In <code>athlete_result</code>, <code>athlete_country</code> depends on <code>athlete_id</code>, not on the result key. Still not 3NF.'
        ]
      },
      {
        label: '3NF', title: 'Third normal form: the real Olympics schema',
        sub: 'Remove transitive dependencies. Non-key attributes now depend on keys, the whole key, and nothing but the key. This is exactly the 16-table design in olympics.sql (the seven populated tables are shown).',
        fds: [
          'athlete_id → athlete_name, date_of_birth',
          '(game_year, season) → host_city, host_country_id',
          'event_id → games_id, sport_id, event_name, gender_category, event_date',
          '(event_id, athlete_id) → score, rank_position, medal'
        ],
        tables: [
          { name: 'country — PK (country_id)', cols: ['country_id', 'country_name'], rows: DATA.country },
          { name: 'games — PK (games_id)', cols: ['games_id', 'game_year', 'season', 'host_city', 'host_country_id'], rows: DATA.games },
          { name: 'sport — PK (sport_id)', cols: ['sport_id', 'sport_name'], rows: DATA.sport },
          { name: 'athlete — PK (athlete_id)', cols: ['athlete_id', 'athlete_name', 'date_of_birth'], rows: DATA.athlete },
          { name: 'athlete_games — PK (athlete_id, games_id)', cols: ['athlete_id', 'games_id', 'country_id'], rows: DATA.athlete_games },
          { name: 'event — PK (event_id)', cols: ['event_id', 'games_id', 'sport_id', 'event_name', 'gender_category', 'event_date'], rows: DATA.event },
          { name: 'result — PK (event_id, athlete_id)', cols: ['event_id', 'athlete_id', 'games_id', 'score', 'rank_position', 'medal'], rows: DATA.result }
        ],
        notes: [
          'Every non-key attribute depends on the key of its own table. <code>host_city</code> lives with the Games edition, <code>sport_name</code> lives in <code>sport</code>, and <code>athlete_country</code> became <code>athlete_games.country_id</code> because the country is represented per Games, not per athlete.',
          'Composite keys on <code>athlete_games</code> and <code>result</code> preserve the many-to-many relation and keep a result tied to one Games through two composite foreign keys.',
          'The other 9 schema tables (<code>coach</code>, <code>referee</code>, <code>sponsor</code>, <code>organizer</code> and five association tables) follow the same rules and bring the total to 16 tables, 21 foreign keys, 6 unique keys and 7 CHECK constraints.'
        ]
      }
    ];

    let step = 0;

    function render() {
      const s = steps[step];
      const tablesHTML = s.tables.map((t) =>
        `<div class="norm-table-card"><div class="norm-table-name">${escapeHTML(t.name)}</div>${tableHTML(t.cols, t.rows)}</div>`
      ).join('');
      const fdsHTML = s.fds.length
        ? `<div class="fd-list">${s.fds.map((fd) => `<span class="fd-line">${escapeHTML(fd)}</span>`).join(' ')}</div>`
        : '';
      box.innerHTML = `
        <div class="norm-steps">${steps.map((st, i) => `<button class="norm-step${i === step ? ' active' : ''}" type="button" data-step="${i}" aria-pressed="${i === step}">${escapeHTML(st.label)}</button>`).join('')}</div>
        <div class="norm-panel">
          <h3>${escapeHTML(s.title)}</h3>
          <p class="norm-sub">${escapeHTML(s.sub)}</p>
          ${fdsHTML}
          <div class="norm-tables">${tablesHTML}</div>
          <div class="norm-notes"><strong>Why this step:</strong><ul>${s.notes.map((n) => `<li>${n}</li>`).join('')}</ul></div>
          <div class="norm-nav">
            <button class="btn btn-small btn-ghost" type="button" id="norm-prev" ${step === 0 ? 'disabled' : ''}>← Previous</button>
            <span class="norm-progress">Stage ${step + 1} of ${steps.length}: ${escapeHTML(s.label)}</span>
            <button class="btn btn-small btn-primary" type="button" id="norm-next" ${step === steps.length - 1 ? 'disabled' : ''}>Next stage →</button>
          </div>
        </div>`;
      $$('.norm-step', box).forEach((btn) => btn.addEventListener('click', () => { step = Number(btn.dataset.step); render(); }));
      const prev = $('#norm-prev', box);
      const next = $('#norm-next', box);
      if (prev) prev.addEventListener('click', () => { if (step > 0) { step -= 1; render(); } });
      if (next) next.addEventListener('click', () => { if (step < steps.length - 1) { step += 1; render(); } });
    }
    render();
  }

  App.registerWidget('normalization', initNorm);
})(window.DBGuide);
