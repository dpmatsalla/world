export class CameraRig {
  constructor(viewer) {
    this.viewer = viewer;
    this.mode = "slaved";
    this.elevatedHeight = 140;
  }

  setMode(mode) {
    this.mode = mode;
    this.viewer.scene.screenSpaceCameraController.enableRotate = mode === "free";
    this.viewer.scene.screenSpaceCameraController.enableTranslate = mode === "free";
    this.viewer.scene.screenSpaceCameraController.enableZoom = true;
  }

  applyPose(position, orientation) {
    if (!position || this.mode === "free") {
      return;
    }

    const destination = Cesium.Cartesian3.fromDegrees(
      position.lon,
      position.lat,
      position.alt + (this.mode === "elevated" ? this.elevatedHeight : 1.7)
    );

    const heading = Cesium.Math.toRadians((orientation?.alpha ?? position.heading ?? 0));
    const pitch = this.mode === "elevated"
      ? Cesium.Math.toRadians(-55)
      : Cesium.Math.toRadians((orientation?.beta ?? 0) - 90);
    const roll = Cesium.Math.toRadians(orientation?.gamma ?? 0);

    this.viewer.camera.setView({
      destination,
      orientation: { heading, pitch, roll }
    });
  }
}
