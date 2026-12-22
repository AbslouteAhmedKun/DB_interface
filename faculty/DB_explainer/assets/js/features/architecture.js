/* Three-level data abstraction demo: logical and physical changes. */
(function (App) {
  'use strict';

  const { $ } = App;

  function initArch() {
    const widget = $('#arch-widget');
    if (!widget) return;
    const addBtn = $('#arch-add-col');
    const swapBtn = $('#arch-swap-index');
    const resetBtn = $('#arch-reset');
    const newCol = $('#arch-new-column');
    const indexChip = $('#arch-index-chip');
    const message = $('#arch-message');
    let logical = false;
    let physical = false;

    function render() {
      newCol.hidden = !logical;
      addBtn.classList.toggle('btn-primary', logical);
      addBtn.classList.toggle('btn-ghost', !logical);
      addBtn.setAttribute('aria-pressed', String(logical));
      addBtn.textContent = logical ? 'Logical change applied — undo' : 'Apply a logical change: add column';

      swapBtn.classList.toggle('btn-primary', physical);
      swapBtn.classList.toggle('btn-ghost', !physical);
      swapBtn.setAttribute('aria-pressed', String(physical));
      swapBtn.textContent = physical ? 'Physical change applied — undo' : 'Apply a physical change: rebuild index';

      if (physical) {
        indexChip.textContent = 'ux_organizer_email rebuilt · secondary_fg';
        indexChip.classList.add('chip-hot');
      } else {
        indexChip.textContent = 'ux_organizer_email (filtered)';
        indexChip.classList.remove('chip-hot');
      }

      if (logical && physical) {
        message.textContent = 'Both changes applied: the conceptual schema has a new ticket.note column, and the physical index was rebuilt. Views and the 16-table design keep working — that is logical and physical data independence.';
      } else if (logical) {
        message.textContent = 'Conceptual schema changed: ticket gains a nullable note column. The external views (medal table, schedule, directory) still select their named columns and keep working — logical data independence.';
      } else if (physical) {
        message.textContent = 'Physical schema changed: ux_organizer_email was rebuilt on the secondary filegroup. The conceptual tables, keys and queries did not change — physical data independence.';
      } else {
        message.textContent = 'Try the two changes. Watch which level changes and which levels do not.';
      }
    }
    addBtn.addEventListener('click', () => { logical = !logical; render(); });
    swapBtn.addEventListener('click', () => { physical = !physical; render(); });
    resetBtn.addEventListener('click', () => { logical = false; physical = false; render(); });
    render();
  }

  App.registerWidget('architecture', initArch);
})(window.DBGuide);
