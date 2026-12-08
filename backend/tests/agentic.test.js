import test, { after } from "node:test";
import assert from "node:assert/strict";
import http from "http";
import { execFileSync } from "child_process";
import { app } from "../server.js";
import {
  MinHeap,
  haversineDistanceMeters,
  evaluateGpsProximity,
  findPotentialDuplicate
} from "../utils/algorithms.js";

const testServer = http.createServer(app);
await new Promise((resolve) => testServer.listen(0, resolve));
const { port } = testServer.address();
const baseUrl = `http://127.0.0.1:${port}`;
after(() => new Promise((resolve) => testServer.close(resolve)));

async function postJson(path, body, headers = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, data };
}

// Helper: generate realistic textured synthetic images via OpenCV for ORB+RANSAC testing
function generateCvTestImages() {
  const pyCode = `
import base64, json, cv2, numpy as np

rng = np.random.default_rng(42)
bg = np.full((320, 480, 3), 210, dtype=np.uint8)
# Draw rich textured street landmarks (buildings, windows, road markings, trees) for strong ORB keypoints
for i in range(0, 480, 40):
    cv2.rectangle(bg, (i + 4, 15), (i + 34, 140), (int(80 + (i % 120)), int(100 + (i % 90)), 140), -1)
    for wy in range(25, 130, 22):
        cv2.rectangle(bg, (i + 9, wy), (i + 18, wy + 12), (245, 240, 200), -1)
        cv2.rectangle(bg, (i + 22, wy), (i + 30, wy + 12), (40, 60, 80), -1)
# Road & sidewalk texture
cv2.rectangle(bg, (0, 145), (480, 320), (110, 115, 120), -1)
for x in range(10, 470, 35):
    cv2.line(bg, (x, 220), (x + 20, 220), (240, 240, 240), 4)
    cv2.circle(bg, (x + 5, 160), 6, (50, 130, 60), -1)
noise = rng.integers(-18, 19, size=bg.shape, dtype=np.int16)
base = np.clip(bg.astype(np.int16) + noise, 0, 255).astype(np.uint8)

# Before image: base scene + large dark garbage pile in center-bottom
before = base.copy()
cv2.ellipse(before, (240, 260), (75, 40), 0, 0, 360, (35, 55, 25), -1)
for _ in range(40):
    px = int(rng.integers(180, 300))
    py = int(rng.integers(230, 290))
    cv2.circle(before, (px, py), int(rng.integers(4, 11)), (int(rng.integers(20, 180)), int(rng.integers(20, 120)), int(rng.integers(20, 180))), -1)

# After image: same scene (slight camera shift), garbage removed!
M = np.float32([[1, 0, 5], [0, 1, -3]])
after = cv2.warpAffine(base, M, (480, 320), borderMode=cv2.BORDER_REFLECT)

# Completely different scene
other = np.zeros((320, 480, 3), dtype=np.uint8)
for y in range(0, 320, 16):
    for x in range(0, 480, 16):
        c = int(rng.integers(0, 255))
        cv2.circle(other, (x + 8, y + 8), 6, (c, 255 - c, (c * 3) % 255), -1)

def to_url(img):
    ok, buf = cv2.imencode('.jpg', img)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.tobytes()).decode('ascii')

print(json.dumps({"before": to_url(before), "after": to_url(after), "other": to_url(other)}))
`;
  const out = execFileSync("python", ["-c", pyCode], { encoding: "utf8" });
  return JSON.parse(out);
}

test("MinHeap priority queue maintains earliest deadline at root (O(log n))", () => {
  const heap = new MinHeap((a, b) => a.deadline - b.deadline);
  heap.insert({ id: "R-3", deadline: 300 });
  heap.insert({ id: "R-1", deadline: 100 });
  heap.insert({ id: "R-4", deadline: 400 });
  heap.insert({ id: "R-2", deadline: 200 });

  assert.equal(heap.size(), 4);
  assert.equal(heap.peek().id, "R-1");
  assert.deepEqual(
    [heap.extractMin().id, heap.extractMin().id, heap.extractMin().id, heap.extractMin().id],
    ["R-1", "R-2", "R-3", "R-4"]
  );
  assert.equal(heap.isEmpty(), true);
});

test("Haversine formula computes great-circle distance and incorporates GPS accuracy", () => {
  // Two points ~28m apart near Rajiv Chowk, Delhi
  const near = haversineDistanceMeters(28.6315, 77.2167, 28.63175, 77.2167);
  assert.ok(near > 20 && near < 40, `Expected ~28m, got ${near}m`);

  // Delhi to Bengaluru (~1740 km)
  const far = haversineDistanceMeters(28.6315, 77.2167, 12.9716, 77.6413);
  assert.ok(far > 1700000 && far < 1780000, `Expected ~1740km, got ${far}m`);

  const geoOk = evaluateGpsProximity(
    { latitude: 28.6315, longitude: 77.2167, gpsAccuracy: 20 },
    { latitude: 28.63175, longitude: 77.2167, gpsAccuracy: 20 }
  );
  assert.equal(geoOk.available, true);
  assert.equal(geoOk.withinTolerance, true);
  assert.equal(geoOk.allowedRadiusMeters, 170);

  const geoFail = evaluateGpsProximity(
    { latitude: 28.6315, longitude: 77.2167, gpsAccuracy: 10 },
    { latitude: 28.6600, longitude: 77.2167, gpsAccuracy: 10 }
  );
  assert.equal(geoFail.available, true);
  assert.equal(geoFail.withinTolerance, false);
});

