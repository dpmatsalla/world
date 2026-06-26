export class EntityLayer {
  constructor(viewer) {
    this.viewer = viewer;
    this.featureEntities = new Map();
    this.observerEntities = new Map();
  }

  upsertFeature(feature) {
    const coordinates = feature.geometry?.coordinates;
    if (!coordinates) {
      return;
    }

    const position = Cesium.Cartesian3.fromDegrees(coordinates[0], coordinates[1], coordinates[2] || 0);
    const entity = this.featureEntities.get(feature.id) || this.viewer.entities.add({ id: feature.id });

    entity.name = feature.name;
    entity.position = position;
    entity.point = {
      pixelSize: 12,
      color: Cesium.Color.fromCssColorString(feature.properties?.color || "#66d9a8"),
      outlineColor: Cesium.Color.BLACK,
      outlineWidth: 1
    };
    entity.label = {
      text: feature.name,
      pixelOffset: new Cesium.Cartesian2(0, -24),
      scale: 0.55,
      fillColor: Cesium.Color.WHITE,
      showBackground: true
    };
    entity.properties = { feature };
    this.featureEntities.set(feature.id, entity);
  }

  removeFeature(id) {
    const entity = this.featureEntities.get(id);
    if (entity) {
      this.viewer.entities.remove(entity);
      this.featureEntities.delete(id);
    }
  }

  upsertObserver(observer) {
    if (!observer.position || observer.sharing === false) {
      this.removeObserver(observer.sessionId);
      return;
    }
    const entity = this.observerEntities.get(observer.sessionId) || this.viewer.entities.add({ id: `observer-${observer.sessionId}` });
    entity.name = observer.displayName || "Observer";
    entity.position = Cesium.Cartesian3.fromDegrees(observer.position.lon, observer.position.lat, observer.position.alt || 0);
    entity.billboard = {
      image: "/observer.svg",
      width: 28,
      height: 28,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM
    };
    entity.properties = { observer };
    this.observerEntities.set(observer.sessionId, entity);
  }

  removeObserver(sessionId) {
    const entity = this.observerEntities.get(sessionId);
    if (entity) {
      this.viewer.entities.remove(entity);
      this.observerEntities.delete(sessionId);
    }
  }
}
