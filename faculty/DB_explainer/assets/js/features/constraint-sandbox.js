/* Constraint sandbox: simulated INSERTs that test the real rules. */
(function (App) {
  'use strict';

  const { $, $$, escapeHTML, tableHTML, byId, tableDef, DATA } = App;

  function initSandbox() {
    const box = $('#sandbox-widget');
    if (!box) return;

    const extras = { result: [], ticket: [], games: [] };
    let active = 'result';
    let message = null;
    const values = {
      result: { event_id: '2', athlete_id: '2', games_id: '1', score: '12.5', rank_position: '2', medal: 'silver' },
      ticket: { event_id: '1', category: 'Standard', price: '50', quantity: '100' },
      games: { game_year: '2026', season: 'winter', host_city: 'Milan', host_country_id: '1' }
    };

    const nullOpt = '<option value="">(NULL)</option>';
    const eventOptions = (selected) => nullOpt + DATA.event.map((e) => {
      const g = byId('games', 'games_id', e.games_id);
      return `<option value="${e.event_id}"${String(e.event_id) === selected ? ' selected' : ''}>${e.event_id} · ${escapeHTML(e.event_name)} (${escapeHTML(e.gender_category)}) · Games ${e.games_id} (${g ? g.game_year + ' ' + escapeHTML(g.season) : ''})</option>`;
    }).join('');
    const athleteOptions = (selected) => nullOpt + DATA.athlete.map((a) =>
      `<option value="${a.athlete_id}"${String(a.athlete_id) === selected ? ' selected' : ''}>${a.athlete_id} · ${escapeHTML(a.athlete_name)}</option>`).join('');
    const gamesOptions = (selected) => nullOpt + DATA.games.map((g) =>
      `<option value="${g.games_id}"${String(g.games_id) === selected ? ' selected' : ''}>${g.games_id} · ${g.game_year} ${escapeHTML(g.season)} · ${escapeHTML(g.host_city)}</option>`).join('');
    const countryOptions = (selected) => nullOpt + DATA.country.map((c) =>
      `<option value="${c.country_id}"${String(c.country_id) === selected ? ' selected' : ''}>${c.country_id} · ${escapeHTML(c.country_name)}</option>`).join('');
    const seasonOptions = (selected) => nullOpt + [
      { v: 'summer', l: 'summer' }, { v: 'winter', l: 'winter' }, { v: 'autumn', l: 'autumn (invalid — fails CHECK)' }
    ].map((s) => `<option value="${s.v}"${s.v === selected ? ' selected' : ''}>${escapeHTML(s.l)}</option>`).join('');

    const forms = {
      result: {
        hint: 'Composite PK (event_id, athlete_id) · composite FKs → event(event_id, games_id) and athlete_games(athlete_id, games_id) · CHECKs on rank_position and medal',
        fields: [
          { key: 'event_id', kind: 'select', options: () => eventOptions(values.result.event_id) },
          { key: 'athlete_id', kind: 'select', options: () => athleteOptions(values.result.athlete_id) },
          { key: 'games_id', kind: 'select', options: () => gamesOptions(values.result.games_id) },
          { key: 'score', kind: 'number', placeholder: 'nullable' },
          { key: 'rank_position', kind: 'number', placeholder: 'nullable' },
          { key: 'medal', kind: 'text', placeholder: 'gold / silver / bronze or empty' }
        ]
      },
      ticket: {
        hint: 'IDENTITY ticket_id · FK event_id → event · CHECKs: price >= 0 and quantity >= 0 · price, quantity and category are NOT NULL',
        fields: [
          { key: 'event_id', kind: 'select', options: () => eventOptions(values.ticket.event_id) },
          { key: 'category', kind: 'text', placeholder: 'e.g. Standard' },
          { key: 'price', kind: 'number', placeholder: 'must be >= 0' },
          { key: 'quantity', kind: 'number', placeholder: 'whole number >= 0' }
        ]
      },
      games: {
        hint: 'IDENTITY games_id · UNIQUE (game_year, season) · FKs host_country_id → country · CHECKs: game_year 1896–2200 and season summer/winter',
        fields: [
          { key: 'game_year', kind: 'number', placeholder: 'e.g. 2026' },
          { key: 'season', kind: 'select', options: () => seasonOptions(values.games.season) },
          { key: 'host_city', kind: 'text', placeholder: 'e.g. Milan' },
          { key: 'host_country_id', kind: 'select', options: () => countryOptions(values.games.host_country_id) }
        ]
      }
    };

    const baseRows = (table) => DATA[table] || [];
    const nextId = (table) => {
      const key = table + '_id';
      const ids = baseRows(table).map((r) => r[key]).concat(extras[table].map((r) => r[key]));
      return Math.max(0, ...ids) + 1;
    };
    const intOf = (raw) => {
      if (raw.trim() === '') return null;
      const n = Number(raw);
      return Number.isInteger(n) ? n : NaN;
    };
    const numOf = (raw) => {
      if (raw.trim() === '') return null;
      const n = Number(raw);
      return Number.isFinite(n) ? n : NaN;
    };
    const fail = (errno, title, msg, hint) => { message = { ok: false, errno: errno, title: title, msg: msg, hint: hint }; };
    const ok = (msg, hint) => { message = { ok: true, title: 'Row inserted', msg: msg, hint: hint }; };
    const fmt = (v) => (v === null ? 'NULL' : String(v));

    function tryResult() {
      const v = values.result;
      const event_id = intOf(v.event_id);
      const athlete_id = intOf(v.athlete_id);
      const games_id = intOf(v.games_id);
      const score = numOf(v.score);
      const rank_position = intOf(v.rank_position);
      const medal = v.medal.trim() === '' ? null : v.medal.trim();
      const missing = [];
      if (v.event_id === '') missing.push('event_id');
      if (v.athlete_id === '') missing.push('athlete_id');
      if (v.games_id === '') missing.push('games_id');
      if (missing.length) {
        return fail(515, 'NOT NULL · result.' + missing[0],
          `Cannot insert the value NULL into column '${missing[0]}', table 'olympics.dbo.result'; column does not allow nulls. INSERT fails.`,
          'Fill every NOT NULL column. Only score, rank_position and medal can be NULL.');
      }
      if (Number.isNaN(event_id) || Number.isNaN(athlete_id) || Number.isNaN(games_id)) {
        return fail(245, 'Conversion error · result', 'Conversion failed when converting a key value to INT.', 'event_id, athlete_id and games_id must be whole numbers.');
      }
      if (Number.isNaN(score)) return fail(245, 'Conversion error · result.score', 'Error converting data type varchar to DECIMAL(12,3).', 'score must be a number, or empty for NULL.');
      if (Number.isNaN(rank_position)) return fail(245, 'Conversion error · result.rank_position', 'Conversion failed when converting the varchar value to data type int.', 'rank_position must be a whole number, or empty for NULL.');
      if (medal !== null && !['gold', 'silver', 'bronze'].includes(medal)) {
        return fail(547, 'CHECK CK_result_medal',
          `The INSERT statement conflicted with the CHECK constraint "CK_result_medal". The conflict occurred in database "olympics", table "dbo.result", column 'medal'.`,
          `Allowed values are 'gold', 'silver', 'bronze' or NULL. You tried '${medal}'.`);
      }
      if (rank_position !== null && !(rank_position > 0)) {
        return fail(547, 'CHECK CK_result_rank_position',
          `The INSERT statement conflicted with the CHECK constraint "CK_result_rank_position". The conflict occurred in database "olympics", table "dbo.result", column 'rank_position'.`,
          'rank_position must be greater than 0, or NULL.');
      }
      if (DATA.result.concat(extras.result).some((r) => r.event_id === event_id && r.athlete_id === athlete_id)) {
        return fail(2627, 'PRIMARY KEY PK_result',
          `Violation of PRIMARY KEY constraint 'PK_result'. Cannot insert duplicate key in object 'dbo.result'. The duplicate key value is (${event_id}, ${athlete_id}).`,
          'One result per athlete per event: change event_id or athlete_id.');
      }
      const ev = DATA.event.find((e) => e.event_id === event_id);
      if (!ev || ev.games_id !== games_id) {
        const hint = !ev ? `Event ${event_id} does not exist.` : `Event ${event_id} (${ev.event_name}, ${ev.gender_category}) belongs to Games ${ev.games_id}, not Games ${games_id}.`;
        return fail(547, 'FOREIGN KEY FK_result_event',
          `The INSERT statement conflicted with the FOREIGN KEY constraint "FK_result_event". The conflict occurred in database "olympics", table "dbo.event", column 'event_id'.`,
          hint + ' The composite FK needs (event_id, games_id) to match one event row.');
      }
      const ag = DATA.athlete_games.find((a) => a.athlete_id === athlete_id && a.games_id === games_id);
      if (!ag) {
        const athlete = byId('athlete', 'athlete_id', athlete_id);
        const hint = !athlete ? `Athlete ${athlete_id} does not exist.` : `${athlete.athlete_name} has no athlete_games row for Games ${games_id}.`;
        return fail(547, 'FOREIGN KEY FK_result_athlete_games',
          `The INSERT statement conflicted with the FOREIGN KEY constraint "FK_result_athlete_games". The conflict occurred in database "olympics", table "dbo.athlete_games", column 'athlete_id'.`,
          hint + ' Insert the participation (athlete_games) before the result.');
      }
      extras.result.push({ event_id: event_id, athlete_id: athlete_id, games_id: games_id, score: score, rank_position: rank_position, medal: medal, _new: true });
      ok(`Inserted (${event_id}, ${athlete_id}, ${games_id}, score ${fmt(score)}, rank ${fmt(rank_position)}, ${fmt(medal)}).`,
        `The simulated result table now has ${DATA.result.length + extras.result.length} rows. Run the same INSERT again to see error 2627.`);
    }

    function tryTicket() {
      const v = values.ticket;
      const event_id = intOf(v.event_id);
      const price = numOf(v.price);
      const quantity = intOf(v.quantity);
      const category = v.category.trim() === '' ? null : v.category.trim();
      const nullableRaw = { event_id: v.event_id === '', category: category === null, price: v.price.trim() === '', quantity: v.quantity.trim() === '' };
      const missing = ['event_id', 'category', 'price', 'quantity'].filter((c) => nullableRaw[c]);
      if (missing.length) {
        return fail(515, 'NOT NULL · ticket.' + missing[0],
          `Cannot insert the value NULL into column '${missing[0]}', table 'olympics.dbo.ticket'; column does not allow nulls. INSERT fails.`,
          'ticket_id is generated by IDENTITY. event_id, category, price and quantity are required.');
      }
      if (Number.isNaN(event_id)) return fail(245, 'Conversion error · ticket.event_id', 'Conversion failed when converting a key value to INT.', 'event_id must be a whole number.');
      if (Number.isNaN(price)) return fail(245, 'Conversion error · ticket.price', 'Error converting data type varchar to DECIMAL(10,2).', 'price must be a number.');
      if (Number.isNaN(quantity)) return fail(245, 'Conversion error · ticket.quantity', 'Conversion failed when converting the varchar value to data type int.', 'quantity must be a whole number.');
      if (price < 0) {
        return fail(547, 'CHECK CK_ticket_price',
          `The INSERT statement conflicted with the CHECK constraint "CK_ticket_price". The conflict occurred in database "olympics", table "dbo.ticket", column 'price'.`,
          'price must be zero or more.');
      }
      if (quantity < 0) {
        return fail(547, 'CHECK CK_ticket_quantity',
          `The INSERT statement conflicted with the CHECK constraint "CK_ticket_quantity". The conflict occurred in database "olympics", table "dbo.ticket", column 'quantity'.`,
          'quantity must be zero or more.');
      }
      if (!DATA.event.some((e) => e.event_id === event_id)) {
        return fail(547, 'FOREIGN KEY FK_ticket_event',
          `The INSERT statement conflicted with the FOREIGN KEY constraint "FK_ticket_event". The conflict occurred in database "olympics", table "dbo.event", column 'event_id'.`,
          `Event ${event_id} does not exist. The sample data has events 1 to 5.`);
      }
      const id = nextId('ticket');
      extras.ticket.push({ ticket_id: id, event_id: event_id, category: category, price: price, quantity: quantity, _new: true });
      ok(`Inserted ticket_id ${id}: event ${event_id}, '${category}', price ${fmt(price)}, quantity ${fmt(quantity)}.`,
        `IDENTITY generated ticket_id = ${id}. The simulated ticket table now has ${extras.ticket.length} row(s).`);
    }

    function tryGames() {
      const v = values.games;
      const game_year = intOf(v.game_year);
      const season = v.season === '' ? null : v.season;
      const host_city = v.host_city.trim() === '' ? null : v.host_city.trim();
      const host_country_id = intOf(v.host_country_id);
      const nulls = { game_year: v.game_year.trim() === '', season: season === null, host_city: host_city === null, host_country_id: v.host_country_id === '' };
      const missing = ['game_year', 'season', 'host_city', 'host_country_id'].filter((c) => nulls[c]);
      if (missing.length) {
        return fail(515, 'NOT NULL · games.' + missing[0],
          `Cannot insert the value NULL into column '${missing[0]}', table 'olympics.dbo.games'; column does not allow nulls. INSERT fails.`,
          'games_id is generated by IDENTITY. game_year, season, host_city and host_country_id are required.');
      }
      if (Number.isNaN(game_year)) return fail(245, 'Conversion error · games.game_year', 'Error converting data type varchar to SMALLINT.', 'game_year must be a whole number.');
      if (Number.isNaN(host_country_id)) return fail(245, 'Conversion error · games.host_country_id', 'Conversion failed when converting a key value to INT.', 'host_country_id must be a whole number.');
      if (!(game_year >= 1896 && game_year <= 2200)) {
        return fail(547, 'CHECK CK_games_year',
          `The INSERT statement conflicted with the CHECK constraint "CK_games_year". The conflict occurred in database "olympics", table "dbo.games", column 'game_year'.`,
          'game_year must be between 1896 and 2200.');
      }
      if (!['summer', 'winter'].includes(season)) {
        return fail(547, 'CHECK CK_games_season',
          `The INSERT statement conflicted with the CHECK constraint "CK_games_season". The conflict occurred in database "olympics", table "dbo.games", column 'season'.`,
          `season must be 'summer' or 'winter'. You tried '${season}'.`);
      }
      if (DATA.games.concat(extras.games).some((g) => g.game_year === game_year && g.season === season)) {
        return fail(2627, 'UNIQUE UQ_games_year_season',
          `Violation of UNIQUE KEY constraint 'UQ_games_year_season'. Cannot insert duplicate key in object 'dbo.games'. The duplicate key value is (${game_year}, ${season}).`,
          'One Games edition per year and season: 2024 summer already exists. Change the year or the season.');
      }
      if (!DATA.country.some((c) => c.country_id === host_country_id)) {
        return fail(547, 'FOREIGN KEY FK_games_host_country',
          `The INSERT statement conflicted with the FOREIGN KEY constraint "FK_games_host_country". The conflict occurred in database "olympics", table "dbo.country", column 'country_id'.`,
          `Country ${host_country_id} does not exist. The sample data has countries 1 to 6.`);
      }
      const id = nextId('games');
      extras.games.push({ games_id: id, game_year: game_year, season: season, host_city: host_city, host_country_id: host_country_id, _new: true });
      ok(`Inserted games_id ${id}: ${game_year} ${season}, host city ${host_city}, country ${host_country_id}.`,
        `IDENTITY generated games_id = ${id}. The simulated games table now has ${DATA.games.length + extras.games.length} rows.`);
    }

    function fieldHTML(f) {
      const val = values[active][f.key];
      if (f.kind === 'select') {
        return `<div class="sb-field"><label for="sb-${f.key}">${escapeHTML(f.key)}</label><select id="sb-${f.key}" data-field="${f.key}">${f.options()}</select></div>`;
      }
      const type = f.kind === 'number' ? 'number' : 'text';
      const step = f.key === 'quantity' ? ' step="1"' : f.kind === 'number' ? ' step="any"' : '';
      return `<div class="sb-field"><label for="sb-${f.key}">${escapeHTML(f.key)}</label><input id="sb-${f.key}" data-field="${f.key}" type="${type}"${step} value="${escapeHTML(val)}" placeholder="${escapeHTML(f.placeholder || '')}"></div>`;
    }

    function messageHTML() {
      if (!message) return '';
      if (message.ok) {
        return `<div class="sb-result ok"><div class="sb-result-head"><span class="sb-errno">INSERT OK</span><strong>${escapeHTML(message.title)}</strong></div><p>${escapeHTML(message.msg)}</p><p class="sb-hint">${escapeHTML(message.hint)}</p></div>`;
      }
      return `<div class="sb-result err"><div class="sb-result-head"><span class="sb-errno">Msg ${message.errno}</span><span class="sb-name">${escapeHTML(message.title)}</span></div><span class="sb-msg">${escapeHTML(message.msg)}</span><p class="sb-hint">${escapeHTML(message.hint)}</p></div>`;
    }

    function runInsert() {
      message = null;
      if (active === 'result') tryResult();
      else if (active === 'ticket') tryTicket();
      else tryGames();
      render();
    }

    function render() {
      const cfg = forms[active];
      const cols = tableDef(active).columns.map((c) => c.name);
      const rows = baseRows(active).concat(extras[active]);
      box.innerHTML = `
        <div class="sb-tabs">${Object.keys(forms).map((k) =>
          `<button class="sb-tab${k === active ? ' active' : ''}" type="button" data-sb-tab="${k}" aria-pressed="${k === active}">INSERT INTO ${k}</button>`).join('')}</div>
        <p class="mini">${escapeHTML(cfg.hint)}</p>
        <div class="sb-form">${cfg.fields.map(fieldHTML).join('')}</div>
        <div class="sb-actions">
          <button class="btn btn-small btn-primary" type="button" id="sb-insert">Run INSERT</button>
          <button class="btn btn-small btn-ghost" type="button" id="sb-reset">Reset simulated rows</button>
        </div>
        ${messageHTML()}
        <div class="sb-table-title"><span>Simulated table <b>${active}</b></span><span>${rows.length} rows · highlighted = inserted in this demo</span></div>
        ${tableHTML(cols, rows, { rowClass: (r) => (r._new ? 'row-new' : '') })}`;
      $$('[data-sb-tab]', box).forEach((btn) => btn.addEventListener('click', () => {
        active = btn.dataset.sbTab; message = null; render();
      }));
      $$('[data-field]', box).forEach((el) => {
        const eventName = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(eventName, () => { values[active][el.dataset.field] = el.value; });
      });
      $('#sb-insert', box).addEventListener('click', runInsert);
      $('#sb-reset', box).addEventListener('click', () => { extras[active] = []; message = null; render(); });
    }
    render();
  }

  App.registerWidget('sandbox', initSandbox);
})(window.DBGuide);
