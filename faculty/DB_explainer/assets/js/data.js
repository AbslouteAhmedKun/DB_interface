/* Olympics database metadata and sample rows.
   Mirrors olympics-database/olympics.sql and olympics-database/sample_data.sql. */
window.OLYMPICS_DB = {
  meta: {
    name: 'olympics',
    tables: 16,
    relations: 21,
    uniqueKeys: 6,
    checkConstraints: 7,
    tests: 87
  },

  /* Positions are top-left corners on an SVG canvas of 1340 x 780. */
  tables: [
    {
      name: 'country', kind: 'table', pos: { x: 330, y: 24 },
      columns: [
        { name: 'country_id', type: 'INT', pk: true, identity: true, nullable: false },
        { name: 'country_name', type: 'VARCHAR(100)', unique: true, nullable: false }
      ],
      uniques: [['country_name']], checks: [], indexes: [],
      notes: 'country_id is the surrogate primary key. country_name is the natural key and is unique.'
    },
    {
      name: 'sport', kind: 'table', pos: { x: 950, y: 480 },
      columns: [
        { name: 'sport_id', type: 'INT', pk: true, identity: true, nullable: false },
        { name: 'sport_name', type: 'VARCHAR(100)', unique: true, nullable: false }
      ],
      uniques: [['sport_name']], checks: [], indexes: [],
      notes: 'Small reference table for sports. sport_name is unique.'
    },
    {
      name: 'games', kind: 'table', pos: { x: 120, y: 280 },
      columns: [
        { name: 'games_id', type: 'INT', pk: true, identity: true, nullable: false },
        { name: 'game_year', type: 'SMALLINT', nullable: false },
        { name: 'season', type: 'VARCHAR(10)', nullable: false },
        { name: 'host_city', type: 'VARCHAR(100)', nullable: false },
        { name: 'host_country_id', type: 'INT', fk: true, nullable: false }
      ],
      uniques: [['game_year', 'season']],
      checks: [
        { name: 'game_year range', expr: 'game_year BETWEEN 1896 AND 2200' },
        { name: 'season values', expr: "season IN ('summer', 'winter')" }
      ],
      indexes: [],
      notes: 'One Olympic Games edition. (game_year, season) is unique, so a year can hold a summer and a winter edition.'
    },
    {
      name: 'athlete', kind: 'table', pos: { x: 70, y: 660 },
      columns: [
        { name: 'athlete_id', type: 'INT', pk: true, identity: true, nullable: false },
        { name: 'athlete_name', type: 'VARCHAR(100)', nullable: false },
        { name: 'date_of_birth', type: 'DATE', nullable: true }
      ],
      uniques: [], checks: [], indexes: [],
      notes: 'The country an athlete represents is NOT stored here; it belongs to each participation row in athlete_games.'
    },
    {
      name: 'athlete_games', kind: 'association', pos: { x: 210, y: 470 },
      columns: [
        { name: 'athlete_id', type: 'INT', pk: true, fk: true, nullable: false },
        { name: 'games_id', type: 'INT', pk: true, fk: true, nullable: false },
        { name: 'country_id', type: 'INT', fk: true, nullable: false }
      ],
      uniques: [], checks: [], indexes: [],
      notes: 'Association table for athlete <-> games. Carries country_id: the country represented at those Games.'
    },
    {
      name: 'coach', kind: 'table', pos: { x: 330, y: 660 },
      columns: [
        { name: 'coach_id', type: 'INT', pk: true, identity: true, nullable: false },
        { name: 'coach_name', type: 'VARCHAR(100)', nullable: false },
        { name: 'country_id', type: 'INT', fk: true, nullable: false }
      ],
      uniques: [], checks: [], indexes: [],
      notes: 'Every coach belongs to one country. Coaches train athletes through athlete_coach.'
    },
    {
      name: 'athlete_coach', kind: 'association', pos: { x: 24, y: 470 },
      columns: [
        { name: 'athlete_id', type: 'INT', pk: true, fk: true, nullable: false },
        { name: 'coach_id', type: 'INT', pk: true, fk: true, nullable: false }
      ],
      uniques: [], checks: [], indexes: [],
      notes: 'Association table for the M:N relation athlete <-> coach.'
    },
    {
      name: 'referee', kind: 'table', pos: { x: 890, y: 680 },
      columns: [
        { name: 'referee_id', type: 'INT', pk: true, identity: true, nullable: false },
        { name: 'referee_name', type: 'VARCHAR(100)', nullable: false },
        { name: 'date_of_birth', type: 'DATE', nullable: true },
        { name: 'sport_id', type: 'INT', fk: true, nullable: false },
        { name: 'country_id', type: 'INT', fk: true, nullable: false }
      ],
      uniques: [], checks: [], indexes: [],
      notes: 'Every referee belongs to one country and is assigned to one sport.'
    },
    {
      name: 'event', kind: 'table', pos: { x: 620, y: 280 },
      columns: [
        { name: 'event_id', type: 'INT', pk: true, identity: true, nullable: false },
        { name: 'games_id', type: 'INT', fk: true, nullable: false },
        { name: 'sport_id', type: 'INT', fk: true, nullable: false },
        { name: 'event_name', type: 'VARCHAR(150)', nullable: false },
        { name: 'gender_category', type: 'VARCHAR(30)', nullable: false },
        { name: 'event_date', type: 'DATE', nullable: false }
      ],
      uniques: [
        ['event_id', 'games_id'],
        ['games_id', 'sport_id', 'event_name', 'gender_category']
      ],
      checks: [], indexes: [],
      notes: 'An event belongs to one sport and one Games edition. UNIQUE (event_id, games_id) lets result reference the event with its composite foreign key.'
    },
    {
      name: 'result', kind: 'table', pos: { x: 1090, y: 280 },
      columns: [
        { name: 'event_id', type: 'INT', pk: true, fk: true, nullable: false },
        { name: 'athlete_id', type: 'INT', pk: true, fk: true, nullable: false },
        { name: 'games_id', type: 'INT', fk: true, nullable: false },
        { name: 'score', type: 'DECIMAL(12,3)', nullable: true },
        { name: 'rank_position', type: 'INT', nullable: true },
        { name: 'medal', type: 'VARCHAR(10)', nullable: true }
      ],
      uniques: [],
      checks: [
        { name: 'rank_position positive', expr: 'rank_position IS NULL OR rank_position > 0' },
        { name: 'medal values', expr: "medal IS NULL OR medal IN ('gold', 'silver', 'bronze')" }
      ],
      indexes: [],
      notes: 'One result per athlete per event. Two composite foreign keys keep event, athlete and Games consistent.'
    },
    {
      name: 'event_referee', kind: 'association', pos: { x: 780, y: 470 },
      columns: [
        { name: 'event_id', type: 'INT', pk: true, fk: true, nullable: false },
        { name: 'referee_id', type: 'INT', pk: true, fk: true, nullable: false }
      ],
      uniques: [], checks: [], indexes: [],
      notes: 'Association table for the M:N relation event <-> referee.'
    },
    {
      name: 'sponsor', kind: 'table', pos: { x: 1140, y: 680 },
      columns: [
        { name: 'sponsor_id', type: 'INT', pk: true, identity: true, nullable: false },
        { name: 'company_name', type: 'VARCHAR(100)', unique: true, nullable: false },
        { name: 'home_country_id', type: 'INT', fk: true, nullable: true }
      ],
      uniques: [['company_name']], checks: [], indexes: [],
      notes: 'home_country_id is the only nullable foreign key in the schema: a sponsor has zero or one home country.'
    },
    {
      name: 'event_sponsor', kind: 'association', pos: { x: 1140, y: 470 },
      columns: [
        { name: 'event_id', type: 'INT', pk: true, fk: true, nullable: false },
        { name: 'sponsor_id', type: 'INT', pk: true, fk: true, nullable: false },
        { name: 'amount', type: 'DECIMAL(12,2)', nullable: true }
      ],
      uniques: [],
      checks: [{ name: 'amount non-negative', expr: 'amount IS NULL OR amount >= 0' }],
      indexes: [],
      notes: 'Association table event <-> sponsor with the sponsorship amount.'
    },
    {
      name: 'organizer', kind: 'table', pos: { x: 570, y: 690 },
      columns: [
        { name: 'organizer_id', type: 'INT', pk: true, identity: true, nullable: false },
        { name: 'organizer_name', type: 'VARCHAR(100)', nullable: false },
        { name: 'organizer_email', type: 'VARCHAR(150)', nullable: true, uniqueIndex: true }
      ],
      uniques: [], checks: [],
      indexes: [{ name: 'ux_organizer_email', unique: true, filter: 'organizer_email IS NOT NULL', cols: ['organizer_email'] }],
      notes: 'organizer_email is unique only when it is not NULL, using the filtered unique index ux_organizer_email.'
    },
    {
      name: 'event_organizer', kind: 'association', pos: { x: 570, y: 470 },
      columns: [
        { name: 'event_id', type: 'INT', pk: true, fk: true, nullable: false },
        { name: 'organizer_id', type: 'INT', pk: true, fk: true, nullable: false }
      ],
      uniques: [], checks: [], indexes: [],
      notes: 'Association table for the M:N relation event <-> organizer.'
    },
    {
      name: 'ticket', kind: 'table', pos: { x: 760, y: 30 },
      columns: [
        { name: 'ticket_id', type: 'INT', pk: true, identity: true, nullable: false },
        { name: 'event_id', type: 'INT', fk: true, nullable: false },
        { name: 'category', type: 'VARCHAR(50)', nullable: false },
        { name: 'price', type: 'DECIMAL(10,2)', nullable: false },
        { name: 'quantity', type: 'INT', nullable: false }
      ],
      uniques: [],
      checks: [
        { name: 'price non-negative', expr: 'price >= 0' },
        { name: 'quantity non-negative', expr: 'quantity >= 0' }
      ],
      indexes: [],
      notes: 'Ticket categories for an event. price and quantity are required and must be zero or more.'
    }
  ],

  /* Parent (referenced) -> child (referencing). fk columns live on the child. */
  relations: [
    { parent: 'country', child: 'games', fk: ['host_country_id'], parentCard: '1', childCard: '0..*', note: 'Host country of each Games edition.' },
    { parent: 'country', child: 'coach', fk: ['country_id'], parentCard: '1', childCard: '0..*', note: 'A coach belongs to one country.' },
    { parent: 'country', child: 'referee', fk: ['country_id'], parentCard: '1', childCard: '0..*', note: 'A referee belongs to one country.' },
    { parent: 'country', child: 'sponsor', fk: ['home_country_id'], parentCard: '0..1', childCard: '0..*', note: 'Optional: a sponsor has zero or one home country.' },
    { parent: 'country', child: 'athlete_games', fk: ['country_id'], parentCard: '1', childCard: '0..*', note: 'The country an athlete represents at those Games.' },
    { parent: 'sport', child: 'referee', fk: ['sport_id'], parentCard: '1', childCard: '0..*', note: 'Each referee is assigned to one sport.' },
    { parent: 'sport', child: 'event', fk: ['sport_id'], parentCard: '1', childCard: '0..*', note: 'Each event belongs to one sport.' },
    { parent: 'games', child: 'event', fk: ['games_id'], parentCard: '1', childCard: '0..*', note: 'Each event is held at one Games edition.' },
    { parent: 'games', child: 'athlete_games', fk: ['games_id'], parentCard: '1', childCard: '0..*', note: 'An athlete can enter a Games edition only once.' },
    { parent: 'athlete', child: 'athlete_games', fk: ['athlete_id'], parentCard: '1', childCard: '0..*', note: 'An athlete can take part in many Games editions.' },
    { parent: 'athlete', child: 'athlete_coach', fk: ['athlete_id'], parentCard: '1', childCard: '0..*', note: 'M:N athlete <-> coach.' },
    { parent: 'coach', child: 'athlete_coach', fk: ['coach_id'], parentCard: '1', childCard: '0..*', note: 'M:N athlete <-> coach.' },
    { parent: 'event', child: 'result', fk: ['event_id', 'games_id'], parentCard: '1', childCard: '0..*', note: 'Composite FK (event_id, games_id) references UNIQUE (event_id, games_id) on event.' },
    { parent: 'athlete_games', child: 'result', fk: ['athlete_id', 'games_id'], parentCard: '1', childCard: '0..*', note: 'A result needs an athlete_games row for the same athlete and Games.' },
    { parent: 'event', child: 'event_referee', fk: ['event_id'], parentCard: '1', childCard: '0..*', note: 'M:N event <-> referee.' },
    { parent: 'referee', child: 'event_referee', fk: ['referee_id'], parentCard: '1', childCard: '0..*', note: 'M:N event <-> referee.' },
    { parent: 'event', child: 'event_sponsor', fk: ['event_id'], parentCard: '1', childCard: '0..*', note: 'M:N event <-> sponsor.' },
    { parent: 'sponsor', child: 'event_sponsor', fk: ['sponsor_id'], parentCard: '1', childCard: '0..*', note: 'M:N event <-> sponsor.' },
    { parent: 'event', child: 'event_organizer', fk: ['event_id'], parentCard: '1', childCard: '0..*', note: 'M:N event <-> organizer.' },
    { parent: 'organizer', child: 'event_organizer', fk: ['organizer_id'], parentCard: '1', childCard: '0..*', note: 'M:N event <-> organizer.' },
    { parent: 'event', child: 'ticket', fk: ['event_id'], parentCard: '1', childCard: '0..*', note: 'Every ticket category belongs to one event.' }
  ],

  /* Rows inserted by sample_data.sql. Empty tables are structural only. */
  data: {
    country: [
      { country_id: 1, country_name: 'France' },
      { country_id: 2, country_name: 'United States' },
      { country_id: 3, country_name: 'Kenya' },
      { country_id: 4, country_name: 'Jamaica' },
      { country_id: 5, country_name: 'Japan' },
      { country_id: 6, country_name: 'China' }
    ],
    sport: [
      { sport_id: 1, sport_name: 'Athletics' },
      { sport_id: 2, sport_name: 'Swimming' },
      { sport_id: 3, sport_name: 'Basketball' }
    ],
    games: [
      { games_id: 1, game_year: 2024, season: 'summer', host_city: 'Paris', host_country_id: 1 },
      { games_id: 2, game_year: 2020, season: 'summer', host_city: 'Tokyo', host_country_id: 5 },
      { games_id: 3, game_year: 2022, season: 'winter', host_city: 'Beijing', host_country_id: 6 }
    ],
    athlete: [
      { athlete_id: 1, athlete_name: 'Noah Lyles', date_of_birth: '1997-07-18' },
      { athlete_id: 2, athlete_name: 'Faith Kipyegon', date_of_birth: '1994-01-10' },
      { athlete_id: 3, athlete_name: 'Leon Marchand', date_of_birth: '2002-05-17' },
      { athlete_id: 4, athlete_name: 'Shelly-Ann Fraser-Pryce', date_of_birth: '1986-12-27' },
      { athlete_id: 5, athlete_name: 'Yui Ohashi', date_of_birth: '1995-10-18' }
    ],
    athlete_games: [
      { athlete_id: 1, games_id: 1, country_id: 2 },
      { athlete_id: 2, games_id: 1, country_id: 3 },
      { athlete_id: 3, games_id: 1, country_id: 1 },
      { athlete_id: 4, games_id: 1, country_id: 4 },
      { athlete_id: 5, games_id: 2, country_id: 5 }
    ],
    event: [
      { event_id: 1, games_id: 1, sport_id: 1, event_name: '100 m', gender_category: 'men', event_date: '2024-08-04' },
      { event_id: 2, games_id: 1, sport_id: 1, event_name: '100 m', gender_category: 'women', event_date: '2024-08-03' },
      { event_id: 3, games_id: 1, sport_id: 1, event_name: '1500 m', gender_category: 'women', event_date: '2024-08-10' },
      { event_id: 4, games_id: 1, sport_id: 2, event_name: '200 m butterfly', gender_category: 'men', event_date: '2024-07-31' },
      { event_id: 5, games_id: 2, sport_id: 2, event_name: '400 m individual medley', gender_category: 'women', event_date: '2021-07-25' }
    ],
    result: [
      { event_id: 1, athlete_id: 1, games_id: 1, score: 9.79, rank_position: 1, medal: 'gold' },
      { event_id: 2, athlete_id: 4, games_id: 1, score: 10.84, rank_position: 3, medal: 'bronze' },
      { event_id: 3, athlete_id: 2, games_id: 1, score: 231.56, rank_position: 1, medal: 'gold' },
      { event_id: 4, athlete_id: 3, games_id: 1, score: 112.58, rank_position: 1, medal: 'gold' },
      { event_id: 5, athlete_id: 5, games_id: 2, score: 272.27, rank_position: 1, medal: 'gold' }
    ]
  }
};
