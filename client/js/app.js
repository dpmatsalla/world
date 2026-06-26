import { CameraRig } from "./camera.js";
import { loadConfig } from "./config.js";
import { EntityLayer } from "./entities.js";
import { SensorController } from "./sensors.js";
import { SelectionController } from "./selection.js";
import { SyncClient } from "./sync.js";
import { Hud } from "./ui.js";

const sessionId = crypto.randomUUID();
const state = {
  displayName: `Observer ${sessionId.slice(0, 4)}`,
  sharing: true,
  position: null,
  orientation: null,
  cameraMode: "slaved"
};

const config = await loadConfig();
if (config.cesiumIonToken) {
  Cesium.Ion.defaultAccessToken = config.cesiumIonToken;
}

const viewer = new Cesium.Viewer("viewer", {
  animation: false,
  baseLayerPicker: true,
  fullscreenButton: false,
  geocoder: true,
  homeButton: false,
  infoBox: false,
  sceneModePicker: false,
  selectionIndicator: false,
  timeline: false,
  navigationHelpButton: false,
  terrain: Cesium.Terrain.fromWorldTerrain()
});

const camera = new CameraRig(viewer);
const entities = new EntityLayer(viewer);
const sensors = new SensorController();
const sync = new SyncClient(sessionId);
const hud = new Hud();
new SelectionController(viewer, () => state.position);

camera.setMode(state.cameraMode);
document.querySelector("[data-camera-mode='slaved']").classList.add("active");

sync.connect();
sync.addEventListener("snapshot", (event) => {
  event.detail.features.forEach((feature) => entities.upsertFeature(feature));
  event.detail.observers.forEach((observer) => {
    if (observer.sessionId !== sessionId) {
      entities.upsertObserver(observer);
    }
  });
});
sync.addEventListener("feature-upsert", (event) => entities.upsertFeature(event.detail));
sync.addEventListener("feature-delete", (event) => entities.removeFeature(event.detail.id));
sync.addEventListener("observer", (event) => {
  if (event.detail.sessionId !== sessionId) {
    entities.upsertObserver(event.detail);
  }
});
sync.addEventListener("observer-private", (event) => entities.removeObserver(event.detail.sessionId));

sensors.addEventListener("pose", (event) => {
  state.position = event.detail.position;
  state.orientation = event.detail.orientation;
  hud.setPosition(state.position);
  camera.applyPose(state.position, state.orientation);
  sync.updateObserver(state);
});

sensors.addEventListener("error", (event) => {
  console.warn(event.detail.message || event.detail);
});

hud.onCameraModeChange((mode) => {
  state.cameraMode = mode;
  camera.setMode(mode);
  camera.applyPose(state.position, state.orientation);
  sync.updateObserver(state);
});

hud.onShareChange((sharing) => {
  state.sharing = sharing;
  sync.updateObserver(state);
});

document.querySelector("#sensorButton").addEventListener("click", async () => {
  await sensors.start();
});

document.querySelector("#createFeatureButton").addEventListener("click", async () => {
  if (!state.position) {
    return;
  }
  await sync.createFeature({
    type: "waypoint",
    name: "New waypoint",
    geometry: {
      type: "Point",
      coordinates: [state.position.lon, state.position.lat, state.position.alt || 0]
    },
    properties: {
      description: "",
      color: "#66d9a8",
      visible: true
    },
    createdBy: sessionId
  });
});

document.querySelector("#saveSelectionButton").addEventListener("click", async () => {
  const panel = document.querySelector("#selectionPanel");
  panel.hidden = true;
});
