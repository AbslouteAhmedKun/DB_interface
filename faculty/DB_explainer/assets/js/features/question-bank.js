/* Question bank with all slide questions and Olympics practice. */
(function (App) {
  'use strict';

  const { $, $$, escapeHTML } = App;

  function initQuestionBank() {
    const box = $('#quiz-widget');
    if (!box) return;
    const questions = [
      /* ---- Chapter 1 Quick Practice ---- */
      {
        group: 'quick', source: 'Quick Practice 1',
        q: 'In a Student table, what is “Age”?',
        options: ['Record / Tuple', 'Column / Field / Attribute', 'Cell / Value', 'Metadata'],
        answer: 1,
        why: 'Age is a column, also called a field or attribute. It stores one property, and every Age value uses the same data type.'
      },
      {
        group: 'quick', source: 'Quick Practice 2',
        q: 'What is one complete student row called?',
        options: ['Column / Field', 'Record / Tuple', 'Domain', 'Metadata'],
        answer: 1,
        why: 'One complete student row is a record, also called a tuple. In the slide example, the row for StudentID 1002 (Omar, 21, IS) is one complete record.'
      },
      {
        group: 'quick', source: 'Quick Practice 3',
        q: 'What is the value at Row 2 × Age?',
        options: ['Cell / Value', 'Record / Tuple', 'Key attribute', 'Table / Relation'],
        answer: 0,
        why: 'A cell is the intersection of one row and one column. In the slide Student table, Row 2 (Omar) × Age has the value 21.'
      },
      {
        group: 'quick', source: 'Quick Practice 4',
        q: 'What describes the type and rules of a column?',
        options: ['Data', 'Metadata', 'Instance', 'Query'],
        answer: 1,
        why: 'Metadata is data about data: column names, data types, keys, constraints and relationships. The slide calls StudentID “INT, primary key, NOT NULL, unique”.'
      },
      {
        group: 'quick', source: 'Quick Practice 5',
        q: 'Who stores and manages persistent data?',
        options: ['The client browser', 'The application program', 'The database / DBMS server', 'The report viewer'],
        answer: 2,
        why: 'The database / DBMS server stores persistent data and manages access to it. The client displays results, and the application server applies business rules.'
      },
      {
        group: 'quick', source: 'DDL exam question',
        q: 'Which command creates a table?',
        options: ['INSERT', 'SELECT', 'CREATE TABLE', 'UPDATE'],
        answer: 2,
        why: 'CREATE TABLE is a DDL command that defines columns, data types and constraints. INSERT, UPDATE and DELETE are DML; SELECT is DQL.'
      },

      /* ---- Review and Practice: Conceptual Review Questions ---- */
      {
        group: 'conceptual', source: 'Conceptual review 1',
        q: 'Which statement correctly distinguishes a candidate key, a primary key and a foreign key?',
        options: [
          'A primary key is any minimal superkey; a candidate key is the one chosen by the designer; a foreign key must be unique in its own table.',
          'A candidate key is a minimal superkey; the primary key is the candidate key chosen by the designer; a foreign key is an attribute in one table that references the primary key of another table.',
          'A foreign key must always be a superkey of its table.',
          'A candidate key may contain NULL, but a primary key may not.'
        ],
        answer: 1,
        why: 'A candidate key is a minimal superkey; the designer picks one candidate key as the primary key. A foreign key is an attribute in one relation that references the primary key of another relation (for example instructor.dept_name → department.dept_name).'
      },
      {
        group: 'conceptual', source: 'Conceptual review 2',
        q: 'Weak entity vs strong entity — why can a weak entity not stand alone?',
        options: [
          'It has no attributes.',
          'It has no key of its own; it depends on an owner entity and is identified by the owner\'s key plus a partial key.',
          'It cannot have relationships with other entities.',
          'It must be stored outside the database.'
        ],
        answer: 1,
        why: 'A weak entity depends on another entity and has no key of its own. The slides use a child in a parent/child relation: it is identified by the parent key plus a partial key, so it cannot exist without its owner.'
      },
      {
        group: 'conceptual', source: 'Conceptual review 3',
        q: 'Why can a table be in 3NF but still violate BCNF?',
        options: [
          '3NF allows repeating groups.',
          '3NF allows transitive dependencies.',
          'BCNF is stricter: every determinant must be a candidate key; overlapping candidate keys can leave a non-candidate determinant that 3NF permits.',
          '3NF applies only to tables without a primary key.'
        ],
        answer: 2,
        why: 'BCNF requires every determinant to be a candidate key. In the slide StudentCourseInstructor table, Instructor → Course holds, but Instructor is not a candidate key (the candidate keys are {Student, Course} and {Student, Instructor}), so the table is in 3NF but violates BCNF.'
      },
      {
        group: 'conceptual', source: 'Conceptual review 4',
        q: 'Clustered vs non-clustered index — what is the difference?',
        options: [
          'A clustered index is a separate structure with row locators; many can exist per table. A non-clustered index sets physical row order; only one exists.',
          'A clustered index determines physical row order and only one exists per table; a non-clustered index is a separate structure with row locators and many can exist.',
          'Clustered indexes work only on text columns; non-clustered indexes work only on numbers.',
          'They are the same; only the name differs.'
        ],
        answer: 1,
        why: 'The clustered index defines the physical order of rows, so a table can have only one. Non-clustered (secondary) indexes are separate structures pointing to row locators, and a table can have many.'
      },
      {
        group: 'conceptual', source: 'Conceptual review 5',
        q: 'Explain ACID with a banking system example. Which answer is correct?',
        options: [
          'Atomicity: debit and credit happen together or not at all. Consistency: rules and constraints hold before and after. Isolation: concurrent transfers do not see half-finished work. Durability: a committed transfer survives a crash.',
          'Atomicity: transfers are fast. Consistency: all accounts have the same balance. Isolation: customers cannot see their balance. Durability: transfers are stored in memory only.',
          'ACID applies only to NoSQL databases; SQL databases use BASE.',
          'Atomicity means the transfer can be retried; Isolation means accounts are locked forever.'
        ],
        answer: 0,
        why: 'A $500 transfer debits one account and credits another. Atomicity makes the pair all or nothing; consistency keeps constraints true; isolation hides uncommitted work from other transactions; durability keeps a committed transfer after a crash.'
      },
      {
        group: 'conceptual', source: 'Conceptual review 6',
        q: 'Optimistic vs pessimistic concurrency control — what is the difference?',
        options: [
          'Pessimistic checks a version only at commit; optimistic locks rows before reading.',
          'Pessimistic locks rows before reading or changing them; optimistic checks a version or timestamp at update time and retries if the row changed.',
          'Both use no locks and never retry.',
          'Optimistic control works only for single-user databases.'
        ],
        answer: 1,
        why: 'Pessimistic control prevents conflicts by locking rows before use, so others wait. Optimistic control assumes conflicts are rare: it updates only if the version or timestamp still matches, otherwise it retries.'
      },
      {
        group: 'conceptual', source: 'Conceptual review 7',
        q: 'When would you choose NoSQL over a relational database?',
        options: [
          'When you need strict multi-table ACID transactions for money movement.',
          'When data is structured and has many complex JOIN relationships.',
          'When data is massive, semi-structured or rapidly changing, and horizontal scale and a flexible schema matter more than strict joins and ACID.',
          'Never; NoSQL cannot store data.'
        ],
        answer: 2,
        why: 'NoSQL fits massive, unstructured or semi-structured data (JSON documents, key-value, graphs, wide columns) that must scale out horizontally. Relational SQL still fits structured data with complex joins and strict ACID.'
      },

      /* ---- Architectural Decision Checklist ---- */
      {
        group: 'architecture', source: 'Decision checklist 1',
        q: 'Is your data structure predictable and relational, with complex JOIN relationships and well-defined tables? Which choice fits?',
        options: ['SQL (relational)', 'NoSQL (non-relational)'],
        answer: 0,
        why: 'Choose SQL when you have complex JOIN relationships and well-defined tables.'
      },
      {
        group: 'architecture', source: 'Decision checklist 2',
        q: 'Do you require zero risk of transactional errors (for example money movement)? Which choice fits?',
        options: ['SQL (relational)', 'NoSQL (non-relational)'],
        answer: 0,
        why: 'Choose SQL for mandatory ACID consistency, such as a bank transfer or financial record.'
      },
      {
        group: 'architecture', source: 'Decision checklist 3',
        q: 'Are you processing massive unstructured or semi-structured data (for example JSON documents or key-value data)? Which choice fits?',
        options: ['SQL (relational)', 'NoSQL (non-relational)'],
        answer: 1,
        why: 'Choose NoSQL for JSON documents, key-value data, graphs or wide-column data that do not fit fixed tables.'
      },
      {
        group: 'architecture', source: 'Decision checklist 4',
        q: 'Do you need instant, massive horizontal scale across distributed server clusters? Which choice fits?',
        options: ['SQL (relational)', 'NoSQL (non-relational)'],
        answer: 1,
        why: 'Choose NoSQL to scale out across distributed server clusters; relational systems typically scale up with a bigger server.'
      },
      {
        group: 'architecture', source: 'Decision checklist 5',
        q: 'Modern enterprise applications often use both SQL for transactions and NoSQL for caching or analytics. What is this called?',
        options: ['Sharding', 'Polyglot persistence', 'Denormalization', 'Replication'],
        answer: 1,
        why: 'Polyglot persistence means using several database types together: SQL for the transactional system of record and NoSQL for caching, search or analytics.'
      },

      /* ---- Olympics database practice (existing quiz) ---- */
      {
        group: 'olympics', source: 'Olympics quiz 1',
        q: 'Which constraint stops a result row for an athlete who is not registered at those Games?',
        options: ['PRIMARY KEY (event_id, athlete_id)', 'CHECK constraint on medal', 'Composite FOREIGN KEY (athlete_id, games_id) → athlete_games', 'UNIQUE (game_year, season) on games'],
        answer: 2,
        why: 'A result must match an athlete_games row for the same athlete and the same Games. The composite foreign key FK_result_athlete_games enforces that pair.'
      },
      {
        group: 'olympics', source: 'Olympics quiz 2',
        q: 'A flat table has key (event_id, athlete_id), but event_name depends only on event_id. Which normal form does it violate?',
        options: ['First normal form (1NF)', 'Second normal form (2NF)', 'Third normal form (3NF)', 'Boyce-Codd normal form (BCNF)'],
        answer: 1,
        why: 'event_name depends on part of the composite key, not the whole key. That is a partial dependency, which 2NF removes by moving event data to the event table.'
      },
      {
        group: 'olympics', source: 'Olympics quiz 3',
        q: 'Why does games have UNIQUE (game_year, season)?',
        options: ['To stop a city from hosting twice', 'So one year can hold a summer edition and a winter edition', 'To require that season is summer or winter', 'To link each Games edition to its host country'],
        answer: 1,
        why: 'A year can have two editions: 2024 summer and 2024 winter, for example. The pair (game_year, season) is unique, while game_year alone is not. The allowed season values are enforced by a CHECK, not by this UNIQUE.'
      },
      {
        group: 'olympics', source: 'Olympics quiz 4',
        q: 'Which join keeps the 2022 winter Games in the result when it has no events?',
        options: ['INNER JOIN from event to games', 'LEFT JOIN from games to event', 'CROSS JOIN of games and event', 'SELF JOIN of games to games'],
        answer: 1,
        why: 'With games on the left, LEFT JOIN keeps every Games edition. For 2022 winter there is no matching event row, so the event columns become NULL.'
      },
      {
        group: 'olympics', source: 'Olympics quiz 5',
        q: 'A sponsor row has home_country_id = NULL. What does the predicate home_country_id = 1 evaluate to?',
        options: ['TRUE', 'FALSE', 'UNKNOWN', '0'],
        answer: 2,
        why: 'Any comparison with NULL gives UNKNOWN, not FALSE. A WHERE clause keeps a row only when the predicate is TRUE, so this row is filtered out.'
      },
      {
        group: 'olympics', source: 'Olympics quiz 6',
        q: 'Which object makes organizer_email unique only when it is not NULL?',
        options: ['PRIMARY KEY on organizer_id', 'Filtered unique index ux_organizer_email', 'CHECK constraint on organizer_email', 'UNIQUE constraint on organizer_name'],
        answer: 1,
        why: 'ux_organizer_email is a unique index with the filter WHERE organizer_email IS NOT NULL. Many organizers can have NULL email, but two non-NULL emails cannot match.'
      },
      {
        group: 'olympics', source: 'Olympics quiz 7',
        q: 'Power fails just after COMMIT returns. Which mechanism restores the committed rows?',
        options: ['ROLLBACK from the application', 'REDO from the transaction log (write-ahead logging)', 'Checkpoint deletion', 'TRUNCATE TABLE'],
        answer: 1,
        why: 'Durability: the log record is flushed before COMMIT returns. After a crash, recovery REDOs committed transactions from the log and UNDOs uncommitted ones.'
      },
      {
        group: 'olympics', source: 'Olympics quiz 8',
        q: 'Transaction 2 reads host_city = Lyon as written by Transaction 1. Transaction 1 then rolls back. Which anomaly is this?',
        options: ['Dirty read', 'Phantom read', 'Lost update', 'Deadlock'],
        answer: 0,
        why: 'Transaction 2 read uncommitted data that never became permanent. READ UNCOMMITTED allows this; READ COMMITTED and higher prevent it.'
      },
      {
        group: 'olympics', source: 'Olympics quiz 9',
        q: 'Which SQL Server error number reports a FOREIGN KEY or CHECK violation?',
        options: ['515', '2627', '547', '2601'],
        answer: 2,
        why: 'Error 547 means the statement conflicted with a FOREIGN KEY, CHECK or other constraint. 515 is a NULL in a NOT NULL column; 2627 is a primary key or unique violation; 2601 is a unique index violation.'
      },
      {
        group: 'olympics', source: 'Olympics quiz 10',
        q: 'Which relational algebra operation answers: “sports that have an event at every summer Games”?',
        options: ['Join (⋈)', 'Union (∪)', 'Set difference (−)', 'Division (÷)'],
        answer: 3,
        why: 'Division finds the values in one relation that match every value in another: sports divided by summer Games. In SQL it is written with double NOT EXISTS.'
      }
    ];

    const groups = [
      { label: 'All slide questions', note: 'All 18 questions from the slide decks: Chapter 1 Quick Practice (5), the DDL exam question (1), the seven Conceptual Review questions and the five Architectural Decision Checklist questions. The challenge question and normalization exercise are below.', filter: (q) => q.group !== 'olympics' },
      { label: 'Quick Practice · 6', note: 'Chapter 1 Quick Practice (5 questions) plus the DDL exam question from the DDL worked example.', filter: (q) => q.group === 'quick' },
      { label: 'Conceptual Review · 7', note: 'Seven conceptual review questions from the Review and Practice slides.', filter: (q) => q.group === 'conceptual' },
      { label: 'Architecture choices · 5', note: 'The Architectural Decision Checklist from the SQL vs NoSQL slides: choose SQL or NoSQL, then answer the polyglot persistence question.', filter: (q) => q.group === 'architecture' },
      { label: 'Olympics practice · 10', note: 'Extra practice questions tied to the Olympics database schema and lab examples.', filter: (q) => q.group === 'olympics' }
    ];
    const answers = questions.map(() => null);
    let activeGroup = 0;

    function render() {
      const group = groups[activeGroup];
      const visible = [];
      questions.forEach((q, i) => { if (group.filter(q)) visible.push({ q: q, i: i }); });
      const answered = visible.filter((x) => answers[x.i] !== null).length;
      const score = visible.reduce((n, x) => n + (answers[x.i] === x.q.answer ? 1 : 0), 0);
      const pct = visible.length ? Math.round((answered / visible.length) * 100) : 0;
      box.innerHTML = `
        <div class="quiz-tabs">${groups.map((g, gi) => `<button class="quiz-tab${gi === activeGroup ? ' active' : ''}" type="button" data-group="${gi}" aria-pressed="${gi === activeGroup}">${escapeHTML(g.label)}</button>`).join('')}</div>
        <p class="quiz-group-note">${escapeHTML(group.note)}</p>
        <div class="quiz-top">
          <div class="quiz-score">Score: <b>${score} / ${visible.length}</b> · answered ${answered} of ${visible.length}</div>
          <div class="quiz-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
          <button class="btn btn-small btn-ghost" type="button" id="quiz-reset">Reset this group</button>
        </div>
        ${visible.map((x) => {
          const q = x.q, i = x.i;
          const picked = answers[i];
          const opts = q.options.map((opt, oi) => {
            let cls = '';
            if (picked !== null) {
              if (oi === q.answer) cls = ' correct';
              else if (oi === picked) cls = ' wrong';
            }
            return `<button class="quiz-opt${cls}" type="button" data-q="${i}" data-o="${oi}"${picked !== null ? ' disabled' : ''}><span class="opt-letter">${'ABCD'[oi]}</span><span>${escapeHTML(opt)}</span></button>`;
          }).join('');
          const explain = picked === null ? '' : `<p class="quiz-explain"><b class="${picked === q.answer ? 'ok' : 'bad'}">${picked === q.answer ? 'Correct.' : 'Not quite.'}</b> ${escapeHTML(q.why)}</p>`;
          return `<article class="quiz-q"><h3><span class="quiz-num">Q${i + 1}</span><span>${escapeHTML(q.q)}<span class="quiz-source">${escapeHTML(q.source)}</span></span></h3><div class="quiz-options">${opts}</div>${explain}</article>`;
        }).join('')}`;
      $$('.quiz-tab', box).forEach((btn) => btn.addEventListener('click', () => { activeGroup = Number(btn.dataset.group); render(); }));
      $$('.quiz-opt', box).forEach((btn) => btn.addEventListener('click', () => {
        const qi = Number(btn.dataset.q);
        if (answers[qi] !== null) return;
        answers[qi] = Number(btn.dataset.o);
        render();
      }));
      $('#quiz-reset', box).addEventListener('click', () => {
        visible.forEach((x) => { answers[x.i] = null; });
        render();
      });
    }
    render();
  }

  App.registerWidget('quiz', initQuestionBank);
})(window.DBGuide);
