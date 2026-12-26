---
title: API reference
description: Weather Starter HTTP endpoints, request and response contracts, and status codes.
---

## Base URL and conventions

The application serves JSON endpoints on the same origin as the dashboard. The production default is `http://127.0.0.1:3000`; for development, use the URL reported by Portless. All location and interaction routes start with `/api`. Send JSON bodies with `Content-Type: application/json`.

The current application does not implement authentication or per-user data isolation. These endpoints operate on the local application's shared location store; do not treat them as a hardened public API.

## Endpoints

| Method | Path                                 | Success    | Response                                      |
| ------ | ------------------------------------ | ---------- | --------------------------------------------- |
| GET    | `/health`                            | 200        | `{ "status": "healthy" }`                     |
| GET    | `/api/locations`                     | 200        | `{ "locations": Location[] }`                 |
| POST   | `/api/locations`                     | 201        | `Location`                                    |
| POST   | `/api/locations/detect`              | 200 or 201 | `{ "location": Location, "reused": boolean }` |
| GET    | `/api/locations/:locationId`         | 200        | `Location`                                    |
| POST   | `/api/locations/:locationId/refresh` | 200        | Updated `Location`                            |
| DELETE | `/api/locations/:locationId`         | 204        | Empty body                                    |
| POST   | `/api/logs`                          | 204        | Empty body                                    |

## Create or detect a location

Both `POST /api/locations` and `POST /api/locations/detect` accept the following payload:

```json
{
  "latitude": 1.3521,
  "longitude": 103.8198
}
```

The server coerces values with `Number()` and checks that they are in the inclusive bounds `1.1`–`1.5` latitude and `103.6`–`104.1` longitude. Supply numerical JSON values. The bounds describe a supported Singapore bounding box, not an exact national-boundary polygon.

Normal creation rejects exact duplicate coordinates with HTTP 409. Detection returns HTTP 200 and `reused: true` if the closest saved location lies within 250 metres, or HTTP 201 and `reused: false` if a new location is created. An existing detected location is not refreshed automatically.

Both new-location routes persist the record before requesting its initial weather data. They return HTTP 201 with the saved default snapshot if the weather client throws a `WeatherProviderError` during that first fetch.

### Example requests

Replace the example base URL with your running application URL.

```bash
curl -X POST http://127.0.0.1:3000/api/locations \
  -H 'Content-Type: application/json' \
  -d '{"latitude":1.3521,"longitude":103.8198}'
```

```bash
curl http://127.0.0.1:3000/api/locations
curl http://127.0.0.1:3000/api/locations/1
curl -X POST http://127.0.0.1:3000/api/locations/1/refresh
curl -X DELETE http://127.0.0.1:3000/api/locations/1
```

Use the actual location ID returned by creation or listing. Refresh and deletion require no request body. Deletion permanently removes the saved location from this store.

## Location response schema

This illustrative JSON represents the shape of a newly created location before weather data is available, not current weather data:

```json
{
  "id": 1,
  "latitude": 1.3521,
  "longitude": 103.8198,
  "created_at": "2026-01-01T10:00:00",
  "weather": {
    "condition": "Not refreshed",
    "observed_at": null,
    "source": "not-refreshed",
    "area": null,
    "valid_period_text": null,
    "temperature_c": null,
    "humidity_percent": null,
    "rainfall_mm": null,
    "wind_speed_knots": null,
    "wind_direction_degrees": null,
    "forecast_low_c": null,
    "forecast_high_c": null,
    "uv_index": null,
    "psi_twenty_four_hourly": null,
    "pm25_one_hourly": null,
    "air_quality_region": null,
    "forecast_periods": [],
    "daily_forecast": []
  }
}
```

The `id` is a numeric database key. The list endpoint wraps the same location shape in a `locations` array sorted newest first. The `forecast_periods` array contains `{ label: string, forecast: string }` objects. The `daily_forecast` array contains objects with `date`, `forecast`, `temperature_low_c` and `temperature_high_c`; the two temperature fields may be null. See [Weather data](/weather-data/) for where values come from.

## Log interaction

`POST /api/logs` accepts an interaction event and optional metadata and page path:

```json
{
  "event": "location_refresh_clicked",
  "metadata": { "locationId": 1 },
  "page": "/"
}
```

The event must match `^[a-z][a-z0-9_.:-]{1,63}$` (2–64 characters; starts with a lowercase letter). Invalid event names return 422. Object-valued metadata and string-valued pages are logged when supplied. A valid request returns an empty HTTP 204 response.

## Error responses

Expected errors use a JSON `detail` property, for example:

```json
{
  "detail": "Location not found"
}
```

| Status | Meaning                                                                                 |
| ------ | --------------------------------------------------------------------------------------- |
| 404    | A requested location does not exist for read, refresh or delete.                        |
| 409    | Duplicate coordinates (ordinary creation, or an unresolved duplicate during detection). |
| 422    | Missing or unsupported coordinates, or an invalid log event.                            |
| 502    | A weather provider error was thrown during an explicit refresh.                         |
| 500    | An unexpected error reached the Express error middleware.                               |

Note that an upstream weather failure can also produce a partial snapshot with HTTP 200 or 201; a successful HTTP response does not guarantee that every weather field is available.
