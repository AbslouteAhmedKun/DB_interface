/* Related-tables story: finding the youngest student and their hostel. */
(function (App) {
  'use strict';

  const { $, escapeHTML, tableHTML } = App;

  function initHostel() {
    const box = $('#hostel-widget');
    if (!box) return;
    const T1 = [{ roll: '01', address: 'KOL' }, { roll: '02', address: 'DEL' }, { roll: '03', address: 'MUM' }];
    const T2 = [{ roll: '01', name: 'ABC', age: 19 }, { roll: '02', name: 'DEF', age: 22 }, { roll: '03', name: 'XYZ', age: 28 }];
    const T3 = [{ roll: '01', year: 'I' }, { roll: '02', year: 'II' }, { roll: '03', year: 'I' }];
    const T4 = [{ year: 'I', hostel: 'H1' }, { year: 'II', hostel: 'H2' }];
    const steps = [
      { title: 'Read the tables', text: 'T1 stores the address; T2 stores the name and age. Both share <code>Roll</code>. Roll 02 is DEL in T1 and DEF, age 22 in T2: the same Roll means the same student. Do not join by row number — join by the matching value in the shared attribute.', h: {} },
      { title: 'Find the youngest student', text: 'Scan T2 for the minimum Age: 19. The youngest student is ABC with Roll 01.', h: { t2: '01' } },
      { title: 'Follow Roll to Year', text: 'Roll is the link across T1, T2 and T3. Use Roll 01 in T3: Roll 01 → Year I. The output of one link becomes the input to the next.', h: { t2: '01', t3: '01' } },
      { title: 'Follow Year to Hostel', text: 'Year connects T3 to T4. Year I → Hostel H1. Reasoning chain: minimum Age → Roll → Year → Hostel.', h: { t2: '01', t3: '01', t4: 'I' } },
      { title: 'Answer', text: 'The youngest student is ABC (Roll 01) and lives in Hostel H1. Age and Hostel sat in different tables; shared attributes <code>Roll</code> and <code>Year</code> let us combine them.', h: { t2: '01', t3: '01', t4: 'I' }, answer: true }
    ];
    let step = 0;
    function render() {
      const s = steps[step];
      const cls = (rows, key, val) => (r) => (val && r[key] === val ? 'hl' : '');
      box.innerHTML = `
        <p class="ss-desc"><strong>Step ${step + 1}: ${escapeHTML(s.title)}.</strong> ${s.text}</p>
        <div class="story-tables">
          <div><h4>T1 · Student Address</h4>${tableHTML([{ key: 'roll', label: 'Roll' }, { key: 'address', label: 'Address' }], T1, { rowClass: cls(T1, 'roll', s.h.t1) })}</div>
          <div><h4>T2 · Student Details</h4>${tableHTML([{ key: 'roll', label: 'Roll' }, { key: 'name', label: 'Name' }, { key: 'age', label: 'Age' }], T2, { rowClass: cls(T2, 'roll', s.h.t2) })}</div>
          <div><h4>T3 · Student Year</h4>${tableHTML([{ key: 'roll', label: 'Roll' }, { key: 'year', label: 'Year' }], T3, { rowClass: cls(T3, 'roll', s.h.t3) })}</div>
          <div><h4>T4 · Year–Hostel</h4>${tableHTML([{ key: 'year', label: 'Year' }, { key: 'hostel', label: 'Hostel' }], T4, { rowClass: cls(T4, 'year', s.h.t4) })}</div>
        </div>
        <div class="story-controls">
          <button class="btn btn-small btn-ghost" type="button" id="story-prev"${step === 0 ? ' disabled' : ''}>← Previous</button>
          <button class="btn btn-small btn-primary" type="button" id="story-next"${step === steps.length - 1 ? ' disabled' : ''}>Next step →</button>
          <button class="btn btn-small btn-plain" type="button" id="story-reset">Reset</button>
          <span class="story-step-label">Step ${step + 1} of ${steps.length}</span>
        </div>
        ${s.answer ? '<div class="story-answer"><strong>Answer:</strong> The youngest student (ABC, Roll 01) lives in <strong>Hostel H1</strong>. Minimum Age → Roll → Year → Hostel.</div>' : ''}`;
      $('#story-prev', box).addEventListener('click', () => { if (step > 0) { step -= 1; render(); } });
      $('#story-next', box).addEventListener('click', () => { if (step < steps.length - 1) { step += 1; render(); } });
      $('#story-reset', box).addEventListener('click', () => { step = 0; render(); });
    }
    render();
  }

  App.registerWidget('hostel story', initHostel);
})(window.DBGuide);
