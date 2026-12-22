-- Sample data for the olympics database.
-- Run this script after olympics.sql, on a fresh olympics database.
-- Rows are linked by unique natural keys (name, year + season), not by hard-coded ids.

USE olympics;
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRANSACTION;

-- COUNTRIES
INSERT INTO country (country_name) VALUES
    (N'France'),
    (N'United States'),
    (N'Kenya'),
    (N'Jamaica'),
    (N'Japan'),
    (N'China');

-- SPORTS
INSERT INTO sport (sport_name) VALUES
    (N'Athletics'),
    (N'Swimming'),
    (N'Basketball');

-- OLYMPIC GAMES
INSERT INTO games (game_year, season, host_city, host_country_id)
SELECT 2024, 'summer', N'Paris', country_id FROM country WHERE country_name = N'France'
UNION ALL
SELECT 2020, 'summer', N'Tokyo', country_id FROM country WHERE country_name = N'Japan'
UNION ALL
SELECT 2022, 'winter', N'Beijing', country_id FROM country WHERE country_name = N'China';

-- ATHLETES
INSERT INTO athlete (athlete_name, date_of_birth) VALUES
    (N'Noah Lyles', '1997-07-18'),
    (N'Faith Kipyegon', '1994-01-10'),
    (N'Leon Marchand', '2002-05-17'),
    (N'Shelly-Ann Fraser-Pryce', '1986-12-27'),
    (N'Yui Ohashi', '1995-10-18');

-- ATHLETE PARTICIPATION (country represented at each Games)
INSERT INTO athlete_games (athlete_id, games_id, country_id)
SELECT a.athlete_id, g.games_id, c.country_id
FROM (VALUES
    (N'Noah Lyles', N'United States'),
    (N'Faith Kipyegon', N'Kenya'),
    (N'Leon Marchand', N'France'),
    (N'Shelly-Ann Fraser-Pryce', N'Jamaica')
) AS v (athlete_name, country_name)
JOIN athlete AS a ON a.athlete_name = v.athlete_name
JOIN country AS c ON c.country_name = v.country_name
CROSS JOIN games AS g
WHERE g.game_year = 2024 AND g.season = 'summer'
UNION ALL
SELECT a.athlete_id, g.games_id, c.country_id
FROM athlete AS a
CROSS JOIN games AS g
CROSS JOIN country AS c
WHERE a.athlete_name = N'Yui Ohashi'
  AND g.game_year = 2020 AND g.season = 'summer'
  AND c.country_name = N'Japan';

-- EVENTS
INSERT INTO event (games_id, sport_id, event_name, gender_category, event_date)
SELECT g.games_id, s.sport_id, v.event_name, v.gender_category, v.event_date
FROM (VALUES
    (2024, 'summer', N'Athletics', N'100 m', 'men', '2024-08-04'),
    (2024, 'summer', N'Athletics', N'100 m', 'women', '2024-08-03'),
    (2024, 'summer', N'Athletics', N'1500 m', 'women', '2024-08-10'),
    (2024, 'summer', N'Swimming', N'200 m butterfly', 'men', '2024-07-31'),
    (2020, 'summer', N'Swimming', N'400 m individual medley', 'women', '2021-07-25')
) AS v (game_year, season, sport_name, event_name, gender_category, event_date)
JOIN games AS g ON g.game_year = v.game_year AND g.season = v.season
JOIN sport AS s ON s.sport_name = v.sport_name;

-- RESULTS (event result for an athlete registered at the same Games)
INSERT INTO result (event_id, athlete_id, games_id, score, rank_position, medal)
SELECT e.event_id, a.athlete_id, e.games_id, v.score, v.rank_position, v.medal
FROM (VALUES
    (2024, 'summer', N'100 m', 'men', N'Noah Lyles', 9.790, 1, 'gold'),
    (2024, 'summer', N'100 m', 'women', N'Shelly-Ann Fraser-Pryce', 10.840, 3, 'bronze'),
    (2024, 'summer', N'1500 m', 'women', N'Faith Kipyegon', 231.560, 1, 'gold'),
    (2024, 'summer', N'200 m butterfly', 'men', N'Leon Marchand', 112.580, 1, 'gold'),
    (2020, 'summer', N'400 m individual medley', 'women', N'Yui Ohashi', 272.270, 1, 'gold')
) AS v (game_year, season, event_name, gender_category, athlete_name, score, rank_position, medal)
JOIN games AS g ON g.game_year = v.game_year AND g.season = v.season
JOIN event AS e ON e.games_id = g.games_id
                AND e.event_name = v.event_name
                AND e.gender_category = v.gender_category
JOIN athlete AS a ON a.athlete_name = v.athlete_name;

COMMIT TRANSACTION;
GO

-- Summary of inserted rows
SELECT 'country' AS table_name, COUNT(*) AS row_count FROM country
UNION ALL SELECT 'sport', COUNT(*) FROM sport
UNION ALL SELECT 'games', COUNT(*) FROM games
UNION ALL SELECT 'athlete', COUNT(*) FROM athlete
UNION ALL SELECT 'athlete_games', COUNT(*) FROM athlete_games
UNION ALL SELECT 'event', COUNT(*) FROM event
UNION ALL SELECT 'result', COUNT(*) FROM result;
GO

-- Medal table
SELECT g.game_year, g.season, c.country_name AS athlete_country,
       a.athlete_name, e.event_name, e.gender_category, r.medal
FROM result AS r
JOIN event AS e ON e.event_id = r.event_id
JOIN games AS g ON g.games_id = e.games_id
JOIN athlete AS a ON a.athlete_id = r.athlete_id
JOIN athlete_games AS ag ON ag.athlete_id = r.athlete_id AND ag.games_id = r.games_id
JOIN country AS c ON c.country_id = ag.country_id
ORDER BY g.game_year DESC, e.event_name, e.gender_category;
GO
