/* Isolation anomalies widget and isolation-level matrix. */
(function (App) {
  'use strict';

  const { $, $$, escapeHTML } = App;

  function initIsolation() {
    const box = $('#isolation-widget');
    if (!box) return;

    const anomalies = [
      {
        id: 'dirty', label: 'Dirty read', title: 'Dirty read',
        intro: 'Transaction 2 reads a value written by Transaction 1 before T1 commits. T1 then rolls back — T2 used data that never existed.',
        t1: [`BEGIN TRAN; UPDATE games SET host_city = 'Lyon' WHERE games_id = 1;`, 'ROLLBACK; — the change is undone'],
        t2: ['SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED;', `SELECT host_city FROM games WHERE games_id = 1; → 'Lyon' ← dirty read!`],
        badT2: 1,
        result: '<strong>Dirty read.</strong> Possible only under READ UNCOMMITTED. READ COMMITTED and higher prevent it by waiting for the writer (or reading a committed version).'
      },
      {
        id: 'nonrepeatable', label: 'Non-repeatable read', title: 'Non-repeatable read',
        intro: 'Transaction 1 reads the same row twice inside one transaction. Between the reads, Transaction 2 updates the row and commits; the second read returns a different value.',
        t1: [`BEGIN TRAN; SELECT event_date FROM event WHERE event_id = 1; → '2024-08-04'`, `SELECT event_date FROM event WHERE event_id = 1; → '2024-08-05' ← changed!`],
        t2: [`UPDATE event SET event_date = '2024-08-05' WHERE event_id = 1;`, 'COMMIT;'],
        badT1: 1,
        result: '<strong>Non-repeatable read.</strong> Possible under READ COMMITTED. Prevented by REPEATABLE READ or SERIALIZABLE (shared locks held until commit) and by SNAPSHOT isolation (row versions).'
      },
      {
        id: 'phantom', label: 'Phantom read', title: 'Phantom read',
        intro: 'Transaction 1 counts rows matching a condition twice. Transaction 2 inserts a new row that matches the condition and commits; the second count sees a “phantom” row.',
        t1: ['BEGIN TRAN; SELECT COUNT(*) FROM event WHERE games_id = 1 AND sport_id = 1; → 3', 'SELECT COUNT(*) FROM event WHERE games_id = 1 AND sport_id = 1; → 4 ← new row appears!'],
        t2: [`INSERT INTO event (games_id, sport_id, event_name, gender_category, event_date) VALUES (1, 1, N'4 × 100 m', 'men', '2024-08-09');`, 'COMMIT;'],
        badT1: 1,
        result: '<strong>Phantom read.</strong> Possible under READ COMMITTED and REPEATABLE READ, because those levels lock only rows that already exist. SERIALIZABLE prevents it with range locks; snapshot-based isolation uses row versions so new rows are invisible to the old transaction (but write skew remains possible).'
      },
      {
        id: 'lost', label: 'Lost update', title: 'Lost update',
        intro: 'Illustrative ticket row with quantity = 100. Two transactions read the same old value and write back computed values; the last write silently overwrites the first.',
        t1: ['BEGIN TRAN; SELECT quantity FROM ticket WHERE ticket_id = 1; → 100', 'UPDATE ticket SET quantity = 99 WHERE ticket_id = 1; (100 − 1)', 'COMMIT; → value is 99'],
        t2: ['BEGIN TRAN; SELECT quantity FROM ticket WHERE ticket_id = 1; → 100 (old value)', 'UPDATE ticket SET quantity = 98 WHERE ticket_id = 1; (100 − 2)', 'COMMIT; → overwrites 99 with 98 (lost update)'],
        result: '<strong>Lost update.</strong> 100 − 1 − 2 should be 97, but the final value is 98. Prevent it with an atomic update (<code>SET quantity = quantity − 1</code>), locks (<code>UPDLOCK</code>, SERIALIZABLE), or optimistic concurrency with a row version check.'
      }
    ];

    const matrix = [
      ['Dirty read', 'Possible', 'Prevented', 'Prevented', 'Prevented'],
      ['Non-repeatable read', 'Possible', 'Possible', 'Prevented', 'Prevented'],
      ['Phantom read', 'Possible', 'Possible', 'Possible', 'Prevented']
    ];

    let active = 0;

    function render() {
      const a = anomalies[active];
      const lane = (title, steps, badIndex, cls) => `
        <div class="iso-lane ${cls}"><h4>${escapeHTML(title)}</h4>
          ${steps.map((s, i) => `<div class="iso-step${i === badIndex ? ' bad-step' : ''}"><span class="step-n">${cls.toUpperCase()}-${i + 1}</span><span><code>${escapeHTML(s)}</code></span></div>`).join('')}
        </div>`;
      const matrixRows = matrix.map((row) => `<tr><td>${escapeHTML(row[0])}</td>${row.slice(1).map((v) => `<td>${v === 'Prevented' ? '<span class="perm-yes">Prevented</span>' : '<span class="perm-no">Possible</span>'}</td>`).join('')}</tr>`).join('');

      box.innerHTML = `
        <div class="op-tabs">${anomalies.map((x, i) => `<button class="op-btn${i === active ? ' active' : ''}" type="button" data-iso="${i}" aria-pressed="${i === active}">${escapeHTML(x.label)}</button>`).join('')}</div>
        <div class="iso-panel">
          <h3>${escapeHTML(a.title)}</h3>
          <p class="iso-intro">${escapeHTML(a.intro)}</p>
          <div class="iso-lanes">${lane('Transaction 1', a.t1, a.badT1, 't1')}${lane('Transaction 2', a.t2, a.badT2, 't2')}</div>
          <div class="iso-result">${a.result}</div>
          <div class="iso-matrix">
            <h4>Classic isolation levels and the three read anomalies</h4>
            <div class="table-wrap"><table class="data-table"><thead><tr><th>Anomaly</th><th>READ UNCOMMITTED</th><th>READ COMMITTED</th><th>REPEATABLE READ</th><th>SERIALIZABLE</th></tr></thead><tbody>${matrixRows}</tbody></table></div>
            <p class="mini">SQL Server default: READ COMMITTED. Higher isolation buys correctness with blocking and lower concurrency. SNAPSHOT isolation (row versions) prevents dirty and non-repeatable reads; it removes read/write blocking but can still allow write skew, so use SERIALIZABLE or explicit locks for strict invariants. Locks are held to commit under strict two-phase locking; deadlocks are detected and one transaction is chosen as the victim.</p>
          </div>
        </div>`;
      $$('.op-btn', box).forEach((btn) => btn.addEventListener('click', () => { active = Number(btn.dataset.iso); render(); }));
    }
    render();
  }

  App.registerWidget('isolation', initIsolation);
})(window.DBGuide);
