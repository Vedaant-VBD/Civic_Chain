/**
 * Core DSA & Geospatial Algorithms for CivicChain
 *
 * Implements:
 * - MinHeap (Binary Priority Queue) for SLA deadline scheduling (O(log n) insert/extract, O(1) peek)
 * - Haversine great-circle distance calculation (O(1)) with urban GPS accuracy tolerance
 * - HashSet-backed token scoring for O(n) average keyword matching
 * - Duplicate complaint detection using normalized text hashing + Jaccard similarity + Haversine proximity
 */

import crypto from "crypto";

const EARTH_RADIUS_METERS = 6371000;

/**
 * Normalize text to lowercase trimmed form.
 */
export function normalizeText(text) {
  return (text || "").toLowerCase().trim();
}

/**
 * Tokenize normalized text into alphanumeric words.
 */
export function tokenize(text) {
  const cleaned = normalizeText(text).replace(/[^a-z0-9\s]/g, " ");
  return cleaned.split(/\s+/).filter(Boolean);
}

/**
 * Score text against a Set of keywords using O(n) HashSet token lookup
 * with substring fallback for compound words (e.g., "streetlights", "potholes").
 */
export function scoreTextWithSet(text, keywordSet, keywordList) {
  const normalized = normalizeText(text);
  if (!normalized) return 0;

  const matched = new Set();
  const tokens = tokenize(normalized);

  // O(n) exact token lookup against HashSet
  for (const token of tokens) {
    if (keywordSet.has(token)) {
      matched.add(token);
    }
  }

  // Fallback check for plural/compound substring matches not yet matched
  for (const kw of keywordList) {
    if (!matched.has(kw) && normalized.includes(kw)) {
      matched.add(kw);
    }
  }

  return matched.size;
}

/**
 * Haversine Formula — calculates great-circle distance in meters between two GPS coordinates.
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
export function haversineDistanceMeters(lat1, lon1, lat2, lon2) {
  const values = [lat1, lon1, lat2, lon2].map(Number);
  if (values.some((v) => !Number.isFinite(v))) return null;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const phi1 = toRad(values[0]);
  const phi2 = toRad(values[2]);
  const deltaPhi = toRad(values[2] - values[0]);
  const deltaLambda = toRad(values[3] - values[1]);

  const sinDPhi = Math.sin(deltaPhi / 2);
  const sinDLambda = Math.sin(deltaLambda / 2);

  const a =
    sinDPhi * sinDPhi +
    Math.cos(phi1) * Math.cos(phi2) * sinDLambda * sinDLambda;

  const c = 2 * Math.asin(Math.min(1, Math.sqrt(a)));
  return Math.round(EARTH_RADIUS_METERS * c * 10) / 10;
}

/**
 * Evaluate whether two GPS points are consistent, incorporating device GPS accuracy.
 * Urban canyons degrade GPS accuracy, so we add a bounded accuracy buffer to the base threshold.
 */
export function evaluateGpsProximity(original = {}, completion = {}, baseThresholdMeters = 150) {
  const hasOrigGps =
    Number.isFinite(Number(original.latitude)) &&
    Number.isFinite(Number(original.longitude)) &&
    original.latitude !== null &&
    original.longitude !== null &&
    original.latitude !== "" &&
    original.longitude !== "";

  const hasCompGps =
    Number.isFinite(Number(completion.latitude)) &&
    Number.isFinite(Number(completion.longitude)) &&
    completion.latitude !== null &&
    completion.longitude !== null &&
    completion.latitude !== "" &&
    completion.longitude !== "";

  if (!hasOrigGps || !hasCompGps) {
    return { available: false, distanceMeters: null, allowedRadiusMeters: baseThresholdMeters, withinTolerance: null };
  }

  const distanceMeters = haversineDistanceMeters(
    original.latitude,
    original.longitude,
    completion.latitude,
    completion.longitude
  );

  const origAcc = Math.max(0, Number(original.gpsAccuracy) || 0);
  const compAcc = Math.max(0, Number(completion.gpsAccuracy) || 0);
  const accuracyBuffer = Math.min(200, Math.round((origAcc + compAcc) / 2));
  const allowedRadiusMeters = baseThresholdMeters + accuracyBuffer;

  return {
    available: true,
    distanceMeters,
    allowedRadiusMeters,
    withinTolerance: distanceMeters <= allowedRadiusMeters
  };
}

