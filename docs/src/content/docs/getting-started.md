---
title: Getting started
description: Install, configure, and run Weather Starter locally.
---

## Prerequisites

- Node.js 22.13 or newer for the application’s native SQLite support and Vite tooling. Node 24 is a suitable local development version; the Astro docs workspace also has its own Node version requirements.
- npm, which manages the frontend, backend, and docs workspaces through a shared root lockfile.
- Internet access for dependency installation, fresh weather data, and map tiles.

Run the following commands from the repository root, not from `backend/` or `frontend/`.

## Install and configure

```bash
npm install
```

The root `.env.example` lists optional configuration. Copy it to `.env` if you need to set custom values. You can run without a weather API key for light local usage.

| Variable              | Default                 | Purpose                                                                  |
| --------------------- | ----------------------- | ------------------------------------------------------------------------ |
| `WEATHER_API_KEY`     | Unset                   | Optional key sent to the weather providers as `x-api-key`.               |
| `DATABASE_PATH`       | `backend/weather.db`    | SQLite database path, relative to the working directory if not absolute. |
| `PORTLESS_PORT`       | `1355`                  | Local Portless proxy port used by the development script.                |
| `PORTLESS_HTTPS`      | `0`                     | Portless HTTPS setting used by the development script.                   |
| `PORT`                | `3000`                  | Express listening port when one is not supplied by the environment.      |
| `LOG_LEVEL`           | `info`                  | Pino logging threshold outside tests.                                    |
| `LOG_FILE_PATH`       | `backend/logs/app.log`  | Local structured log file.                                               |
| `WEATHER_STARTER_URL` | `http://127.0.0.1:3000` | Base URL used by `npm run doctor`.                                       |

The server loads environment variables with `dotenv/config`. The proxy and utility scripts read their own process environment; set their variables in the shell when needed.

## Start the dashboard

```bash
npm run dev
```

The root development script runs `tsx watch` on the Express server through Portless, with the local application name `weather-starter`. Open the URL printed by Portless. Express mounts Vite middleware to serve the React frontend from the same origin as the API.

The first run initializes SQLite and applies the checked-in migrations automatically. No external database service is required.

## Try the app

1. Select **Add coordinates** and enter a Singapore latitude and longitude, for example `1.3521` and `103.8198`.
2. Select **Add**. The location is saved and an initial weather snapshot is requested.
3. Select a location in the sidebar to view its weather and map pin.
4. Use **Refresh** to request the latest data or **Delete** to remove a saved location.

Alternatively, use **Use my location** and allow the browser to access your location. Browser geolocation requires a supported, secure context and permission; use manual coordinates if it is unavailable. Detected coordinates outside the supported Singapore bounds are rejected.

## Build for production

```bash
npm run build
npm run start
```

The build produces `frontend/dist/` and compiles the server to `backend/dist/`. The production start script launches the compiled server with `NODE_ENV=production`. It serves the static frontend and API together, by default on `http://127.0.0.1:3000`.

## Start these docs

```bash
npm run docs
```

Astro serves this documentation independently of the dashboard, normally at `http://localhost:4321`. See [Development and testing](/development/) for verification and troubleshooting commands.
