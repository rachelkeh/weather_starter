---
title: Backend and database
description: Express request handling, SQLite snapshots, migrations and application logging.
---

## Express application

`backend/src/server.ts` exports the asynchronous `createApp()` factory. It optionally enables Pino request logging, parses JSON requests (except paths beginning with `/frontman`), exposes `/health` and `/api/logs`, mounts the locations router at `/api`, and optionally serves the frontend.

Unhandled request errors are logged and mapped to HTTP 500 with a generic `detail` message. Expected application errors are translated by route handlers. The application factory accepts `serveFrontend`, `enableRequestLogging` and a replaceable `weatherClient` for tests. Frontend serving and request logging default to off in the test environment.

| Module                | Responsibility                                                           |
| --------------------- | ------------------------------------------------------------------------ |
| `server.ts`           | Application middleware, health, logs, frontend serving and listening.    |
| `routes/locations.ts` | Location validation, create/detect/read/refresh/delete and status codes. |
| `weather.ts`          | Fetch, parse and normalize external weather data.                        |
| `schema.ts`           | Persisted snapshot type and Drizzle schema.                              |
| `db.ts`               | Database initialization, migration execution and queries.                |
| `logger.ts`           | Central structured logger configuration.                                 |

## Persistence

SQLite is opened through Node's synchronous `DatabaseSync` API. A Drizzle SQLite proxy maps prepared queries and their bindings to the native database. The database directory is created if needed, write-ahead logging (`PRAGMA journal_mode = WAL`) is enabled, and migrations in `backend/drizzle/` run when the database module initializes.

The `locations` table contains the coordinates and latest weather snapshot in the same row. There is no separate weather-history table. A unique index on `(latitude, longitude)` prevents duplicate coordinate pairs.

```mermaid
erDiagram
    LOCATIONS {
        integer id PK
        real latitude
        real longitude
        text created_at
        text condition
        text observed_at
        text source
        text area
        text valid_period_text
        real temperature_c
        real humidity_percent
        real rainfall_mm
        real wind_speed_knots
        real wind_direction_degrees
        real forecast_low_c
        real forecast_high_c
        real uv_index
        real psi_twenty_four_hourly
        real pm25_one_hourly
        text air_quality_region
        text forecast_periods
        text daily_forecast
    }
```

Coordinates and creation time are required. Scalar weather values are nullable; forecast collections are non-null JSON arrays stored as text. `weatherToColumns()` maps a normalized snapshot into database columns. `rowToRecord()` converts rows back into the nested `weather` object exposed by the API.

New rows initially have `condition: 'Not refreshed'`, `source: 'not-refreshed'`, null scalar readings and empty forecast arrays. A successful initial fetch or refresh replaces the snapshot fields rather than appending a record.

`created_at` is produced from the current UTC ISO timestamp with seconds precision and without the trailing timezone suffix. `weather.observed_at` comes from provider timestamps, not from creation time.

## Location lookup and deduplication

Ordinary creation rejects an exact duplicate coordinate pair. Detection is more tolerant: `findNearbyLocation()` computes Haversine distances to saved coordinates, filters to a default radius of 250 metres, sorts by distance, and returns the closest record. If an exact duplicate error occurs during detection, the route performs another lookup with a one-metre radius before responding with a conflict.

The list query orders by descending `created_at`, then descending `id`. Refresh finds the location by its ID and fetches weather for that saved coordinate; delete removes the row by ID.

## Logging

Pino emits structured logs to stdout and, outside tests, to `backend/logs/app.log` by default. `LOG_LEVEL` and `LOG_FILE_PATH` override these defaults. Request logging is handled by pino-http when enabled.

`POST /api/logs` accepts explicitly named frontend interaction events. The server adds `source: 'frontend'`, and logs the supplied event, optional metadata and page. In the store, events include submission, success and failure for creation, detection, refresh and deletion. Coordinate and location-ID metadata may appear in logs; treat log files as potentially sensitive local data rather than publishing them.

Expected failures such as duplicate coordinates and an initial weather fetch failure are explicitly logged at warning level by the route. Unhandled request failures are logged at error level. Test logging defaults to silent.

## Schema changes

Modify `backend/src/schema.ts` and generate a migration from the repository root with `npm run db:generate`. The migration files are stored under `backend/drizzle/`. Apply using `npm run db:migrate` or the automatic startup migration. Keep `weatherToColumns()`, `rowToRecord()`, the provider snapshot and frontend types aligned when adding or renaming snapshot fields.
