export class SyncClient extends EventTarget {
  constructor(sessionId) {
    super();
    this.sessionId = sessionId;
    this.events = null;
  }

  connect() {
    this.events = new EventSource("/api/events");
    for (const type of ["snapshot", "feature-upsert", "feature-delete", "observer", "observer-private"]) {
      this.events.addEventListener(type, (event) => {
        this.dispatchEvent(new CustomEvent(type, { detail: JSON.parse(event.data) }));
      });
    }
  }

  async updateObserver(observer) {
    await fetch(`/api/observers/${encodeURIComponent(this.sessionId)}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(observer)
    });
  }

  async createFeature(feature) {
    const response = await fetch("/api/features", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(feature)
    });
    if (!response.ok) {
      throw new Error("Unable to create feature");
    }
    return response.json();
  }

  async updateFeature(id, patch) {
    const response = await fetch(`/api/features/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(patch)
    });
    if (!response.ok) {
      throw new Error("Unable to update feature");
    }
    return response.json();
  }
}
