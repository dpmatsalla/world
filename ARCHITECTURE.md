# Mobile Cesium Observer Architecture

## Product Goal

The app turns a mobile device into a virtual set of goggles. The phone continuously reports its position and orientation, and the Cesium camera renders the world from that physical pose. Server-managed overlays, waypoints, POIs, virtual objects, shapes, and other users are projected into the scene. Users can inspect, create, and edit geospatial objects while controlling whether their own location is visible to others.

## Core Concepts

### Observer

An authenticated user session with a live device pose:

- `position`: longitude, latitude, altitude, accuracy, speed, heading.
- `orientation`: alpha, beta, gamma, quaternion or heading/pitch/roll after normalization.
- `cameraMode`: `slaved`, `elevated`, or `free`.
- `sharing`: whether this observer's live pose can be broadcast to others.

### Feature

A persistent server-side geospatial object:

- Waypoint, POI, note, object marker, polygon, polyline, volume, or reference point.
- Geometry stored as GeoJSON plus optional Cesium-specific render metadata.
- User-editable attributes and attachments.
- Audit metadata for ownership, creation, and updates.

### Layer

A queryable overlay group:

- Base map / imagery.
- 3D buildings / terrain.
- Waypoints.
- POIs and addresses.
- Virtual objects.
- Shapes and reference geometry.
- Live observers.

## Runtime Architecture

```mermaid
flowchart LR
    Mobile["Mobile Browser"]
    Sensors["GPS + Device Orientation"]
    Cesium["Cesium Viewer"]
    API["Node/API Server"]
    Realtime["Realtime Channel"]
    Store["Database + Object Store"]
    Providers["External Geocoding / POI Providers"]
    Ion["Cesium Ion"]

    Sensors --> Mobile
    Mobile --> Cesium
    Cesium --> Ion
    Mobile <--> API
    Mobile <--> Realtime
    API <--> Store
    API <--> Providers
    API --> Realtime
```

## Client Modules

- `app.js`: bootstraps the application, session, Cesium viewer, controls, and sync.
- `config.js`: runtime config from `/api/config`.
- `sensors.js`: geolocation, motion permission, device orientation, sensor smoothing.
- `camera.js`: converts device pose into Cesium camera state and applies camera modes.
- `entities.js`: maps server features and observers into Cesium entities.
- `selection.js`: click picking, distance/bearing calculations, popup state.
- `ui.js`: mobile controls, layer toggles, privacy options, creation/edit panels.
- `sync.js`: REST and real-time event client.
- `geo.js`: geodesic math helpers.

## Server Modules

- `server.js`: static hosting, REST API, and SSE event stream.
- `store.js`: feature and observer persistence abstraction.
- `schema.js`: validation contracts for observer pose and features.
- Future `auth.js`: user identity, sessions, roles, and sharing policy.
- Future `providers/`: geocoding, address lookup, POI enrichment.

The prototype keeps state in memory. Production should replace `store.js` with PostgreSQL/PostGIS or another spatial database.

## Camera Modes

### Slaved

Camera position and orientation are continuously derived from the device:

- Position from GPS.
- Heading/pitch/roll from device orientation, corrected for screen orientation.
- Altitude from GPS when available, otherwise terrain-relative fallback.

### Elevated

Camera remains anchored above the observer at a configurable height and pitch. This is useful for situational awareness while walking or driving.

### Free

The user can pan, orbit, zoom, and inspect independently. The app still captures pose and can recenter on demand.

## Data Model

### Observer Pose

```json
{
  "sessionId": "session-123",
  "displayName": "Observer",
  "sharing": true,
  "position": {
    "lon": 153.026,
    "lat": -27.47,
    "alt": 42,
    "accuracy": 8,
    "speed": 1.4,
    "heading": 86
  },
  "orientation": {
    "alpha": 86,
    "beta": 3,
    "gamma": -1
  },
  "cameraMode": "slaved",
  "updatedAt": "2026-06-24T00:00:00.000Z"
}
```

### Feature

```json
{
  "id": "feature-123",
  "type": "waypoint",
  "name": "Gate A",
  "geometry": {
    "type": "Point",
    "coordinates": [153.026, -27.47, 42]
  },
  "properties": {
    "description": "Entry point",
    "symbol": "pin",
    "color": "#2f80ed",
    "visible": true
  },
  "createdBy": "user-123",
  "updatedAt": "2026-06-24T00:00:00.000Z"
}
```

## API Surface

### Configuration

- `GET /api/config`
  - Returns Cesium Ion token, enabled layers, and server capabilities.

### Observer State

- `PUT /api/observers/:sessionId`
  - Updates current pose, camera mode, and privacy sharing flag.
- `GET /api/observers`
  - Returns only observers whose `sharing` flag is enabled.

### Features

- `GET /api/features?bbox=minLon,minLat,maxLon,maxLat&layers=waypoint,poi`
  - Returns map objects visible to the user.
- `POST /api/features`
  - Creates a waypoint, shape, POI note, virtual object, or reference point.
- `PATCH /api/features/:id`
  - Updates name, geometry, styling, or metadata.
- `DELETE /api/features/:id`
  - Deletes or archives a feature.

### Realtime

- `GET /api/events`
  - Server-Sent Events prototype stream.
  - Production can swap this for WebSockets when multi-user editing needs acknowledgements, locking, or presence.

## Privacy Model

Location sharing is explicit and revocable:

- Each observer can disable `sharing`.
- The server continues accepting private pose updates for personal camera alignment.
- Private observer poses are never returned by `GET /api/observers` and are not broadcast on realtime events.
- Production should store the minimum live pose history required and apply retention limits.

## Sensor Handling

Device sensors are noisy and browser-specific. The client should:

- Request orientation permission from a user gesture on iOS.
- Smooth heading/pitch/roll to reduce jitter.
- Detect stale GPS fixes.
- Show accuracy and speed in the HUD.
- Fall back to manual/free camera if sensors are unavailable.

## Feature Creation Flow

1. User taps create mode.
2. User chooses point, waypoint, line, polygon, volume, or reference object.
3. App places a draft at the picked globe position or current crosshair.
4. User enters name, description, layer, symbol, and optional metadata.
5. Client posts the feature to the server.
6. Server stores it and broadcasts the update.

## Production Build Phases

1. Prototype
   - Static client, Cesium viewer, in-memory server, SSE updates.
2. Persistence
   - PostgreSQL/PostGIS schema, migrations, feature history.
3. Identity
   - Login, per-project access, roles, sharing defaults.
4. Mobile Hardening
   - Sensor calibration, HTTPS install flow, PWA shell, offline cache.
5. Collaboration
   - WebSocket presence, conflict handling, edit sessions.
6. Data Enrichment
   - Geocoding, address lookup, POI providers, Cesium 3D Tilesets.
7. Operations
   - Observability, audit logs, retention policy, deployment automation.
