# Plan: Use My Location

> Source PRD: Conversation spec for adding a browser-powered "Use my location" flow to the Singapore weather app.

## Architectural decisions

Durable decisions that apply across all phases:

- **Routes**: Reuse the existing location creation flow where possible. Add only the smallest backend API surface needed for selecting an existing nearby location instead of creating a duplicate.
- **Validation**: Keep Singapore-only validation on the backend using the existing latitude and longitude bounding box.
- **Schema**: Preserve the existing location shape with raw latitude, raw longitude, creation timestamp, and a weather snapshot. Do not add schema fields unless implementation proves a separate display name is required.
- **Key models**: A saved location keeps the user's raw GPS coordinates. The nearest Singapore forecast area remains part of the weather snapshot and is used for the area label.
- **Geolocation boundary**: Use browser one-shot geolocation on the frontend. Do not use continuous tracking or IP-based location.
- **Duplicate handling**: If detected coordinates are near an existing saved location, select the existing location instead of creating another one.
- **User experience**: After success, select the relevant location whether it was newly created or already existed. Manual coordinate entry remains available.
- **Testing seams**: Prefer route/service tests on the backend and user-visible component/store behavior tests on the frontend. Mock browser geolocation in frontend tests.

---

## Phase 1: Detected Location Creates A Forecast Location

**User stories**: 1, 2, 3, 5, 6, 8, 10

### What to build

Add the happy path for "Use my location." A user can request their current browser position once, send the detected coordinates through the existing Singapore location creation flow, create a saved location, receive the latest weather snapshot, see the nearest forecast area label, and land on the newly selected location. The manual coordinate entry remains available as a fallback.

### Acceptance criteria

- [ ] A "Use my location" control is available near the add-location experience.
- [ ] Clicking it requests one browser position lookup.
- [ ] Coordinates returned by the browser are submitted to the backend location flow.
- [ ] Backend Singapore bounding-box validation applies to detected coordinates.
- [ ] A newly created detected location stores the raw browser coordinates.
- [ ] The weather snapshot includes the nearest Singapore forecast area when provider data is available.
- [ ] The newly created location is selected after the flow succeeds.
- [ ] The UI shows a loading state while geolocation and creation are in progress.
- [ ] Manual coordinate entry still works.

---

## Phase 2: Geolocation Failure UX

**User stories**: 8, 9, 10

### What to build

Make the location detection flow resilient and understandable when browser geolocation cannot return usable coordinates. The user should get concise, actionable feedback while still being able to add coordinates manually.

### Acceptance criteria

- [ ] Unsupported browser state shows a clear error.
- [ ] Permission denied state shows a clear error.
- [ ] Position unavailable state shows a clear error.
- [ ] Timeout state shows a clear error.
- [ ] Backend validation failures, including outside-Singapore coordinates, show a clear error.
- [ ] Errors do not leave the UI stuck in a loading state.
- [ ] Errors do not clear manually entered coordinates unexpectedly.
- [ ] The manual coordinate form remains usable after any geolocation failure.

---

## Phase 3: Nearby Existing Location Selection

**User stories**: 7, 11

### What to build

Prevent duplicate saved locations from repeated or slightly different GPS detections. When detected coordinates are near an existing saved location, the app should select that existing location rather than creating another entry.

### Acceptance criteria

- [ ] The backend can identify an existing location near detected coordinates.
- [ ] The detection flow returns or otherwise exposes the selected existing location to the frontend.
- [ ] The frontend selects the existing nearby location when one is found.
- [ ] No duplicate location is created for a nearby detected position.
- [ ] Exact duplicate handling remains correct.
- [ ] Manual coordinate creation behavior remains unchanged unless it intentionally shares the same duplicate handling.

---

## Phase 4: Regression Coverage And Polish

**User stories**: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12

### What to build

Round out backend and frontend tests around the complete feature and polish the user-facing behavior. Tests should cover externally visible behavior at stable seams rather than implementation details.

### Acceptance criteria

- [ ] Backend tests cover successful detected-location creation through the location API.
- [ ] Backend tests cover outside-Singapore rejection using the existing bounding box.
- [ ] Backend tests cover nearby-existing selection behavior.
- [ ] Weather client tests continue to cover nearest forecast area resolution through weather snapshots.
- [ ] Frontend tests mock browser geolocation for the success path.
- [ ] Frontend tests cover unsupported browser, permission denied, timeout, unavailable position, and backend rejection states.
- [ ] Frontend tests verify selecting a newly created location.
- [ ] Frontend tests verify selecting an existing nearby location.
- [ ] The full test suite passes.
- [ ] The app builds successfully.
