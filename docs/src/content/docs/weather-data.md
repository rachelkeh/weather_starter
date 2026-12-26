---
title: Weather data
description: Singapore weather endpoints, location matching, normalized fields and failure behavior.
---

## Provider integration

`backend/src/weather.ts` implements `SingaporeWeatherClient`. The location router depends on a `WeatherClient` interface exposing `getCurrentWeather(latitude, longitude)`, which allows provider calls to be replaced in tests.

The client requests several feeds concurrently and combines their latest available values into a single `WeatherSnapshot`. The default per-request timeout is eight seconds; an optional `WEATHER_API_KEY` is sent as `x-api-key`. The client makes JSON requests using a descriptive user-agent and handles non-success responses, rate limits and network errors with `WeatherProviderError`.

## Upstream feeds

The following paths are used by the current implementation. The `/v2/real-time/api/` endpoints are on `https://api-open.data.gov.sg`; the four-day forecast is requested from `https://api.data.gov.sg`.

| Endpoint                                             | Scope and stored values                                                                         |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `/v2/real-time/api/two-hr-forecast`                  | Nearest forecast area: `condition`, `area`, `valid_period_text` and timestamp                   |
| `/v2/real-time/api/air-temperature`                  | Nearest station reading: `temperature_c`                                                        |
| `/v2/real-time/api/relative-humidity`                | Nearest station reading: `humidity_percent`                                                     |
| `/v2/real-time/api/rainfall`                         | Nearest station reading: `rainfall_mm`                                                          |
| `/v2/real-time/api/wind-speed`                       | Nearest station reading: `wind_speed_knots`                                                     |
| `/v2/real-time/api/wind-direction`                   | Nearest station reading: `wind_direction_degrees`                                               |
| `/v2/real-time/api/twenty-four-hr-forecast`          | General temperature range (`forecast_low_c`, `forecast_high_c`) and regional `forecast_periods` |
| `/v1/environment/4-day-weather-forecast`             | National daily forecasts: `daily_forecast`                                                      |
| `/v2/real-time/api/uv`                               | Nationwide latest UV index: `uv_index`                                                          |
| `/v2/real-time/api/psi` and `/v2/real-time/api/pm25` | Nearest region: `psi_twenty_four_hourly`, `pm25_one_hourly`, `air_quality_region`               |

## Normalization pipeline

```mermaid
flowchart TD
    Input[Saved latitude and longitude] --> Client[SingaporeWeatherClient]
    Client --> Areas[Two-hour forecast areas]
    Client --> Stations[Realtime station readings]
    Client --> Regions[Regional forecast and air quality]
    Client --> National[UV and four-day forecast]
    Areas --> AreaMatch[Choose nearest area]
    Stations --> StationMatch[Choose nearest station with data]
    Regions --> RegionMatch[Choose nearest region]
    AreaMatch --> Merge[Merge normalized fields]
    StationMatch --> Merge
    RegionMatch --> Merge
    National --> Merge
    Merge --> Snapshot[WeatherSnapshot]
    Snapshot --> Storage[(Latest snapshot in SQLite)]
```

The matching rules are intentionally different for the available types of data:

- **Two-hour forecast:** select the nearest named area using its label coordinates and squared latitude/longitude distance. If that area has no matching forecast, use the first forecast entry.
- **Station readings:** build a map of IDs to numerical values from the first reading record; select the geographically nearest station that has a usable value. Each metric is matched separately, so readings may come from different stations.
- **24-hour forecast:** choose among five built-in regional reference points (central, north, south, east, west). The general temperature range is not station-specific; forecast periods use the selected region, falling back to central where necessary.
- **Air quality:** choose the nearest region from the PSI response metadata and look up PSI and PM2.5 values in that region. Both air-quality requests must succeed for this helper to return data.
- **UV and daily forecast:** use the first returned nationwide record rather than geographically matching it.

The final `observed_at` is the most recent non-empty timestamp among the sources that returned data. It is an aggregate timestamp, not a guarantee that every reading was taken simultaneously. The snapshot's `source` is currently `api-open.data.gov.sg`, even though the daily forecast uses the legacy endpoint.

## Partial data and errors

The client intentionally catches failures from individual retrieval helpers. Failed helpers contribute null values or empty forecast lists rather than preventing all other data from being returned. If fetching the two-hour forecast fails, the starting snapshot uses `condition: 'Unavailable'` and an empty timestamp before other readings are merged.

There is an important distinction between partial results and a thrown provider error:

- A successfully returned partial snapshot replaces the stored snapshot, even if some previously available fields are now null.
- If the create/detect route receives a thrown `WeatherProviderError`, it keeps the newly inserted default snapshot and returns HTTP 201.
- The refresh route maps a thrown `WeatherProviderError` to HTTP 502 without overwriting the previous snapshot. A successful partial refresh still returns HTTP 200.

Provider error responses are not all surfaced as HTTP 502 because most individual retrieval failures are degraded into partial results. For example, two-hour payload validation in `snapshotFromPayload()` can still throw when returned data has no forecast items.

## Reading the dashboard

Treat the two-hour forecast as the forecast for a nearby area rather than a direct observation at the exact saved coordinate. Station readings use the nearest available station, air quality is regional, and UV is nationwide. The 24-hour and four-day forecasts are predictions, not history. Missing metrics appear as placeholders in the React UI; they should not be interpreted as zero.
