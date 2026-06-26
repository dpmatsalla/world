export class SensorController extends EventTarget {
  constructor() {
    super();
    this.position = null;
    this.orientation = null;
    this.watchId = null;
  }

  async start() {
    await this.requestOrientationPermission();
    this.startOrientation();
    this.startGeolocation();
  }

  async requestOrientationPermission() {
    const eventType = window.DeviceOrientationEvent;
    if (eventType && typeof eventType.requestPermission === "function") {
      const permission = await eventType.requestPermission();
      if (permission !== "granted") {
        throw new Error("Device orientation permission denied");
      }
    }
  }

  startOrientation() {
    window.addEventListener("deviceorientation", (event) => {
      this.orientation = {
        alpha: event.alpha || 0,
        beta: event.beta || 0,
        gamma: event.gamma || 0,
        absolute: Boolean(event.absolute),
        screen: screen.orientation ? screen.orientation.angle : window.orientation || 0
      };
      this.emitPose();
    }, { passive: true });
  }

  startGeolocation() {
    if (!navigator.geolocation) {
      throw new Error("Geolocation is not available");
    }
    this.watchId = navigator.geolocation.watchPosition((fix) => {
      this.position = {
        lon: fix.coords.longitude,
        lat: fix.coords.latitude,
        alt: fix.coords.altitude || 0,
        accuracy: fix.coords.accuracy,
        speed: fix.coords.speed || 0,
        heading: fix.coords.heading || 0,
        timestamp: fix.timestamp
      };
      this.emitPose();
    }, (error) => {
      this.dispatchEvent(new CustomEvent("error", { detail: error }));
    }, {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 10000
    });
  }

  emitPose() {
    this.dispatchEvent(new CustomEvent("pose", {
      detail: {
        position: this.position,
        orientation: this.orientation
      }
    }));
  }
}
