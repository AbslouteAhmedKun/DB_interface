-- Constraint tests for the olympics database.
-- Run this script after olympics.sql. It needs no sample data.
-- Each test tries one invalid INSERT and checks that SQL Server rejects it
-- with the expected error number and message.
-- All fixture rows are inserted inside one transaction and rolled back at the end,
-- so the database is left unchanged.

USE olympics;
GO

-- Required SET options for tables that have a filtered index (organizer.email)
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
GO

SET NOCOUNT ON;
SET XACT_ABORT OFF;

DECLARE @results TABLE (
    id INT IDENTITY(1,1) PRIMARY KEY,
    target NVARCHAR(200) NOT NULL,
    expected_error INT NOT NULL,
    actual_error INT NULL,
    status VARCHAR(30) NOT NULL,
    error_message NVARCHAR(400) NULL
);

CREATE TABLE #tests (
    id INT IDENTITY(1,1) PRIMARY KEY,
    target NVARCHAR(200) NOT NULL,
    test_sql NVARCHAR(MAX) NOT NULL,
    expected_error INT NOT NULL,
    expected_pattern NVARCHAR(200) NOT NULL,
    cleanup_sql NVARCHAR(MAX) NULL
);

BEGIN TRANSACTION;

-- ---------------------------------------------------------------
-- Fixture rows (all removed by ROLLBACK at the end of the script)
-- ---------------------------------------------------------------
DECLARE @c1 INT, @c2 INT, @s1 INT, @g1 INT, @g2 INT, @a1 INT, @a2 INT,
        @e1 INT, @e2 INT, @coach1 INT, @ref1 INT, @sp1 INT, @org1 INT, @t1 INT;

INSERT INTO country (country_name) VALUES (N'ZZ Testland');
SET @c1 = SCOPE_IDENTITY();
INSERT INTO country (country_name) VALUES (N'ZZ Otherland');
SET @c2 = SCOPE_IDENTITY();

INSERT INTO sport (sport_name) VALUES (N'ZZ Test Sport');
SET @s1 = SCOPE_IDENTITY();

INSERT INTO games (game_year, season, host_city, host_country_id) VALUES (2199, 'summer', N'ZZ City', @c1);
SET @g1 = SCOPE_IDENTITY();
INSERT INTO games (game_year, season, host_city, host_country_id) VALUES (2198, 'summer', N'ZZ City', @c2);
SET @g2 = SCOPE_IDENTITY();

INSERT INTO athlete (athlete_name) VALUES (N'ZZ Test Athlete One');
SET @a1 = SCOPE_IDENTITY();
INSERT INTO athlete (athlete_name) VALUES (N'ZZ Test Athlete Two');
SET @a2 = SCOPE_IDENTITY();

-- a1 is registered at g1 only; a2 is registered at g1 and g2
INSERT INTO athlete_games (athlete_id, games_id, country_id) VALUES (@a1, @g1, @c1);
INSERT INTO athlete_games (athlete_id, games_id, country_id) VALUES (@a2, @g1, @c2);
INSERT INTO athlete_games (athlete_id, games_id, country_id) VALUES (@a2, @g2, @c2);

INSERT INTO event (games_id, sport_id, event_name, gender_category, event_date)
VALUES (@g1, @s1, N'ZZ Test Event', 'men', '2199-07-01');
SET @e1 = SCOPE_IDENTITY();
INSERT INTO event (games_id, sport_id, event_name, gender_category, event_date)
VALUES (@g2, @s1, N'ZZ Test Event', 'men', '2198-07-01');
SET @e2 = SCOPE_IDENTITY();

INSERT INTO result (event_id, athlete_id, games_id, score, rank_position, medal)
VALUES (@e1, @a1, @g1, 9.9, 1, 'gold');

INSERT INTO coach (coach_name, country_id) VALUES (N'ZZ Test Coach', @c1);
SET @coach1 = SCOPE_IDENTITY();
INSERT INTO athlete_coach (athlete_id, coach_id) VALUES (@a1, @coach1);

