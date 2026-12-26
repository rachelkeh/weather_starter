---
title: System architecture
description: Runtime topology, component boundaries, and location and weather data flows.
---

## System overview

Weather Starter uses a single-origin application architecture. The React client calls relative `/api` paths; Express handles the application API and frontend delivery. Only the backend contacts the weather providers. The browser fetches map tiles separately.

```mermaid
flowchart LR
    User[User] --> Browser
    subgraph Browser[Browser]
        UI[React dashboard]
        Store[React context store]
        API[API client]
        UI --> Store --> API
    end
    subgraph Server[Node.js / Express]
        Routes[Location and log routes]
        Weather[SingaporeWeatherClient]
        DB[Drizzle persistence]
        Logger[Pino logger]
        Routes --> Weather
        Routes --> DB
        Routes --> Logger
    end
    API <-->|JSON over HTTP| Routes
    DB <--> SQLite[(SQLite)]
    Weather <-->|HTTPS| Provider[Singapore weather APIs]
    Logger --> Logs[Structured log file and stdout]
    UI -->|Map tiles| Maps[CARTO / OpenStreetMap]
    Server -->|Vite middleware or built assets| Browser
```

The Astro/Starlight docs server is a separate workspace, not part of the dashboard request path.

## Repository layout

| Path                     | Responsibility                                                           |
| ------------------------ | ------------------------------------------------------------------------ |
| `frontend/src/`          | React UI, location state, API functions and theme                        |
| `backend/src/`           | Express server, route handlers, weather provider, schema and persistence |
| `backend/drizzle/`       | SQLite migrations and migration metadata                                 |
| `scripts/`               | Root development, production, health and reset commands                  |
| `docs/src/content/docs/` | Starlight documentation pages                                            |
| `docs/`                  | Docs workspace configuration and repository guidance files               |

## Location creation and refresh

Creating a location inserts a record before requesting weather. This keeps a newly saved location available even if the initial weather fetch throws a `WeatherProviderError`.

```mermaid
sequenceDiagram
    actor User
    participant UI as React store
    participant API as Express locations router
    participant DB as SQLite via Drizzle
    participant Weather as Weather client
    User->>UI: Add coordinates
    UI->>API: POST /api/locations
    API->>API: Validate coordinates
    API->>DB: Insert default snapshot
    API->>Weather: getCurrentWeather(latitude, longitude)
    alt Snapshot returned
        Weather-->>API: Normalized snapshot
        API->>DB: Replace snapshot fields
        DB-->>API: Updated location
    else WeatherProviderError
        API->>API: Log warning and keep original record
    end
    API-->>UI: 201 Location
    UI->>API: GET /api/locations
    API->>DB: List saved locations
    API-->>UI: Location list
    UI->>UI: Select created location
```

Refresh uses an existing location's saved coordinates, replaces its weather snapshot, and reloads the frontend list. Selecting a location or opening the map does not fetch fresh weather by itself.

Detected coordinates follow a different route: the backend first searches for the nearest saved location within 250 metres. A match is reused without fetching weather. If there is no match, the route creates a new location and performs initial weather retrieval.

## Development and production

```mermaid
flowchart TD
    Dev[Development: npm run dev] --> Portless[Portless proxy]
    Portless --> ExpressDev[Express with Vite middleware]
    ExpressDev --> Source[React source and hot reload]
    ExpressDev --> DevAPI[API routes]
    Build[npm run build] --> Static[frontend/dist]
    Build --> Compiled[backend/dist]
    Start[npm run start] --> Compiled
    Compiled --> ExpressProd[Production Express]
    ExpressProd --> Static
    ExpressProd --> ProdAPI[API routes]
```

Both modes use the same API contracts and SQLite persistence. Production does not require a separate Vite server; the Express SPA fallback serves `index.html` for frontend GET routes after the API and static middleware.

## Design boundaries

- Weather-specific parsing and matching belong in `backend/src/weather.ts`, not React components.
- Validation and HTTP response mapping belong at the API boundary; database operations belong in `db.ts`.
- The frontend store owns shared async operations and selection; components primarily present and interact with its state.
- The database holds the latest snapshot per location, not a time series or distinct records for each provider.
