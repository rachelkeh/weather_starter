---
title: Development and testing
description: Repository commands, test strategy, and troubleshooting tips for the dashboard and docs site.
---

## Commands

Run these from the repository root.

| Command                   | Purpose                                                                        |
| ------------------------- | ------------------------------------------------------------------------------ |
| `npm install`             | Install dependencies for all npm workspaces.                                   |
| `npm run dev`             | Start Portless, watch the backend and serve the frontend with Vite middleware. |
| `npm run build`           | Type-check and bundle the frontend, then compile the backend.                  |
| `npm run start`           | Run the compiled production server.                                            |
| `npm run docs`            | Start the Starlight docs server separately.                                    |
| `npm run build -w docs`   | Build the static documentation into `docs/dist/`.                              |
| `npm run preview -w docs` | Preview the built documentation.                                               |
| `npm run lint`            | Run ESLint across the repository.                                              |
| `npm run format`          | Format the repository with Prettier.                                           |
| `npm test`                | Run the Vitest backend suite once.                                             |
| `npm run test:watch`      | Watch and rerun backend tests.                                                 |
| `npm run db:generate`     | Generate Drizzle migrations from the schema.                                   |
| `npm run db:migrate`      | Apply migrations to the configured database.                                   |
| `npm run doctor`          | Check `/health` and `/api/locations` against `WEATHER_STARTER_URL`.            |
| `npm run reset`           | Remove the local SQLite database and its WAL/SHM files.                        |

:::caution[Database reset]
`npm run reset` deletes local saved locations and weather snapshots. Stop the application before using this command and back up any data you want to retain. The next startup creates and migrates a fresh database.
:::

## Tests

`vitest.config.ts` selects `backend/src/**/*.test.ts`, runs tests in Node with forked workers and disables file-level parallelism. It sets `NODE_ENV=test` and silences logging by default. The existing tests use Vitest, Supertest and temporary SQLite files; no live weather API is required by the tested request flows.

| Test file                              | Coverage                                                                                                                         |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `backend/src/routes/locations.test.ts` | Create, list, get, detect and nearby reuse, refresh, delete, coordinate validation, duplicates, missing IDs and provider errors. |
| `backend/src/server.test.ts`           | Health response, valid and invalid frontend log event names.                                                                     |
| `backend/src/weather.test.ts`          | Normalization of forecast and station readings, matching by location, and partial reading failures.                              |

When adding API behavior, use `createApp({ serveFrontend: false, enableRequestLogging: false, weatherClient })` to inject a controlled weather client. Configure the test database path before importing the database-backed modules, which initialize on import. Keep provider response fixtures independent of the live endpoints and close the database before deleting temporary files in teardown.

## Implementation practices

- Keep backend files in TypeScript and ES modules; follow the existing `.js` import extensions used for compiled backend modules.
- Validate request payloads at the route boundary and map expected failures to appropriate HTTP responses.
- Keep weather normalization and geographic matching in the backend, and database writes in the persistence layer.
- Maintain the API's stable `Location`/`WeatherSnapshot` field names and the single-snapshot model unless deliberately changing the contract.
- Keep frontend API paths relative and shared asynchronous operations in the store; keep presentation in components.
- When changing the schema or data contract, update migrations, provider and database mapping, frontend types, tests, and these docs together.

Before submitting a change, run lint, the backend test suite and the appropriate build. If the change affects the docs, also build the docs workspace.

## Troubleshooting

| Symptom                               | What to check                                                                                                                                                                                                                                            |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard cannot connect              | Confirm Portless/Express are running, open the printed URL and check `/health`.                                                                                                                                                                          |
| `npm run doctor` fails                | Set `WEATHER_STARTER_URL` to the actual running server URL in your shell if it differs from the default.                                                                                                                                                 |
| Missing weather values                | Check provider connectivity, rate limits and the optional API key; partial snapshots can be returned normally.                                                                                                                                           |
| Duplicate coordinate error            | Ordinary creation rejects exact duplicates; browser detection may reuse a saved nearby location instead.                                                                                                                                                 |
| Geolocation does not work             | Check browser location permission and secure-context support, or enter coordinates manually.                                                                                                                                                             |
| Map tiles unavailable                 | Check browser access to the CARTO tile server; the map is an external browser request.                                                                                                                                                                   |
| Docs show a gray Mermaid source block | Stop the docs server, synchronize dependencies with `npm install`, restart and hard-refresh. An HTTP 504 `Outdated Optimize Dep` for Mermaid indicates a stale Vite dependency optimization; clear the generated Vite cache if restarting does not help. |

To find backend diagnostics, inspect the structured output in `backend/logs/app.log` or the server console. Avoid sharing the raw logs publicly: they can include coordinates and request metadata.

## Maintaining these docs

Starlight loads Markdown and MDX pages from `docs/src/content/docs/`. Page titles and descriptions are declared in frontmatter, and the sidebar is maintained in `docs/astro.config.mjs`. `astro-mermaid` is registered before Starlight so Mermaid fences are transformed into diagram containers and rendered by the browser.