INSERT INTO referee (referee_name, date_of_birth, sport_id, country_id)
VALUES (N'ZZ Test Referee', '1980-01-01', @s1, @c1);
SET @ref1 = SCOPE_IDENTITY();
INSERT INTO event_referee (event_id, referee_id) VALUES (@e1, @ref1);

INSERT INTO sponsor (company_name, home_country_id) VALUES (N'ZZ Test Sponsor', @c1);
SET @sp1 = SCOPE_IDENTITY();
INSERT INTO event_sponsor (event_id, sponsor_id, amount) VALUES (@e1, @sp1, 1000.00);

INSERT INTO organizer (organizer_name, organizer_email)
VALUES (N'ZZ Test Organizer', N'zz.test.organizer@example.test');
SET @org1 = SCOPE_IDENTITY();
INSERT INTO event_organizer (event_id, organizer_id) VALUES (@e1, @org1);

INSERT INTO ticket (event_id, category, price, quantity) VALUES (@e1, N'ZZ Standard', 50.00, 100);
SET @t1 = SCOPE_IDENTITY();

-- ---------------------------------------------------------------
-- Test cases
-- Tokens @c1, @g1, ... are replaced with the fixture ids before running.
-- UNIQUE (event_id, games_id) on event is a candidate key for the result FK;
-- it cannot be violated without also violating the primary key on event_id.
-- ---------------------------------------------------------------
INSERT INTO #tests (target, test_sql, expected_error, expected_pattern, cleanup_sql) VALUES

-- country
(N'country.country_name NOT NULL',
 N'INSERT INTO country (country_name) VALUES (NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'country.country_name UNIQUE',
 N'INSERT INTO country (country_name) VALUES (N''ZZ Testland'')',
 2627, N'%UNIQUE KEY constraint%', NULL),
(N'country PK country_id',
 N'SET IDENTITY_INSERT dbo.country ON; INSERT INTO country (country_id, country_name) VALUES (@c1, N''ZZ PK Dup Country'')',
 2627, N'%PRIMARY KEY constraint%', N'SET IDENTITY_INSERT dbo.country OFF'),

-- sport
(N'sport.sport_name NOT NULL',
 N'INSERT INTO sport (sport_name) VALUES (NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'sport.sport_name UNIQUE',
 N'INSERT INTO sport (sport_name) VALUES (N''ZZ Test Sport'')',
 2627, N'%UNIQUE KEY constraint%', NULL),
(N'sport PK sport_id',
 N'SET IDENTITY_INSERT dbo.sport ON; INSERT INTO sport (sport_id, sport_name) VALUES (@s1, N''ZZ PK Dup Sport'')',
 2627, N'%PRIMARY KEY constraint%', N'SET IDENTITY_INSERT dbo.sport OFF'),

-- games
(N'games.game_year NOT NULL',
 N'INSERT INTO games (game_year, season, host_city, host_country_id) VALUES (NULL, ''summer'', N''ZZ City'', @c1)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'games.season NOT NULL',
 N'INSERT INTO games (game_year, season, host_city, host_country_id) VALUES (2197, NULL, N''ZZ City'', @c1)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'games.host_city NOT NULL',
 N'INSERT INTO games (game_year, season, host_city, host_country_id) VALUES (2197, ''summer'', NULL, @c1)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'games.host_country_id NOT NULL',
 N'INSERT INTO games (game_year, season, host_city, host_country_id) VALUES (2197, ''summer'', N''ZZ City'', NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'games CHECK game_year BETWEEN 1896 AND 2200',
 N'INSERT INTO games (game_year, season, host_city, host_country_id) VALUES (1800, ''summer'', N''ZZ City'', @c1)',
 547, N'%CHECK constraint%', NULL),
(N'games CHECK season IN (summer, winter)',
 N'INSERT INTO games (game_year, season, host_city, host_country_id) VALUES (2197, ''autumn'', N''ZZ City'', @c1)',
 547, N'%CHECK constraint%', NULL),
