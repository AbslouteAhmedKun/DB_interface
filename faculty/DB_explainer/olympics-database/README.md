# olympics-database
simple 3rd normalized database about olympic games

## Tables at a glance

| Table | Kind | Columns | Primary key | Foreign keys (→ referenced table) | Unique keys |
|---|---|---|---|---|---|
| `country` | table | `country_id`, `country_name` | `country_id` | — | `country_name` |
| `sport` | table | `sport_id`, `sport_name` | `sport_id` | — | `sport_name` |
| `games` | table | `games_id`, `game_year`, `season`, `host_city`, `host_country_id` | `games_id` | `host_country_id` → country | `(game_year, season)` |
| `athlete` | table | `athlete_id`, `athlete_name`, `date_of_birth` | `athlete_id` | — | — |
| `athlete_games` | association table | `athlete_id`, `games_id`, `country_id` | `athlete_id`, `games_id` | `country_id` → country<br>`games_id` → games<br>`athlete_id` → athlete | — |
| `coach` | table | `coach_id`, `coach_name`, `country_id` | `coach_id` | `country_id` → country | — |
| `athlete_coach` | association table | `athlete_id`, `coach_id` | `athlete_id`, `coach_id` | `athlete_id` → athlete<br>`coach_id` → coach | — |
| `referee` | table | `referee_id`, `referee_name`, `date_of_birth`, `sport_id`, `country_id` | `referee_id` | `country_id` → country<br>`sport_id` → sport | — |
| `event` | table | `event_id`, `games_id`, `sport_id`, `event_name`, `gender_category`, `event_date` | `event_id` | `sport_id` → sport<br>`games_id` → games | `(event_id, games_id)`<br>`(games_id, sport_id, event_name, gender_category)` |
| `result` | table | `event_id`, `athlete_id`, `games_id`, `score`, `rank_position`, `medal` | `event_id`, `athlete_id` | `(event_id, games_id)` → event<br>`(athlete_id, games_id)` → athlete_games | — |
| `event_referee` | association table | `event_id`, `referee_id` | `event_id`, `referee_id` | `event_id` → event<br>`referee_id` → referee | — |
| `sponsor` | table | `sponsor_id`, `company_name`, `home_country_id` | `sponsor_id` | `home_country_id` → country | `company_name` |
| `event_sponsor` | association table | `event_id`, `sponsor_id`, `amount` | `event_id`, `sponsor_id` | `event_id` → event<br>`sponsor_id` → sponsor | — |
| `organizer` | table | `organizer_id`, `organizer_name`, `organizer_email` | `organizer_id` | — | `organizer_email` (only when not `NULL`) |
| `event_organizer` | association table | `event_id`, `organizer_id` | `event_id`, `organizer_id` | `event_id` → event<br>`organizer_id` → organizer | — |
| `ticket` | table | `ticket_id`, `event_id`, `category`, `price`, `quantity` | `ticket_id` | `event_id` → event | — |

The `event` unique key `(event_id, games_id)` lets `result` reference the event together with its Games. The unique key on `organizer_email` is a filtered unique index, so many organizers can have no email.

## All 21 relations

| # | Parent table | Child table | Foreign key | Cardinality (parent : child) | Picture |
|---|---|---|---|---|---|
| 1 | `country` | `games` | `host_country_id` | 1 : 0..* | [picture](readme/images/relation-01-country-games.png) |
| 2 | `country` | `coach` | `country_id` | 1 : 0..* | [picture](readme/images/relation-02-country-coach.png) |
| 3 | `country` | `referee` | `country_id` | 1 : 0..* | [picture](readme/images/relation-03-country-referee.png) |
| 4 | `country` | `sponsor` | `home_country_id` | 0..1 : 0..* | [picture](readme/images/relation-04-country-sponsor.png) |
| 5 | `country` | `athlete_games` | `country_id` | 1 : 0..* | [picture](readme/images/relation-05-country-athlete_games.png) |
| 6 | `sport` | `referee` | `sport_id` | 1 : 0..* | [picture](readme/images/relation-06-sport-referee.png) |
| 7 | `sport` | `event` | `sport_id` | 1 : 0..* | [picture](readme/images/relation-07-sport-event.png) |
| 8 | `games` | `event` | `games_id` | 1 : 0..* | [picture](readme/images/relation-08-games-event.png) |
| 9 | `games` | `athlete_games` | `games_id` | 1 : 0..* | [picture](readme/images/relation-09-athlete-games.png) |
| 10 | `athlete` | `athlete_games` | `athlete_id` | 1 : 0..* | [picture](readme/images/relation-09-athlete-games.png) |
| 11 | `athlete` | `athlete_coach` | `athlete_id` | 1 : 0..* | [picture](readme/images/relation-10-athlete-coach.png) |
| 12 | `coach` | `athlete_coach` | `coach_id` | 1 : 0..* | [picture](readme/images/relation-10-athlete-coach.png) |
| 13 | `event` | `result` | `(event_id, games_id)` | 1 : 0..* | [picture](readme/images/relation-11-event-result.png) |
| 14 | `athlete_games` | `result` | `(athlete_id, games_id)` | 1 : 0..* | [picture](readme/images/relation-12-athlete_games-result.png) |
| 15 | `event` | `event_referee` | `event_id` | 1 : 0..* | [picture](readme/images/relation-13-event-referee.png) |
| 16 | `referee` | `event_referee` | `referee_id` | 1 : 0..* | [picture](readme/images/relation-13-event-referee.png) |
| 17 | `event` | `event_sponsor` | `event_id` | 1 : 0..* | [picture](readme/images/relation-14-event-sponsor.png) |
| 18 | `sponsor` | `event_sponsor` | `sponsor_id` | 1 : 0..* | [picture](readme/images/relation-14-event-sponsor.png) |
| 19 | `event` | `event_organizer` | `event_id` | 1 : 0..* | [picture](readme/images/relation-15-event-organizer.png) |
| 20 | `organizer` | `event_organizer` | `organizer_id` | 1 : 0..* | [picture](readme/images/relation-15-event-organizer.png) |
| 21 | `event` | `ticket` | `event_id` | 1 : 0..* | [picture](readme/images/relation-16-event-ticket.png) |

## Diagrams

- [`uml/README.md`](uml/README.md) — UML diagram set: 11 editable `.drawio` files (use case, class, object, package, component, deployment, sequence, communication, activity, state machine, interaction overview).
- [`ER diagram/database-ER-diagram.drawio`](<ER diagram/database-ER-diagram.drawio>) — conceptual ER view.
- [`readme/database-Mapping.drawio`](readme/database-Mapping.drawio) — UML-to-table mapping with all 21 relations.

