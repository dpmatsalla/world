const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 8080);
const ROOT = path.resolve(__dirname, "..");
const CLIENT_ROOT = path.join(ROOT, "client");

const observers = new Map();
const features = new Map();
const eventClients = new Set();

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body)
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function broadcast(type, payload) {
  const event = `event: ${type}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of eventClients) {
    client.write(event);
  }
}

function visibleObservers() {
  return Array.from(observers.values()).filter((observer) => observer.sharing);
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml"
  }[ext] || "application/octet-stream";
}

function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = path.normalize(path.join(CLIENT_ROOT, pathname));

  if (!filePath.startsWith(CLIENT_ROOT)) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      sendJson(res, 404, { error: "Not found" });
      return;
    }
    res.writeHead(200, { "content-type": contentType(filePath) });
    res.end(data);
  });
}

async function handleApi(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && url.pathname === "/api/config") {
    sendJson(res, 200, {
      cesiumIonToken: process.env.CESIUM_ION_TOKEN || "",
      layers: {
        waypoints: true,
        pois: true,
        objects: true,
        shapes: true,
        observers: true,
        buildings: true
      },
      realtime: "sse"
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/events") {
    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive"
    });
    res.write("event: snapshot\n");
    res.write(`data: ${JSON.stringify({ features: Array.from(features.values()), observers: visibleObservers() })}\n\n`);
    eventClients.add(res);
    req.on("close", () => eventClients.delete(res));
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/observers") {
    sendJson(res, 200, visibleObservers());
    return;
  }

  const observerMatch = url.pathname.match(/^\/api\/observers\/([^/]+)$/);
  if (observerMatch && req.method === "PUT") {
    const sessionId = decodeURIComponent(observerMatch[1]);
    const body = await readBody(req);
    const observer = {
      sessionId,
      displayName: body.displayName || "Observer",
      sharing: body.sharing !== false,
      position: body.position || null,
      orientation: body.orientation || null,
      cameraMode: body.cameraMode || "slaved",
      updatedAt: new Date().toISOString()
    };
    observers.set(sessionId, observer);
    if (observer.sharing) {
      broadcast("observer", observer);
    } else {
      broadcast("observer-private", { sessionId });
    }
    sendJson(res, 200, observer);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/features") {
    sendJson(res, 200, Array.from(features.values()));
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/features") {
    const body = await readBody(req);
    const feature = {
      id: crypto.randomUUID(),
      type: body.type || "waypoint",
      name: body.name || "Untitled feature",
      geometry: body.geometry,
      properties: body.properties || {},
      createdBy: body.createdBy || "anonymous",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    features.set(feature.id, feature);
    broadcast("feature-upsert", feature);
    sendJson(res, 201, feature);
    return;
  }

  const featureMatch = url.pathname.match(/^\/api\/features\/([^/]+)$/);
  if (featureMatch && req.method === "PATCH") {
    const id = decodeURIComponent(featureMatch[1]);
    const current = features.get(id);
    if (!current) {
      sendJson(res, 404, { error: "Feature not found" });
      return;
    }
    const body = await readBody(req);
    const feature = { ...current, ...body, id, updatedAt: new Date().toISOString() };
    features.set(id, feature);
    broadcast("feature-upsert", feature);
    sendJson(res, 200, feature);
    return;
  }

  if (featureMatch && req.method === "DELETE") {
    const id = decodeURIComponent(featureMatch[1]);
    features.delete(id);
    broadcast("feature-delete", { id });
    sendJson(res, 204, {});
    return;
  }

  sendJson(res, 404, { error: "Unknown API route" });
}

const server = http.createServer((req, res) => {
  if (!req.url.startsWith("/api/")) {
    serveStatic(req, res);
    return;
  }

  handleApi(req, res).catch((error) => {
    sendJson(res, 400, { error: error.message });
  });
});

server.listen(PORT, () => {
  console.log(`Mobile Cesium Observer running at http://127.0.0.1:${PORT}`);
});