(N'games UNIQUE (game_year, season)',
 N'INSERT INTO games (game_year, season, host_city, host_country_id) VALUES (2199, ''summer'', N''ZZ Dup City'', @c2)',
 2627, N'%UNIQUE KEY constraint%', NULL),
(N'games FK host_country_id -> country',
 N'INSERT INTO games (game_year, season, host_city, host_country_id) VALUES (2197, ''summer'', N''ZZ City'', 999999)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'games PK games_id',
 N'SET IDENTITY_INSERT dbo.games ON; INSERT INTO games (games_id, game_year, season, host_city, host_country_id) VALUES (@g1, 2197, ''summer'', N''ZZ PK Dup Games'', @c1)',
 2627, N'%PRIMARY KEY constraint%', N'SET IDENTITY_INSERT dbo.games OFF'),

-- athlete
(N'athlete.athlete_name NOT NULL',
 N'INSERT INTO athlete (athlete_name) VALUES (NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'athlete PK athlete_id',
 N'SET IDENTITY_INSERT dbo.athlete ON; INSERT INTO athlete (athlete_id, athlete_name) VALUES (@a1, N''ZZ PK Dup Athlete'')',
 2627, N'%PRIMARY KEY constraint%', N'SET IDENTITY_INSERT dbo.athlete OFF'),

-- athlete_games
(N'athlete_games.athlete_id NOT NULL',
 N'INSERT INTO athlete_games (athlete_id, games_id, country_id) VALUES (NULL, @g1, @c1)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'athlete_games.games_id NOT NULL',
 N'INSERT INTO athlete_games (athlete_id, games_id, country_id) VALUES (@a1, NULL, @c1)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'athlete_games.country_id NOT NULL',
 N'INSERT INTO athlete_games (athlete_id, games_id, country_id) VALUES (@a1, @g1, NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'athlete_games PK (athlete_id, games_id)',
 N'INSERT INTO athlete_games (athlete_id, games_id, country_id) VALUES (@a1, @g1, @c1)',
 2627, N'%PRIMARY KEY constraint%', NULL),
(N'athlete_games FK athlete_id -> athlete',
 N'INSERT INTO athlete_games (athlete_id, games_id, country_id) VALUES (999999, @g1, @c1)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'athlete_games FK games_id -> games',
 N'INSERT INTO athlete_games (athlete_id, games_id, country_id) VALUES (@a1, 999999, @c1)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'athlete_games FK country_id -> country',
 N'INSERT INTO athlete_games (athlete_id, games_id, country_id) VALUES (@a1, @g2, 999999)',
 547, N'%FOREIGN KEY constraint%', NULL),

-- coach
(N'coach.coach_name NOT NULL',
 N'INSERT INTO coach (coach_name, country_id) VALUES (NULL, @c1)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'coach.country_id NOT NULL',
 N'INSERT INTO coach (coach_name, country_id) VALUES (N''ZZ Coach Null'', NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'coach FK country_id -> country',
 N'INSERT INTO coach (coach_name, country_id) VALUES (N''ZZ Coach FK'', 999999)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'coach PK coach_id',
 N'SET IDENTITY_INSERT dbo.coach ON; INSERT INTO coach (coach_id, coach_name, country_id) VALUES (@coach1, N''ZZ PK Dup Coach'', @c1)',
 2627, N'%PRIMARY KEY constraint%', N'SET IDENTITY_INSERT dbo.coach OFF'),

-- athlete_coach
(N'athlete_coach.athlete_id NOT NULL',
 N'INSERT INTO athlete_coach (athlete_id, coach_id) VALUES (NULL, @coach1)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'athlete_coach.coach_id NOT NULL',
 N'INSERT INTO athlete_coach (athlete_id, coach_id) VALUES (@a1, NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'athlete_coach PK (athlete_id, coach_id)',
 N'INSERT INTO athlete_coach (athlete_id, coach_id) VALUES (@a1, @coach1)',
 2627, N'%PRIMARY KEY constraint%', NULL),
(N'athlete_coach FK athlete_id -> athlete',
 N'INSERT INTO athlete_coach (athlete_id, coach_id) VALUES (999999, @coach1)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'athlete_coach FK coach_id -> coach',
 N'INSERT INTO athlete_coach (athlete_id, coach_id) VALUES (@a1, 999999)',
 547, N'%FOREIGN KEY constraint%', NULL),

