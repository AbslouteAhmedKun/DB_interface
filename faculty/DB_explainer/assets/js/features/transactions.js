/* ACID transaction demo with buffer, commit, rollback and crash recovery. */
(function (App) {
  'use strict';

  const { $, escapeHTML, tableHTML, DATA } = App;

  function initTx() {
    const box = $('#tx-widget');
    if (!box) return;

    const newAthlete = { athlete_id: 6, athlete_name: 'Usain Bolt', date_of_birth: '1986-08-21' };
    const newAg = { athlete_id: 6, games_id: 1, country_id: 4 };
    const newResult = { event_id: 1, athlete_id: 6, games_id: 1, score: 9.63, rank_position: 1, medal: 'gold' };

    let state;
    function reset() {
      state = {
        phase: 'idle', step: 0, buffer: [], committed: [], logs: [], forceError: false,
        outcome: '<strong>Not started.</strong> Press <em>Begin transaction</em>, then run the three inserts in order. You decide when to commit, roll back, or lose power.'
      };
    }
    reset();

    const log = (text, tone) => { state.logs.push([text, tone || '']); };

    function begin() {
      state.phase = 'active'; state.step = 0; state.buffer = [];
      log('BEGIN TRANSACTION;', '');
      state.outcome = '<strong>Transaction open.</strong> Next: insert the athlete (step 1 of 3).';
    }
    function insertAthlete() {
      state.buffer.push({ table: 'athlete', row: newAthlete });
      state.step = 1;
      log('INSERT athlete (6, Usain Bolt, 1986-08-21) — ok, in buffer', 'ok');
      state.outcome = '<strong>Step 1 of 3 done.</strong> The row is in the transaction buffer. Other sessions using READ COMMITTED cannot see it yet. Next: athlete_games.';
    }
    function insertAg() {
      state.buffer.push({ table: 'athlete_games', row: newAg });
      state.step = 2;
      log('INSERT athlete_games (6, 1, 4 Jamaica) — ok, in buffer', 'ok');
      state.outcome = '<strong>Step 2 of 3 done.</strong> athlete_games links Usain Bolt to the 2024 Games with Jamaica. The composite FK on result needs this row before step 3.';
    }
    function insertResult() {
      if (state.forceError) {
        log("INSERT result — FAILED: CHECK constraint (medal = 'platinum' is not allowed)", 'undo');
        state.phase = 'failed'; state.step = 3;
        state.outcome = '<strong class="bad">Step 3 failed → application rollback.</strong> The CHECK rejected the bad medal. The procedure rolls back in its error handler, so the athlete and athlete_games rows from steps 1 and 2 are undone. Atomicity: all or nothing. Press <em>Rollback</em> to finish.';
        return;
      }
      state.buffer.push({ table: 'result', row: newResult });
      state.step = 3;
      log('INSERT result (event 1, athlete 6, games 1, 9.630, rank 1, gold) — ok, in buffer', 'ok');
      state.outcome = '<strong>Step 3 of 3 done.</strong> All three rows wait in the transaction buffer. Press <em>Commit</em> to make them permanent, or <em>Rollback</em> to discard them.';
    }
    function commit() {
      state.committed = state.buffer.map((item) => Object.assign({}, item.row, { _new: true }));
      state.buffer = [];
      state.phase = 'committed';
      log('COMMIT — log flushed to disk (durable)', 'ok');
      state.outcome = '<strong class="ok">COMMITTED.</strong> All three rows exist together. The FK (athlete_id, games_id) on result needed the athlete_games row first; the transaction guarantees that the athlete, participation and result appear as one unit.';
    }
    function rollback() {
      const n = state.buffer.length;
      state.buffer = [];
      state.phase = 'rolledback';
      log('ROLLBACK — undo ' + n + ' buffered insert' + (n === 1 ? '' : 's'), 'undo');
      state.outcome = '<strong class="bad">ROLLED BACK.</strong> Steps succeeded in the session, but ROLLBACK undoes them together. The database is exactly as before: atomicity means all or nothing.';
    }
    function crash() {
      state.buffer = [];
      state.phase = 'crashed';
      log('Power loss before COMMIT — recovery reads the log and UNDO the uncommitted rows', 'undo');
      state.outcome = '<strong class="bad">CRASH → RECOVERY ROLLBACK.</strong> The uncommitted rows never reached a COMMIT record. Recovery finds them in the log without a COMMIT and undoes them, so no half-registered athlete remains. A committed transaction would be REDONE from the log (durability).';
    }

    function render() {
      const rowsFor = (table) => {
        const committed = state.committed.filter((r) => (table === 'athlete' ? 'date_of_birth' in r : table === 'athlete_games' ? 'country_id' in r : 'event_id' in r));
        const buffered = state.buffer.filter((item) => item.table === table).map((item) => Object.assign({}, item.row, { _buffered: true }));
        return DATA[table].concat(committed, buffered);
      };
      const mark = (r) => (r._buffered ? 'row-warn' : r._new ? 'row-new' : '');
      const cls = (s) => (s === 'ok' ? ' class="ok"' : s === 'undo' ? ' class="undo"' : '');
      const active = state.phase === 'active';
      const canBegin = state.phase === 'idle';
      const canCommit = active && state.step === 3;
      const canAbort = active || state.phase === 'failed';
      const canCrash = active && state.step > 0;
      const canReset = state.phase !== 'idle';
      const stepText = {
        idle: '<b>Step 0 of 3</b> — begin a transaction.',
        committed: '<b>Committed</b> — all three rows are permanent. Press Reset to run again.',
        rolledback: '<b>Rolled back</b> — no new rows remain. Press Reset to run again.',
        crashed: '<b>Crash recovery</b> — uncommitted rows were undone. Press Reset to run again.',
        failed: '<b>Step 3 failed</b> — press Rollback or Reset to finish.'
      }[state.phase];
      let info = stepText;
      if (active) {
        if (state.step === 0) info = '<b>Step 1 of 3</b> — insert the athlete row.';
        else if (state.step === 1) info = '<b>Step 2 of 3</b> — insert athlete_games (participation).';
        else if (state.step === 2) info = '<b>Step 3 of 3</b> — insert the result row.';
        else info = '<b>All 3 inserts are in the buffer</b> — choose Commit, Rollback, or simulate a crash.';
      }
      const logs = state.logs.length
        ? state.logs.map((l) => `<code${cls(l[1])}>${escapeHTML(l[0])}</code>`).join('')
        : '<code>— no statements yet —</code>';
      box.innerHTML = `
        <div class="tx-actions">
          <button class="tx-btn" type="button" id="tx-begin"${canBegin ? '' : ' disabled'}>Begin transaction</button>
          <button class="tx-btn" type="button" id="tx-step1"${active && state.step === 0 ? '' : ' disabled'}>1 · Insert athlete</button>
          <button class="tx-btn" type="button" id="tx-step2"${active && state.step === 1 ? '' : ' disabled'}>2 · Insert athlete_games</button>
          <button class="tx-btn" type="button" id="tx-step3"${active && state.step === 2 ? '' : ' disabled'}>3 · Insert result</button>
          <button class="tx-btn" type="button" id="tx-commit"${canCommit ? '' : ' disabled'}>Commit</button>
          <button class="tx-btn danger" type="button" id="tx-rollback"${canAbort ? '' : ' disabled'}>Rollback</button>
          <button class="tx-btn danger" type="button" id="tx-crash"${canCrash ? '' : ' disabled'}>Simulate crash</button>
          <button class="tx-btn" type="button" id="tx-reset"${canReset ? '' : ' disabled'}>Reset</button>
          <label class="tx-option"><input type="checkbox" id="tx-force-error"${state.forceError ? ' checked' : ''}> Make step 3 fail (bad medal)</label>
        </div>
        <p class="tx-step-info">${info}</p>
        <div class="tx-grid">
          <div class="tx-table-card"><h4>athlete — live table</h4>${tableHTML(['athlete_id', 'athlete_name', 'date_of_birth'], rowsFor('athlete'), { rowClass: mark })}</div>
          <div class="tx-table-card"><h4>athlete_games — live table</h4>${tableHTML(['athlete_id', 'games_id', 'country_id'], rowsFor('athlete_games'), { rowClass: mark })}</div>
          <div class="tx-table-card"><h4>result — live table</h4>${tableHTML(['event_id', 'athlete_id', 'games_id', 'score', 'rank_position', 'medal'], rowsFor('result'), { rowClass: mark })}</div>
        </div>
        <div class="tx-log"><span class="tx-log-label">Transaction log</span>${logs}</div>
        <p class="tx-outcome">${state.outcome}</p>`;
      const bind = (id, fn) => { const b = $('#' + id, box); if (b) b.addEventListener('click', () => { fn(); render(); }); };
      bind('tx-begin', begin);
      bind('tx-step1', insertAthlete);
      bind('tx-step2', insertAg);
      bind('tx-step3', insertResult);
      bind('tx-commit', commit);
      bind('tx-rollback', rollback);
      bind('tx-crash', crash);
      bind('tx-reset', reset);
      const force = $('#tx-force-error', box);
      if (force) force.addEventListener('change', (e) => { state.forceError = e.target.checked; });
    }
    render();
  }

  App.registerWidget('transactions', initTx);
})(window.DBGuide);
