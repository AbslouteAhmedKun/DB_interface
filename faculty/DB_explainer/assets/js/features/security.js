/* Security roles and permissions widget. */
(function (App) {
  'use strict';

  const { $, $$, escapeHTML } = App;

  function initSecurity() {
    const box = $('#security-widget');
    if (!box) return;
    const roles = [
      {
        id: 'app_reader', title: 'Spectator / reporting app',
        summary: 'Reads only reporting views. Cannot see base tables, scores or personal data.',
        grants: [
          'GRANT SELECT ON dbo.vw_medal_table TO app_reader;',
          'GRANT SELECT ON dbo.vw_event_schedule TO app_reader;',
          'DENY SELECT ON dbo.athlete TO app_reader;',
          'DENY SELECT ON dbo.result TO app_reader;'
        ]
      },
      {
        id: 'event_manager', title: 'Event manager (data entry)',
        summary: 'Reads and writes events, participations and results through a procedure; cannot delete results or change the schema.',
        grants: [
          'GRANT SELECT, INSERT, UPDATE ON dbo.event TO event_manager;',
          'GRANT SELECT, INSERT, UPDATE ON dbo.result TO event_manager;',
          'GRANT EXECUTE ON dbo.usp_register_result TO event_manager;',
          'DENY DELETE ON dbo.result TO event_manager;'
        ]
      },
      {
        id: 'dba', title: 'DBA / db_owner',
        summary: 'Full control: schema changes, permissions, backups. Used for administration only — applications never connect with this role.',
        grants: [
          'ALTER ANY SCHEMA TO dba_role;',
          'GRANT CONTROL ON DATABASE::olympics TO dba_role;',
          'GRANT BACKUP DATABASE TO dba_role;',
          'GRANT ALTER ANY DATABASE TO dba_role;'
        ]
      }
    ];
    const perms = [
      ['SELECT on reporting views', true, true, true],
      ['SELECT on base tables', false, true, true],
      ['INSERT / UPDATE event and result', false, true, true],
      ['DELETE result', false, false, true],
      ['ALTER / DROP schema objects', false, false, true],
      ['EXECUTE usp_register_result', false, true, true],
      ['BACKUP DATABASE', false, false, true]
    ];
    let active = 1;

    function render() {
      const role = roles[active];
      const head = `<tr><th>Permission</th>${roles.map((r, i) => `<th${i === active ? ' class="role-col-active"' : ''}>${escapeHTML(r.id)}</th>`).join('')}</tr>`;
      const body = perms.map((p) => `<tr><td>${escapeHTML(p[0])}</td>${[1, 2, 3].map((i) => `<td>${p[i] ? '<span class="perm-yes">Allowed</span>' : '<span class="perm-no">Denied</span>'}</td>`).join('')}</tr>`).join('');
      box.innerHTML = `
        <div class="role-tabs">${roles.map((r, i) => `<button class="role-btn${i === active ? ' active' : ''}" type="button" data-role="${i}" aria-pressed="${i === active}">${escapeHTML(r.title)}</button>`).join('')}</div>
        <div class="security-layout">
          <div class="table-wrap"><table class="data-table"><thead>${head}</thead><tbody>${body}</tbody></table></div>
          <div>
            <p class="role-summary"><strong>${escapeHTML(role.title)}.</strong> ${escapeHTML(role.summary)}</p>
            <ul class="grant-stmts">${role.grants.map((g) => `<li>${escapeHTML(g)}</li>`).join('')}</ul>
            <p class="mini security-note">Least privilege: start with no rights, add only what the job needs, test with a login that has that role.</p>
          </div>
        </div>`;
      $$('.role-btn', box).forEach((btn) => btn.addEventListener('click', () => { active = Number(btn.dataset.role); render(); }));
    }
    render();
  }

  App.registerWidget('security', initSecurity);
})(window.DBGuide);