-- referee
(N'referee.referee_name NOT NULL',
 N'INSERT INTO referee (referee_name, sport_id, country_id) VALUES (NULL, @s1, @c1)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'referee.sport_id NOT NULL',
 N'INSERT INTO referee (referee_name, sport_id, country_id) VALUES (N''ZZ Ref Null 1'', NULL, @c1)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'referee.country_id NOT NULL',
 N'INSERT INTO referee (referee_name, sport_id, country_id) VALUES (N''ZZ Ref Null 2'', @s1, NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'referee FK sport_id -> sport',
 N'INSERT INTO referee (referee_name, sport_id, country_id) VALUES (N''ZZ Ref FK 1'', 999999, @c1)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'referee FK country_id -> country',
 N'INSERT INTO referee (referee_name, sport_id, country_id) VALUES (N''ZZ Ref FK 2'', @s1, 999999)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'referee PK referee_id',
 N'SET IDENTITY_INSERT dbo.referee ON; INSERT INTO referee (referee_id, referee_name, sport_id, country_id) VALUES (@ref1, N''ZZ PK Dup Referee'', @s1, @c1)',
 2627, N'%PRIMARY KEY constraint%', N'SET IDENTITY_INSERT dbo.referee OFF'),

-- event
(N'event.games_id NOT NULL',
 N'INSERT INTO event (games_id, sport_id, event_name, gender_category, event_date) VALUES (NULL, @s1, N''ZZ Event X'', ''men'', ''2199-07-10'')',
 515, N'%Cannot insert the value NULL%', NULL),
(N'event.sport_id NOT NULL',
 N'INSERT INTO event (games_id, sport_id, event_name, gender_category, event_date) VALUES (@g1, NULL, N''ZZ Event X'', ''men'', ''2199-07-10'')',
 515, N'%Cannot insert the value NULL%', NULL),
(N'event.event_name NOT NULL',
 N'INSERT INTO event (games_id, sport_id, event_name, gender_category, event_date) VALUES (@g1, @s1, NULL, ''men'', ''2199-07-10'')',
 515, N'%Cannot insert the value NULL%', NULL),
(N'event.gender_category NOT NULL',
 N'INSERT INTO event (games_id, sport_id, event_name, gender_category, event_date) VALUES (@g1, @s1, N''ZZ Event X'', NULL, ''2199-07-10'')',
 515, N'%Cannot insert the value NULL%', NULL),
(N'event.event_date NOT NULL',
 N'INSERT INTO event (games_id, sport_id, event_name, gender_category, event_date) VALUES (@g1, @s1, N''ZZ Event X'', ''men'', NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'event FK games_id -> games',
 N'INSERT INTO event (games_id, sport_id, event_name, gender_category, event_date) VALUES (999999, @s1, N''ZZ Event FK 1'', ''men'', ''2199-07-10'')',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'event FK sport_id -> sport',
 N'INSERT INTO event (games_id, sport_id, event_name, gender_category, event_date) VALUES (@g1, 999999, N''ZZ Event FK 2'', ''men'', ''2199-07-10'')',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'event UNIQUE (games_id, sport_id, event_name, gender_category)',
 N'INSERT INTO event (games_id, sport_id, event_name, gender_category, event_date) VALUES (@g1, @s1, N''ZZ Test Event'', ''men'', ''2199-07-10'')',
 2627, N'%UNIQUE KEY constraint%', NULL),
(N'event PK event_id',
 N'SET IDENTITY_INSERT dbo.event ON; INSERT INTO event (event_id, games_id, sport_id, event_name, gender_category, event_date) VALUES (@e1, @g1, @s1, N''ZZ Event PK Dup'', ''men'', ''2199-07-10'')',
 2627, N'%PRIMARY KEY constraint%', N'SET IDENTITY_INSERT dbo.event OFF'),