/**
 * Binary Min-Heap (Priority Queue)
 * Used for scheduling complaint SLA follow-ups and escalations by earliest deadline.
 *
 * Complexities:
 * - insert:     O(log n)
 * - extractMin: O(log n)
 * - peek:       O(1)
 * - size:       O(1)
 */
export class MinHeap {
  constructor(compareFn = (a, b) => a - b) {
    this.heap = [];
    this.compare = compareFn;
  }

  size() {
    return this.heap.length;
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  peek() {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  insert(value) {
    this.heap.push(value);
    this._bubbleUp(this.heap.length - 1);
  }

  extractMin() {
    if (this.heap.length === 0) return null;
    if (this.heap.length === 1) return this.heap.pop();

    const min = this.heap[0];
    this.heap[0] = this.heap.pop();
    this._sinkDown(0);
    return min;
  }

  _bubbleUp(index) {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.heap[index], this.heap[parent]) < 0) {
        [this.heap[index], this.heap[parent]] = [this.heap[parent], this.heap[index]];
        index = parent;
      } else {
        break;
      }
    }
  }

  _sinkDown(index) {
    const length = this.heap.length;
    while (true) {
      const left = 2 * index + 1;
      const right = 2 * index + 2;
      let smallest = index;

      if (left < length && this.compare(this.heap[left], this.heap[smallest]) < 0) {
        smallest = left;
      }
      if (right < length && this.compare(this.heap[right], this.heap[smallest]) < 0) {
        smallest = right;
      }
      if (smallest !== index) {
        [this.heap[index], this.heap[smallest]] = [this.heap[smallest], this.heap[index]];
        index = smallest;
      } else {
        break;
      }
    }
  }
}

/**
 * Compute deterministic SHA-256 signature for normalized complaint text + category.
 */
export function computeReportSignature(title, category) {
  const canonical = `${normalizeText(category)}::${tokenize(title).sort().join(" ")}`;
  return crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 16);
}

/**
 * Compute Jaccard similarity between two token sets.
 */
export function jaccardSimilarity(tokensA, tokensB) {
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  if (setA.size === 0 && setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Detect potential duplicate complaints using:
 * 1. Same category
 * 2. Within a configurable time window (default 24 hours)
 * 3. Text hash match or Jaccard similarity >= 0.6
 * 4. Location proximity (Haversine <= 150m when GPS available, or matching location text)
 */
export function findPotentialDuplicate(report, existingReports = [], windowHours = 24) {
  if (!report || !Array.isArray(existingReports) || existingReports.length === 0) {
    return null;
  }

  const targetCat = normalizeText(report.category);
  const targetTokens = tokenize(report.title);
  const targetSig = computeReportSignature(report.title, report.category);
  const targetLoc = normalizeText(report.location);
  const now = report.createdAt ? new Date(report.createdAt).getTime() : Date.now();
  const maxAgeMs = windowHours * 60 * 60 * 1000;

  for (const existing of existingReports) {
    if (!existing || existing.id === report.id) continue;
    if (existing.status === "Declined" || existing.status === "Resolved") continue;
    if (normalizeText(existing.category) !== targetCat) continue;

    const existingCreated = existing.createdAt ? new Date(existing.createdAt).getTime() : now;
    if (Math.abs(now - existingCreated) > maxAgeMs) continue;

    const existingSig = computeReportSignature(existing.title, existing.category);
    const similarity = existingSig === targetSig ? 1 : jaccardSimilarity(targetTokens, tokenize(existing.title));
    if (similarity < 0.6) continue;

    const gps = evaluateGpsProximity(report, existing, 150);
    const locA = targetLoc;
    const locB = normalizeText(existing.location);
    const textLocMatch = Boolean(locA && locB && (locA.includes(locB) || locB.includes(locA)));

    if (gps.withinTolerance === true || (!gps.available && textLocMatch)) {
      return {
        duplicateOfId: existing.id,
        duplicateTitle: existing.title,
        similarity: Math.round(similarity * 100),
        distanceMeters: gps.distanceMeters,
        signature: targetSig
      };
    }
  }

  return null;
}
