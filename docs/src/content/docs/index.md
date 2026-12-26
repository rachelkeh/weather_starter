---
title: Weather Starter
description: Developer documentation for the Singapore weather dashboard.
---

Weather Starter is a full-stack TypeScript application for viewing and saving weather conditions at Singapore coordinates. It combines a React dashboard with an Express API, SQLite storage, and publicly available Singapore weather data.

## What the app does

- Add a location by entering latitude and longitude or using the browser's geolocation feature.
- View saved locations, search by forecast area or condition, and switch the selected location.
- See the latest available temperature, rain, humidity, wind, UV index, air quality, and forecasts.
- Explore all saved locations on a weather map, including a fullscreen view.
- Refresh or delete a saved location and customize the dashboard theme.

Weather is fetched when a new location is created or when a refresh is requested. The saved location retains its latest snapshot; the application does not provide a continuous live feed or store historical observations.

## Technology stack

| Layer          | Technology                                               |
| -------------- | -------------------------------------------------------- |
| User interface | React, TypeScript, Vite, Tailwind CSS                    |
| Maps           | Leaflet, React Leaflet, CARTO tiles (OpenStreetMap data) |
| Server         | Node.js, Express, TypeScript                             |
| Storage        | Node's `node:sqlite`, Drizzle ORM                        |
| Data           | Singapore data.gov.sg weather APIs                       |
| Logging        | Pino and pino-http                                       |
| Tests          | Vitest and Supertest                                     |
| Documentation  | Astro Starlight and Mermaid                              |

## Explore the documentation

- [Getting started](/getting-started/) — install dependencies and run the application.
- [System architecture](/architecture/) — how browser, server, storage, and external data fit together.
- [Frontend](/frontend/) — React components, state management, and maps.
- [Backend and database](/backend/) — Express, persistence, and logging.
- [Weather data](/weather-data/) — upstream sources, normalization, and fallbacks.
- [API reference](/api/) — endpoints, request bodies, response shapes, and errors.
- [Development and testing](/development/) — commands, test coverage, and troubleshooting.