-- result
(N'result.event_id NOT NULL',
 N'INSERT INTO result (event_id, athlete_id, games_id, score, rank_position, medal) VALUES (NULL, @a2, @g1, 10, 1, NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'result.athlete_id NOT NULL',
 N'INSERT INTO result (event_id, athlete_id, games_id, score, rank_position, medal) VALUES (@e2, NULL, @g2, 10, 1, NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'result.games_id NOT NULL',
 N'INSERT INTO result (event_id, athlete_id, games_id, score, rank_position, medal) VALUES (@e1, @a2, NULL, 10, 1, NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'result PK (event_id, athlete_id)',
 N'INSERT INTO result (event_id, athlete_id, games_id, score, rank_position, medal) VALUES (@e1, @a1, @g1, 9.9, 2, NULL)',
 2627, N'%PRIMARY KEY constraint%', NULL),
(N'result FK (event_id, games_id) -> event',
 N'INSERT INTO result (event_id, athlete_id, games_id, score, rank_position, medal) VALUES (@e1, @a2, @g2, 10, 1, NULL)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'result FK (athlete_id, games_id) -> athlete_games',
 N'INSERT INTO result (event_id, athlete_id, games_id, score, rank_position, medal) VALUES (@e2, @a1, @g2, 10, 1, NULL)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'result CHECK rank_position > 0',
 N'INSERT INTO result (event_id, athlete_id, games_id, score, rank_position, medal) VALUES (@e1, @a2, @g1, 10, 0, NULL)',
 547, N'%CHECK constraint%', NULL),
(N'result CHECK medal IN (gold, silver, bronze)',
 N'INSERT INTO result (event_id, athlete_id, games_id, score, rank_position, medal) VALUES (@e1, @a2, @g1, 10, 1, ''platinum'')',
 547, N'%CHECK constraint%', NULL),

-- event_referee
(N'event_referee.event_id NOT NULL',
 N'INSERT INTO event_referee (event_id, referee_id) VALUES (NULL, @ref1)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'event_referee.referee_id NOT NULL',
 N'INSERT INTO event_referee (event_id, referee_id) VALUES (@e1, NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'event_referee PK (event_id, referee_id)',
 N'INSERT INTO event_referee (event_id, referee_id) VALUES (@e1, @ref1)',
 2627, N'%PRIMARY KEY constraint%', NULL),
(N'event_referee FK event_id -> event',
 N'INSERT INTO event_referee (event_id, referee_id) VALUES (999999, @ref1)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'event_referee FK referee_id -> referee',
 N'INSERT INTO event_referee (event_id, referee_id) VALUES (@e2, 999999)',
 547, N'%FOREIGN KEY constraint%', NULL),

-- sponsor
(N'sponsor.company_name NOT NULL',
 N'INSERT INTO sponsor (company_name, home_country_id) VALUES (NULL, @c1)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'sponsor.company_name UNIQUE',
 N'INSERT INTO sponsor (company_name, home_country_id) VALUES (N''ZZ Test Sponsor'', @c1)',
 2627, N'%UNIQUE KEY constraint%', NULL),
(N'sponsor FK home_country_id -> country',
 N'INSERT INTO sponsor (company_name, home_country_id) VALUES (N''ZZ Sponsor FK'', 999999)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'sponsor PK sponsor_id',
 N'SET IDENTITY_INSERT dbo.sponsor ON; INSERT INTO sponsor (sponsor_id, company_name, home_country_id) VALUES (@sp1, N''ZZ PK Dup Sponsor'', @c1)',
 2627, N'%PRIMARY KEY constraint%', N'SET IDENTITY_INSERT dbo.sponsor OFF'),

-- event_sponsor
(N'event_sponsor.event_id NOT NULL',
 N'INSERT INTO event_sponsor (event_id, sponsor_id, amount) VALUES (NULL, @sp1, 10)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'event_sponsor.sponsor_id NOT NULL',
 N'INSERT INTO event_sponsor (event_id, sponsor_id, amount) VALUES (@e1, NULL, 10)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'event_sponsor PK (event_id, sponsor_id)',
 N'INSERT INTO event_sponsor (event_id, sponsor_id, amount) VALUES (@e1, @sp1, 50)',
 2627, N'%PRIMARY KEY constraint%', NULL),
