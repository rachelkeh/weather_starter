---
title: Frontend
description: React provider hierarchy, shared location state, components, maps, and themes.
---

## Application structure

`frontend/src/main.tsx` mounts `App` in React Strict Mode and imports Leaflet and application styles. `App.tsx` composes the theme and store providers around the main layout.

```mermaid
flowchart TD
    App --> Theme[ThemeProvider]
    Theme --> Store[StoreProvider]
    Store --> Layout
    Layout --> ThemeSelector
    Layout --> Sidebar
    Layout --> Hero
    Sidebar --> AddLocationForm
    Sidebar --> SidebarCard
    Hero --> HourlyStrip
    Hero --> TenDayForecast
    Hero --> TileGrid
    Hero --> MapCard
    Hero --> FullscreenMapModal
    MapCard --> MapView
    FullscreenMapModal --> MapView
```

## Shared state

`frontend/src/state/store.tsx` exposes the `StoreContext` via `useStore()` and derives the active location via `useSelectedLocation()`. It stores the location list, selected ID, whether the add form is open, initial loading, the ID currently refreshing, and the last error.

| Operation    | Behavior                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| Initial load | Fetches stored locations and selects the first if none is selected.                                    |
| Select       | Changes the selected ID in memory; does not make a weather request.                                    |
| Create       | Posts coordinates, reloads the list, selects the new record and closes the add form.                   |
| Detect       | Posts geolocation coordinates, reloads the list and selects the returned existing or new record.       |
| Refresh      | Marks the requested ID as refreshing, calls the API, reloads the list, and clears the refreshing flag. |
| Remove       | Deletes the record, reloads the list and retains a valid selection or clears it when empty.            |

The backend orders locations by newest creation time, then descending ID. The first location in the list is labeled **Home** in the UI; there is no separately persisted home-location preference. The effective selection falls back to the first remaining location if the chosen ID is missing.

## API client

All application requests go through `frontend/src/api.ts`, which prefixes routes with `/api`, sends JSON content types, and converts failed responses into `Error` objects using their `detail` field. HTTP 204 is handled without attempting to parse a JSON body.

User interactions also generate best-effort `POST /api/logs` requests. These use `keepalive` and ignore network errors, so telemetry does not block the primary UI action. See [API reference](/api/) for the payload contracts.

## Component responsibilities

| Component                        | Responsibility                                                                                                       |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `Layout`                         | Arranges the sidebar, main dashboard and theme selector.                                                             |
| `Sidebar` / `SidebarCard`        | Displays saved locations, filters by area or condition and supports selection and confirmed deletion.                |
| `AddLocationForm`                | Handles numeric coordinate inputs and browser geolocation; displays submission errors.                               |
| `Hero`                           | Displays current conditions, update time, forecasts, map, metric tiles and refresh action for the selected location. |
| `HourlyStrip`                    | Shows the available regional 24-hour forecast periods, not an hourly measurement series.                             |
| `TenDayForecast`                 | Renders however many entries the provider returns (currently a four-day feed), with temperature range bars.          |
| `TileGrid`                       | Groups air quality, wind, UV, temperature, rainfall, humidity and forecast-high cards.                               |
| `MapCard` / `FullscreenMapModal` | Provide preview and interactive fullscreen map views.                                                                |
| `MapView`                        | Creates Leaflet markers for saved locations and adjusts map bounds to fit them.                                      |

Formatting helpers in `components/format.ts` format missing values, coordinates, temperature and observation time for display. The wind tile converts stored knots to kilometres per hour using a factor of 1.852.

## Coordinate entry and geolocation

The add form converts latitude and longitude strings to numbers before sending them. The server remains the authoritative validator. **Use my location** calls `navigator.geolocation.getCurrentPosition` with a 10-second timeout, cached positions up to 60 seconds old, and high-accuracy mode disabled. Success triggers the detect API rather than the ordinary create endpoint. Permission denial, timeouts and unavailable positions are handled with messages that suggest manual coordinate entry.

```mermaid
flowchart LR
    Click[Use my location] --> Geo[Browser geolocation]
    Geo -->|Coordinates| Store[Store detect]
    Geo -->|Unavailable or denied| Error[Display error]
    Store --> Detect[POST /api/locations/detect]
    Detect -->|Existing nearby location| Select[Reload and select]
    Detect -->|New saved location| Select
```

## Maps and themes

React Leaflet renders a marker per location with the location name and available temperature/condition. The map defaults to central Singapore, centres on a single saved location, and fits the bounds of multiple locations. The selected marker has distinct styling; clicking a marker can update selection. The compact map is non-interactive, while the fullscreen map supports pan and zoom and can be closed with Escape.

`frontend/src/theme.tsx` defines named theme presets. The theme provider persists the selected preset to browser local storage under `weather-starter-theme` and updates the document's `data-theme` attribute. This is a browser preference; weather and saved locations are persisted separately in SQLite.
