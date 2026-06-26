import { bearingDegrees, distanceMeters } from "./geo.js";

export class SelectionController {
  constructor(viewer, getUserPosition) {
    this.viewer = viewer;
    this.getUserPosition = getUserPosition;
    this.currentFeature = null;
    this.panel = document.querySelector("#selectionPanel");
    this.name = document.querySelector("#selectionName");
    this.meta = document.querySelector("#selectionMeta");
    this.notes = document.querySelector("#selectionNotes");
    this.saveButton = document.querySelector("#saveSelectionButton");

    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((click) => this.pick(click.position), Cesium.ScreenSpaceEventType.LEFT_CLICK);
  }

  pick(position) {
    const picked = this.viewer.scene.pick(position);
    const feature = picked?.id?.properties?.feature?.getValue?.() || picked?.id?.properties?.feature;
    if (!feature) {
      return;
    }
    this.currentFeature = feature;
    const coordinates = feature.geometry.coordinates;
    const target = { lon: coordinates[0], lat: coordinates[1] };
    const user = this.getUserPosition();
    const distance = user ? distanceMeters(user, target) : null;
    const bearing = user ? bearingDegrees(user, target) : null;

    this.name.textContent = feature.name;
    this.meta.textContent = distance === null
      ? "Distance unavailable until GPS lock."
      : `${Math.round(distance)} m, ${Math.round(bearing)} deg`;
    this.notes.value = feature.properties?.description || "";
    this.panel.hidden = false;
  }
}
