# Mobile Cesium Observer

A mobile-first web app scaffold for turning a phone into an oriented Cesium viewer. The client reads GPS and device-orientation sensors, slaves the Cesium camera to the observer when requested, and overlays server-managed objects, waypoints, POIs, shapes, and other live observers.

## Run Locally

```powershell
node server/server.js
```

Open `http://127.0.0.1:8080`.

For GPS and device-orientation sensors, use HTTPS or localhost. On iOS, motion/orientation access must be requested from a user gesture.

## Cesium Ion

Set your token before starting the server:

```powershell
$env:CESIUM_ION_TOKEN="your-token"
node server/server.js
```

The client also works without a token for local structure testing, but production terrain, imagery, and 3D Tiles should use Cesium Ion.

## Structure

- `ARCHITECTURE.md` - system design, data model, APIs, privacy model, and build phases.
- `client/` - mobile web client, Cesium scene, sensors, overlays, controls, and real-time sync.
- `server/` - dependency-free Node prototype server with REST endpoints and Server-Sent Events.

## Current Prototype Scope

This scaffold establishes the app boundaries and core interaction model:

- Mobile position/orientation capture.
- Camera modes: body-slaved, elevated, and free camera.
- Server-side object, waypoint, shape, and observer state contracts.
- User privacy flag for hiding live position from other observers.
- Click selection with direction and distance calculation.
- Layer toggles for objects, waypoints, POIs, users, and buildings.

Production work should add durable storage, authentication, role-based permissions, WebSocket collaboration, offline sync, and stronger validation.