(N'event_sponsor FK event_id -> event',
 N'INSERT INTO event_sponsor (event_id, sponsor_id, amount) VALUES (999999, @sp1, 10)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'event_sponsor FK sponsor_id -> sponsor',
 N'INSERT INTO event_sponsor (event_id, sponsor_id, amount) VALUES (@e2, 999999, 10)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'event_sponsor CHECK amount >= 0',
 N'INSERT INTO event_sponsor (event_id, sponsor_id, amount) VALUES (@e2, @sp1, -1)',
 547, N'%CHECK constraint%', NULL),

-- organizer
(N'organizer.organizer_name NOT NULL',
 N'INSERT INTO organizer (organizer_name, organizer_email) VALUES (NULL, NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'organizer filtered unique index ux_organizer_email',
 N'INSERT INTO organizer (organizer_name, organizer_email) VALUES (N''ZZ Dup Organizer'', N''zz.test.organizer@example.test'')',
 2601, N'%unique index%ux_organizer_email%', NULL),
(N'organizer PK organizer_id',
 N'SET IDENTITY_INSERT dbo.organizer ON; INSERT INTO organizer (organizer_id, organizer_name, organizer_email) VALUES (@org1, N''ZZ PK Dup Organizer'', NULL)',
 2627, N'%PRIMARY KEY constraint%', N'SET IDENTITY_INSERT dbo.organizer OFF'),

-- event_organizer
(N'event_organizer.event_id NOT NULL',
 N'INSERT INTO event_organizer (event_id, organizer_id) VALUES (NULL, @org1)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'event_organizer.organizer_id NOT NULL',
 N'INSERT INTO event_organizer (event_id, organizer_id) VALUES (@e1, NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'event_organizer PK (event_id, organizer_id)',
 N'INSERT INTO event_organizer (event_id, organizer_id) VALUES (@e1, @org1)',
 2627, N'%PRIMARY KEY constraint%', NULL),
(N'event_organizer FK event_id -> event',
 N'INSERT INTO event_organizer (event_id, organizer_id) VALUES (999999, @org1)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'event_organizer FK organizer_id -> organizer',
 N'INSERT INTO event_organizer (event_id, organizer_id) VALUES (@e2, 999999)',
 547, N'%FOREIGN KEY constraint%', NULL),

-- ticket
(N'ticket.event_id NOT NULL',
 N'INSERT INTO ticket (event_id, category, price, quantity) VALUES (NULL, N''ZZ Cat'', 10, 10)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'ticket.category NOT NULL',
 N'INSERT INTO ticket (event_id, category, price, quantity) VALUES (@e1, NULL, 10, 10)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'ticket.price NOT NULL',
 N'INSERT INTO ticket (event_id, category, price, quantity) VALUES (@e1, N''ZZ Cat'', NULL, 10)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'ticket.quantity NOT NULL',
 N'INSERT INTO ticket (event_id, category, price, quantity) VALUES (@e1, N''ZZ Cat'', 10, NULL)',
 515, N'%Cannot insert the value NULL%', NULL),
(N'ticket FK event_id -> event',
 N'INSERT INTO ticket (event_id, category, price, quantity) VALUES (999999, N''ZZ Cat'', 10, 10)',
 547, N'%FOREIGN KEY constraint%', NULL),
(N'ticket CHECK price >= 0',
 N'INSERT INTO ticket (event_id, category, price, quantity) VALUES (@e1, N''ZZ Cat'', -0.01, 10)',
 547, N'%CHECK constraint%', NULL),
(N'ticket CHECK quantity >= 0',
 N'INSERT INTO ticket (event_id, category, price, quantity) VALUES (@e1, N''ZZ Cat'', 10, -1)',
 547, N'%CHECK constraint%', NULL),