test("Duplicate complaint detection flags matching nearby reports within time window", () => {
  const existing = [
    {
      id: "CC-2041",
      title: "Large pothole near metro gate",
      category: "pothole",
      location: "Rajiv Chowk Metro Gate 4",
      latitude: 28.6315,
      longitude: 77.2167,
      status: "Assigned",
      createdAt: Date.now() - 3600000
    }
  ];

  const dup = findPotentialDuplicate(
    {
      id: "CC-3099",
      title: "Large pothole near metro gate",
      category: "pothole",
      location: "Rajiv Chowk Metro Gate 4",
      latitude: 28.6316,
      longitude: 77.2168,
      createdAt: Date.now()
    },
    existing
  );
  assert.ok(dup);
  assert.equal(dup.duplicateOfId, "CC-2041");
  assert.equal(dup.similarity, 100);
});

test("Agentic pipeline verifies, routes via HashMap, and records full agent trail", async () => {
  const { status, data } = await postJson("/api/agent/process-report", {
    id: "CC-TEST-1",
    title: "Garbage pile overflowing near park gate",
    category: "garbage",
    city: "Delhi",
    ward: "Ward 12",
    location: "Sector 12 Park Gate",
    severity: "High",
    image: "data:image/jpeg;base64,validtestimagepayload12345"
  });

  assert.equal(status, 200);
  assert.equal(data.approved, true);
  assert.equal(data.status, "Assigned");
  assert.equal(data.routing.department, "Municipal Sanitation Dept");
  assert.equal(data.routing.priority, "urgent");
  assert.equal(data.agentTrail.length, 3);
  assert.deepEqual(
    data.agentTrail.map((a) => a.agent),
    ["CitizenAssistantAgent", "VerificationAgent", "RoutingAgent"]
  );
});

test("Resolution Agent runs Haversine GPS + OpenCV ORB/RANSAC Homography checks", async () => {
  const images = generateCvTestImages();

  // 1. Valid resolution: same scene with garbage removed + nearby GPS
  const validRes = await postJson("/api/agent/verify-resolution", {
    original: {
      id: "CC-CV-1",
      category: "garbage",
      location: "Lajpat Nagar Market",
      latitude: 28.5662,
      longitude: 77.2430,
      gpsAccuracy: 15,
      image: images.before
    },
    completion: {
      category: "garbage",
      location: "Lajpat Nagar Market",
      latitude: 28.5663,
      longitude: 77.2431,
      gpsAccuracy: 15,
      note: "Garbage cleared and street cleaned thoroughly",
      sameLocation: true,
      image: images.after
    }
  });

  assert.equal(validRes.status, 200);
  assert.equal(validRes.data.approved, true);
  assert.equal(validRes.data.status, "Resolved");
  assert.equal(validRes.data.geoVerification.withinTolerance, true);
  assert.equal(validRes.data.cvVerification.available, true);
  assert.equal(validRes.data.cvVerification.homographyFound, true);
  assert.equal(validRes.data.cvVerification.sameScene, true);
  assert.equal(validRes.data.cvVerification.identicalImage, false);

  // 2. Identical re-upload must be rejected even with matching GPS
  const identicalRes = await postJson("/api/agent/verify-resolution", {
    original: {
      id: "CC-CV-2",
      category: "garbage",
      location: "Lajpat Nagar Market",
      latitude: 28.5662,
      longitude: 77.2430,
      image: images.before
    },
    completion: {
      category: "garbage",
      location: "Lajpat Nagar Market",
      latitude: 28.5662,
      longitude: 77.2430,
      note: "Garbage cleared",
      sameLocation: true,
      image: images.before
    }
  });

  assert.equal(identicalRes.status, 200);
  assert.equal(identicalRes.data.approved, false);
  assert.equal(identicalRes.data.status, "Needs Review");
  assert.equal(identicalRes.data.cvVerification.identicalImage, true);

  // 3. Far-away GPS (> 5 km) must fail Haversine location check
  const farGpsRes = await postJson("/api/agent/verify-resolution", {
    original: {
      id: "CC-CV-3",
      category: "garbage",
      location: "Lajpat Nagar Market",
      latitude: 28.5662,
      longitude: 77.2430,
      image: images.before
    },
    completion: {
      category: "garbage",
      location: "Lajpat Nagar Market",
      latitude: 28.6300,
      longitude: 77.2200,
      note: "Garbage cleared and removed",
      sameLocation: true,
      image: images.after
    }
  });

  assert.equal(farGpsRes.status, 200);
  assert.equal(farGpsRes.data.approved, false);
  assert.equal(farGpsRes.data.geoVerification.withinTolerance, false);
  assert.ok(farGpsRes.data.geoVerification.distanceMeters > 5000);
});

test("Follow-Up Agent orders active reports via Min-Heap and escalates overdue cases", async () => {
  const now = Date.now();
  const hr = 60 * 60 * 1000;

  const { status, data } = await postJson("/api/agent/follow-up", {
    reports: [
      { id: "CC-OK", title: "Fresh low issue", severity: "Low", status: "Assigned", createdAt: now - 5 * hr, updatedAt: now - 5 * hr, assignedTo: "PWD" },
      { id: "CC-REMIND", title: "Overdue high issue", severity: "High", status: "Assigned", createdAt: now - 30 * hr, updatedAt: now - 30 * hr, assignedTo: "PWD" },
      { id: "CC-ESC", title: "Critical stale high issue", severity: "High", status: "Assigned", createdAt: now - 60 * hr, updatedAt: now - 60 * hr, assignedTo: "Sanitation" }
    ]
  });

  assert.equal(status, 200);
  assert.equal(data.processed, 3);
  assert.equal(data.escalatedCount, 1);
  assert.equal(data.reminderCount, 1);
  assert.equal(data.waitingCount, 1);
  // Min-heap must output earliest deadline first: CC-ESC -> CC-REMIND -> CC-OK
  assert.deepEqual(
    data.results.map((r) => r.reportId),
    ["CC-ESC", "CC-REMIND", "CC-OK"]
  );
  assert.equal(data.results[0].action, "escalate_to_admin");
  assert.equal(data.results[1].action, "send_reminder");
  assert.equal(data.results[2].action, "wait");
});

test("Routing Agent allocates by department + Haversine geofence to registered authorities", async () => {
  const registeredAuthorities = [
    {
      id: "auth-djb",
      name: "Delhi Jal Board — Shahdara",
      email: "djb.shahdara@civicchain.in",
      department: "water",
      city: "Delhi",
      ward: "Ward 11",
      jurisdiction: "Shahdara, East Delhi",
      latitude: 28.6731,
      longitude: 77.2891,
      serviceRadiusKm: 10
    },
    {
      id: "auth-pwd-mumbai",
      name: "BMC PWD — Bandra",
      email: "pwd.bandra@civicchain.in",
      department: "pothole",
      city: "Mumbai",
      ward: "Ward 14",
      jurisdiction: "Bandra West",
      latitude: 19.0544,
      longitude: 72.8311,
      serviceRadiusKm: 10
    }
  ];

  // Water leak near Shahdara -> routes directly to Delhi Jal Board
  const djbRes = await postJson("/api/agent/process-report", {
    id: "CC-GEO-1",
    title: "Water pipeline leak near Shahdara road",
    category: "water",
    city: "Delhi",
    ward: "Ward 11",
    location: "Shahdara Main Road",
    latitude: 28.6740,
    longitude: 77.2900,
    severity: "High",
    image: "data:image/jpeg;base64,validtestimagepayload12345",
    registeredAuthorities
  });
  assert.equal(djbRes.status, 200);
  assert.equal(djbRes.data.assignedTo, "Delhi Jal Board — Shahdara");
  assert.equal(djbRes.data.assignedAuthorityEmail, "djb.shahdara@civicchain.in");
  assert.ok(djbRes.data.routing.distanceKm < 1);

  // Pothole in Shahdara -> must NOT go to Delhi Jal Board (wrong dept) or Mumbai PWD (outside radius)
  const potholeRes = await postJson("/api/agent/process-report", {
    id: "CC-GEO-2",
    title: "Deep pothole near Shahdara metro",
    category: "pothole",
    city: "Delhi",
    ward: "Ward 11",
    location: "Shahdara Metro Road",
    latitude: 28.6740,
    longitude: 77.2900,
    severity: "Medium",
    image: "data:image/jpeg;base64,validtestimagepayload12345",
    registeredAuthorities
  });
  assert.equal(potholeRes.status, 200);
  assert.notEqual(potholeRes.data.assignedTo, "Delhi Jal Board — Shahdara");
  assert.notEqual(potholeRes.data.assignedTo, "BMC PWD — Bandra");
});

test("Admin Insights Agent aggregates distributions, hotspots, and recommendations", async () => {
  const { status, data } = await postJson("/api/agent/insights", {
    reports: [
      { id: "1", category: "pothole", city: "Delhi", ward: "Ward 11", location: "Rajiv Chowk", severity: "High", status: "Assigned", confidence: 92, reward: 34 },
      { id: "2", category: "pothole", city: "Delhi", ward: "Ward 11", location: "Rajiv Chowk", severity: "Medium", status: "Resolved", confidence: 90, reward: 28 },
      { id: "3", category: "garbage", city: "Delhi", ward: "Ward 09", location: "Lajpat Nagar", severity: "Low", status: "Assigned", confidence: 88, reward: 18 }
    ]
  });

  assert.equal(status, 200);
  assert.equal(data.totalReports, 3);
  assert.equal(data.resolutionRate, 33);
  assert.equal(data.hotspots[0].location, "Rajiv Chowk");
  assert.equal(data.hotspots[0].count, 2);
  assert.ok(data.recommendations.length >= 2);
});