(N'ticket PK ticket_id',
 N'SET IDENTITY_INSERT dbo.ticket ON; INSERT INTO ticket (ticket_id, event_id, category, price, quantity) VALUES (@t1, @e1, N''ZZ PK Dup Ticket'', 10, 10)',
 2627, N'%PRIMARY KEY constraint%', N'SET IDENTITY_INSERT dbo.ticket OFF');

-- ---------------------------------------------------------------
-- Run each test case
-- ---------------------------------------------------------------
DECLARE @id INT = 0, @next_id INT, @target NVARCHAR(200), @sql NVARCHAR(MAX),
        @expected INT, @pattern NVARCHAR(200), @cleanup NVARCHAR(MAX),
        @actual INT, @msg NVARCHAR(400), @status VARCHAR(30);

WHILE 1 = 1
BEGIN
    SELECT TOP (1) @next_id = id, @target = target, @sql = test_sql,
                   @expected = expected_error, @pattern = expected_pattern,
                   @cleanup = cleanup_sql
    FROM #tests
    WHERE id > @id
    ORDER BY id;

    IF @@ROWCOUNT = 0 BREAK;
    SET @id = @next_id;

    -- Put fixture ids into the test statement
    SET @sql = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(@sql,
        '@c1', CAST(@c1 AS NVARCHAR(20))),
        '@c2', CAST(@c2 AS NVARCHAR(20))),
        '@s1', CAST(@s1 AS NVARCHAR(20))),
        '@g1', CAST(@g1 AS NVARCHAR(20))),
        '@g2', CAST(@g2 AS NVARCHAR(20))),
        '@a1', CAST(@a1 AS NVARCHAR(20))),
        '@a2', CAST(@a2 AS NVARCHAR(20))),
        '@e1', CAST(@e1 AS NVARCHAR(20))),
        '@e2', CAST(@e2 AS NVARCHAR(20))),
        '@coach1', CAST(@coach1 AS NVARCHAR(20))),
        '@ref1', CAST(@ref1 AS NVARCHAR(20))),
        '@sp1', CAST(@sp1 AS NVARCHAR(20))),
        '@org1', CAST(@org1 AS NVARCHAR(20))),
        '@t1', CAST(@t1 AS NVARCHAR(20)));

    SAVE TRANSACTION test_point;

    BEGIN TRY
        EXEC sp_executesql @sql;
        -- No error means the invalid row was accepted: test fails
        ROLLBACK TRANSACTION test_point;
        INSERT INTO @results (target, expected_error, actual_error, status)
        VALUES (@target, @expected, NULL, 'FAIL - row was accepted');
    END TRY
    BEGIN CATCH
        SET @actual = ERROR_NUMBER();
        SET @msg = LEFT(ERROR_MESSAGE(), 400);
        IF XACT_STATE() = 1
            ROLLBACK TRANSACTION test_point;

        SET @status = CASE
            WHEN @actual = @expected AND @msg LIKE @pattern THEN 'PASS'
            ELSE 'FAIL - wrong error'
        END;
        INSERT INTO @results (target, expected_error, actual_error, status, error_message)
        VALUES (@target, @expected, @actual, @status, @msg);
    END CATCH;

    IF @cleanup IS NOT NULL
    BEGIN
        BEGIN TRY
            EXEC sp_executesql @cleanup;
        END TRY
        BEGIN CATCH
            -- ignore cleanup errors
        END CATCH;
    END
END

-- Remove all fixture rows and leave the database unchanged
ROLLBACK TRANSACTION;

-- ---------------------------------------------------------------
-- Report
-- ---------------------------------------------------------------
SELECT target, expected_error, actual_error, status,
       CASE WHEN status <> 'PASS' THEN error_message END AS error_message
FROM @results
ORDER BY id;

SELECT COUNT(*) AS tests_run,
       SUM(CASE WHEN status = 'PASS' THEN 1 ELSE 0 END) AS passed,
       SUM(CASE WHEN status <> 'PASS' THEN 1 ELSE 0 END) AS failed
FROM @results;

IF EXISTS (SELECT 1 FROM @results WHERE status <> 'PASS')
    RAISERROR(N'One or more constraint tests failed.', 16, 1);
GO
