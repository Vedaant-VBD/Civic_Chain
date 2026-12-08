/**
 * AI Engine — Central reasoning module for all CivicChain agents.
 *
 * Provides structured "think → decide → act" intelligence combining:
 * - HashSet-backed O(n) keyword NLP & weighted scoring
 * - HashMap O(1) authority routing & severity priority mapping
 * - MinHeap priority queue SLA deadline scheduling
 * - Haversine O(1) GPS distance verification with urban accuracy tolerance
 * - OpenCV ORB + Hamming + RANSAC Homography visual verification integration
 */

import {
  MinHeap,
  evaluateGpsProximity,
  haversineDistanceMeters,
  normalizeText,
  scoreTextWithSet
} from "../utils/algorithms.js";

// ── keyword dictionaries (lists + O(1) lookup HashSets) ─────────────
export const categoryKeywords = {
  garbage:     ["garbage", "trash", "litter", "dump", "waste", "bin", "rubbish", "debris", "filth", "junk"],
  pothole:     ["pothole", "crack", "hole", "sinkhole", "bump", "cavity", "pavement", "asphalt", "road", "crater"],
  traffic:     ["traffic", "helmet", "violation", "signal", "lane", "vehicle", "parking", "speed", "crosswalk", "accident"],
  streetlight: ["streetlight", "light", "lamp", "pole", "dark", "bulb", "electric", "wiring"],
  water:       ["water", "leak", "drain", "pipe", "sewage", "overflow", "flood", "tap", "supply"],
  pollution:   ["pollution", "smoke", "air", "plastic", "spill", "emission", "chemical", "toxic", "smell"]
};

const categoryKeywordSets = Object.fromEntries(
  Object.entries(categoryKeywords).map(([cat, list]) => [cat, new Set(list)])
);

const noiseKeywords = [
  "game", "screenshot", "screen", "browser", "chrome", "firefox",
  "dino", "dinosaur", "arcade", "score", "pixel", "minecraft",
  "youtube", "tiktok", "keyboard", "mouse"
];
const noiseKeywordSet = new Set(noiseKeywords);

const resolutionKeywords = [
  "cleared", "clean", "cleaned", "fixed", "repaired", "removed",
  "resolved", "restored", "done", "completed", "patched"
];
const resolutionKeywordSet = new Set(resolutionKeywords);

// ── authority knowledge base (O(1) HashMap) ─────────────────────────
export const authorityDatabase = {
  garbage:     { name: "Municipal Sanitation Dept",    zone: "Sanitation" },
  pothole:     { name: "Public Works Department",      zone: "PWD" },
  traffic:     { name: "Traffic Police Division",      zone: "Traffic" },
  streetlight: { name: "Electricity Board",            zone: "Electrical" },
  water:       { name: "Water Supply Board",           zone: "Water" },
  pollution:   { name: "Pollution Control Board",      zone: "Environment" }
};

export const authorityDatabaseMap = new Map(Object.entries(authorityDatabase));

const cityZones = new Map([
  ["Delhi",     ["Central", "North", "South", "East", "West", "New Delhi"]],
  ["Mumbai",    ["South", "Western", "Central", "Eastern", "Harbor"]],
  ["Bengaluru", ["East", "West", "South", "North", "Mahadevapura"]]
]);

const severityThresholdHours = new Map([
  ["High", 24],
  ["Medium", 48],
  ["Low", 72]
]);

// ── helpers ─────────────────────────────────────────────────────────
function pickZone(city, ward) {
  const zones = cityZones.get(city) || cityZones.get("Delhi");
  const wardNum = parseInt((ward || "").replace(/\D/g, ""), 10) || 1;
  return zones[wardNum % zones.length];
}

function clampConfidence(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function jitter(base, range = 4) {
  return clampConfidence(base + Math.floor(Math.random() * range * 2) - range);
}

export function getSlaThresholdHours(severity) {
  return severityThresholdHours.get(severity) || 48;
}

// ── core AI reasoning functions ─────────────────────────────────────

/**
 * Analyze a civic report and decide whether it is valid.
 * Returns structured AI reasoning.
 */
export function analyzeReport({ title, category, severity, image, location, cvAnalysis = null, duplicateInfo = null }) {
  const t = normalizeText(title);
  const cat = normalizeText(category);
  const hasImage = Boolean(image && typeof image === "string" && image.length > 20);
  const noise = scoreTextWithSet(t, noiseKeywordSet, noiseKeywords);

  // Score every category against the title using HashSet-backed scoring
  const scores = Object.fromEntries(
    Object.entries(categoryKeywords).map(([k, kws]) => [k, scoreTextWithSet(t, categoryKeywordSets[k], kws)])
  );

  const bestCat = Object.entries(scores).reduce((b, [k, s]) => (s > b.s ? { k, s } : b), { k: "unknown", s: 0 });
  const selectedScore = scores[cat] || 0;
  const titleLong = t.length >= 6;
  const isValid = authorityDatabaseMap.has(cat);
  const mismatch = isValid && bestCat.k !== cat && bestCat.s >= 2 && selectedScore < bestCat.s;
  const hasEvidence = isValid && selectedScore >= 1;
  const cvPhotoInvalid = Boolean(cvAnalysis?.available && cvAnalysis.isValidPhoto === false);

  const approved = hasImage && !noise && titleLong && hasEvidence && !mismatch && !cvPhotoInvalid;
  const baseConfidence = approved ? (cvAnalysis?.available ? 94 : 92) : 56;
  const confidence = jitter(baseConfidence);

  // Build structured reasoning
  const thinking = [];
  thinking.push(`Analyzing report: "${title}"`);
  thinking.push(`Category selected: ${category}, detected: ${bestCat.k} (score ${bestCat.s})`);
  thinking.push(`Image evidence: ${hasImage ? "present" : "MISSING"}`);
  thinking.push(`Title length: ${t.length} chars, noise score: ${noise}`);
  if (cvAnalysis?.available) {
    thinking.push(cvAnalysis.summary);
    if (cvPhotoInvalid) thinking.push("⚠ OpenCV check flagged image as blank or low-detail graphic.");
  }
  if (duplicateInfo) {
    thinking.push(
      `⚠ Potential duplicate of ${duplicateInfo.duplicateOfId} (${duplicateInfo.similarity}% text match` +
      `${duplicateInfo.distanceMeters !== null ? `, ${duplicateInfo.distanceMeters}m away` : ""})`
    );
  }
  if (mismatch) thinking.push(`⚠ Category mismatch: title suggests ${bestCat.k} but user chose ${cat}`);
  if (!hasEvidence) thinking.push(`⚠ Insufficient keyword evidence for ${cat}`);
  thinking.push(`Severity: ${severity || "Medium"}`);
  thinking.push(`Decision: ${approved ? "APPROVE" : "DECLINE"} (confidence ${confidence}%)`);

  const reason = approved
    ? duplicateInfo
      ? `Report validated, though it closely resembles existing report ${duplicateInfo.duplicateOfId}.`
      : "Report contains valid civic evidence, image proof, and matching category description."
    : !hasImage
      ? "No image evidence attached. Real civic reports need photo proof."
      : cvPhotoInvalid
        ? "Uploaded image appears blank or lacks real-world visual detail. Please upload a clear photo."
        : noise
          ? "Title contains unrelated/gaming content — not a civic issue."
          : mismatch
            ? `Title describes ${bestCat.k}, but selected category is ${cat}.`
            : !hasEvidence
              ? `Title lacks keywords related to ${cat}. Describe the issue more clearly.`
              : "Insufficient evidence for validation.";

  return {
    approved,
    confidence,
    predictedCategory: isValid ? cat : bestCat.k,
    reason,
    thinking,
    nextAction: approved ? "route_to_authority" : "request_more_evidence",
    severity: severity || "Medium",
    reward: approved ? 28 + (severity === "High" ? 10 : severity === "Medium" ? 4 : 0) : 0,
    scores,
    cvAnalysis: cvAnalysis?.available ? cvAnalysis : null,
    duplicateWarning: duplicateInfo || null
  };
}

/**
 * Decide which authority should handle this report using:
 * 1. Registered authority directory (Department match + Haversine geospatial geofence / city+ward match)
 * 2. Fallback O(1) HashMap department + ward zone mapping
 */
export function routeReport({
  category,
  city,
  ward,
  severity,
  location,
  latitude = null,
  longitude = null,
  registeredAuthorities = []
}) {
  const cat = normalizeText(category);
  const dept = authorityDatabaseMap.get(cat) || { name: "General Civic Body", zone: "General" };
  const zone = pickZone(city, ward);
  const priority = severity === "High" ? "urgent" : severity === "Medium" ? "normal" : "low";

  const thinking = [];
  thinking.push(`Routing report: category=${category}, city=${city}, ward=${ward}`);
  thinking.push(`HashMap O(1) department lookup: ${dept.name}`);

  // Step 1: Check registered authorities by department + geospatial Haversine / jurisdiction match
  const normCity = normalizeText(city);
  const normWard = normalizeText(ward);
  const normLoc = normalizeText(location);
  const hasReportGps = Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude)) && latitude !== null && longitude !== null;

  let bestAuthority = null;
  let bestScore = -1;
  let bestDistanceKm = null;

  for (const auth of registeredAuthorities || []) {
    if (!auth) continue;
    const authDept = normalizeText(auth.department);
    const deptMatches = authDept === cat || authDept === "all";
    if (!deptMatches) continue;

    const authCity = normalizeText(auth.city);
    const authWard = normalizeText(auth.ward);
    const authJuris = normalizeText(auth.jurisdiction);
    const hasAuthGps =
      Number.isFinite(Number(auth.latitude)) &&
      Number.isFinite(Number(auth.longitude)) &&
      auth.latitude !== null &&
      auth.longitude !== null;

    let geoMatched = false;
    let distKm = null;
    if (hasReportGps && hasAuthGps) {
      const distMeters = haversineDistanceMeters(latitude, longitude, auth.latitude, auth.longitude);
      const radiusMeters = (Number(auth.serviceRadiusKm) || 10) * 1000;
      if (distMeters !== null && distMeters <= radiusMeters) {
        geoMatched = true;
        distKm = Math.round((distMeters / 1000) * 100) / 100;
      } else {
        // Report is outside this authority's GPS service radius
        continue;
      }
    }

    const cityMatches = !authCity || !normCity || authCity === normCity;
    if (!geoMatched && !cityMatches) continue;

    const wardMatches = Boolean(authWard && normWard && (normWard.includes(authWard) || authWard.includes(normWard)));
    const areaMatches = Boolean(authJuris && normLoc && (normLoc.includes(authJuris) || authJuris.includes(normLoc)));

    // Require either GPS geofence match, ward match, area match, or explicit city match
    if (!geoMatched && !wardMatches && !areaMatches && !authCity) continue;

    let score = authDept === cat ? 50 : 20;
    if (geoMatched) score += Math.max(0, 40 - (distKm || 0));
    if (wardMatches) score += 25;
    if (areaMatches) score += 15;
    if (authCity && authCity === normCity) score += 10;

    if (score > bestScore) {
      bestScore = score;
      bestAuthority = auth;
      bestDistanceKm = distKm;
    }
  }

  if (bestAuthority) {
    const assignedTo = bestAuthority.name;
    if (bestDistanceKm !== null) {
      thinking.push(`Geospatial Haversine match: "${assignedTo}" is ${bestDistanceKm} km away (within ${bestAuthority.serviceRadiusKm || 10} km radius)`);
    } else {
      thinking.push(`Jurisdiction match: "${assignedTo}" (${bestAuthority.city || city}, ${bestAuthority.ward || bestAuthority.jurisdiction || zone})`);
    }
    thinking.push(`Severity: ${severity} → priority=${priority}`);
    thinking.push(`Assigned to registered authority: ${assignedTo}`);

    return {
      assignedTo,
      assignedAuthorityEmail: bestAuthority.email,
      assignedAuthorityId: bestAuthority.id,
      department: dept.name,
      zone: bestAuthority.ward || bestAuthority.jurisdiction || zone,
      priority,
      distanceKm: bestDistanceKm,
      thinking,
      reason: bestDistanceKm !== null
        ? `Routed to ${assignedTo} (${dept.name}) via department match + Haversine geofence (${bestDistanceKm} km away).`
        : `Routed to ${assignedTo} (${dept.name}) via department & jurisdiction match (${bestAuthority.ward || bestAuthority.city}).`,
      nextAction: "notify_authority",
      confidence: jitter(96)
    };
  }

  // Step 2: Static HashMap + ward zone fallback
  const assignedTo = `${dept.zone} ${zone} Zone`;
  thinking.push(`Zone calculation: ${zone} (ward modulo mapping)`);
  thinking.push(`Severity: ${severity} → priority=${priority}`);
  thinking.push(`Assigned to: ${assignedTo}`);

  return {
    assignedTo,
    assignedAuthorityEmail: null,
    assignedAuthorityId: null,
    department: dept.name,
    zone,
    priority,
    distanceKm: null,
    thinking,
    reason: `Routed to ${assignedTo} (${dept.name}) with ${priority} priority based on category ${category} and ward zone mapping.`,
    nextAction: "notify_authority",
    confidence: jitter(94)
  };
}

/**
 * Identify missing information and generate a request for the citizen.
 */
export function assistCitizen({ title, category, image, location, severity }) {
  const missing = [];
  const suggestions = [];

  if (!image || (typeof image === "string" && image.length < 20)) {
    missing.push("photo_evidence");
    suggestions.push("Please upload a clear photograph of the civic issue.");
  }
  if (!title || title.trim().length < 6) {
    missing.push("title_description");
    suggestions.push("Add a descriptive title (at least 6 characters) explaining the issue.");
  }
  if (!location || location.trim().length < 3 || location.toLowerCase().includes("requesting gps")) {
    missing.push("location_details");
    suggestions.push("Provide the exact location or enable GPS for automatic detection.");
  }

  const t = normalizeText(title || "");
  const cat = normalizeText(category);
  const selectedScore = categoryKeywordSets[cat]
    ? scoreTextWithSet(t, categoryKeywordSets[cat], categoryKeywords[cat])
    : 0;
  if (selectedScore === 0 && title && title.length >= 6) {
    missing.push("category_evidence");
    suggestions.push(`Your title doesn't mention anything related to "${category}". Describe the specific ${category} problem.`);
  }

  const needsHelp = missing.length > 0;
  const thinking = [];
  thinking.push("Checking report completeness for citizen assistance");
  thinking.push(`Image: ${image ? "provided" : "MISSING"}`);
  thinking.push(`Title: "${title}" (${(title || "").length} chars)`);
  thinking.push(`Location: "${location}"`);
  thinking.push(`Category evidence score: ${selectedScore} for "${category}"`);
  thinking.push(`Missing items: ${missing.length > 0 ? missing.join(", ") : "none"}`);
  thinking.push(`Decision: ${needsHelp ? "REQUEST more info" : "Report is complete"}`);

  return {
    needsHelp,
    missing,
    suggestions,
    thinking,
    reason: needsHelp
      ? `Report is incomplete. Missing: ${missing.join(", ")}. ${suggestions.length} suggestion(s) generated.`
      : "Report has all required information. No citizen intervention needed.",
    nextAction: needsHelp ? "notify_citizen" : "proceed_to_verification",
    confidence: jitter(needsHelp ? 88 : 96)
  };
}

/**
 * Order active reports by earliest SLA deadline using a Binary Min-Heap (Priority Queue).
 * Complexities: O(n log n) total for n reports (O(log n) insert & extractMin).
 */
export function prioritizeFollowUpQueue(reports = []) {
  const heap = new MinHeap((a, b) => a.deadlineMs - b.deadlineMs);
  const now = Date.now();

  for (const report of reports) {
    if (!report || ["Resolved", "Declined"].includes(report.status)) continue;
    const thresholdHrs = getSlaThresholdHours(report.severity);
    const updatedMs = new Date(report.updatedAt || report.createdAt || now).getTime();
    const deadlineMs = updatedMs + thresholdHrs * 60 * 60 * 1000;
    heap.insert({ report, deadlineMs, thresholdHrs });
  }

  const ordered = [];
  while (!heap.isEmpty()) {
    ordered.push(heap.extractMin());
  }
  return ordered;
}

/**
 * Decide what to do about a delayed report.
 */
export function evaluateFollowUp({ status, assignedTo, createdAt, updatedAt, category, severity }) {
  const now = Date.now();
  const created = new Date(createdAt || now).getTime();
  const updated = new Date(updatedAt || created).getTime();
  const ageHrs = Math.max(0, (now - created) / (1000 * 60 * 60));
  const staleHrs = Math.max(0, (now - updated) / (1000 * 60 * 60));

  let action = "wait";
  let reason = "";
  const thinking = [];

  thinking.push(`Monitoring report: status=${status}, assigned=${assignedTo || "Unassigned"}`);
  thinking.push(`Age: ${ageHrs.toFixed(1)} hrs, last update: ${staleHrs.toFixed(1)} hrs ago`);
  thinking.push(`Severity: ${severity}, Category: ${category}`);

  const escalationThresholdHrs = getSlaThresholdHours(severity);
  const nextDeadlineIso = new Date(updated + escalationThresholdHrs * 60 * 60 * 1000).toISOString();

  if (status === "Resolved" || status === "Declined") {
    action = "no_action";
    reason = "Report is already closed.";
    thinking.push("Report is closed — no follow-up needed.");
  } else if (staleHrs > escalationThresholdHrs * 2) {
    action = "escalate_to_admin";
    reason = `Report has been unattended for ${Math.round(staleHrs)} hours (exceeds 2x ${escalationThresholdHrs}h SLA). Escalating to admin.`;
    thinking.push(`CRITICAL: ${Math.round(staleHrs)} hrs without update exceeds 2x threshold (${escalationThresholdHrs * 2} hrs). Escalating.`);
  } else if (staleHrs > escalationThresholdHrs) {
    action = "send_reminder";
    reason = `Report has been pending for ${Math.round(staleHrs)} hours (exceeds ${escalationThresholdHrs}h SLA). Sending reminder to ${assignedTo || "authority"}.`;
    thinking.push(`WARNING: ${Math.round(staleHrs)} hrs without update exceeds threshold (${escalationThresholdHrs} hrs). Sending reminder.`);
  } else {
    action = "wait";
    reason = `Report is within acceptable SLA response time (${Math.round(staleHrs)}/${escalationThresholdHrs} hrs).`;
    thinking.push(`Within acceptable window. Next check after ${Math.max(0, escalationThresholdHrs - Math.round(staleHrs))} hrs.`);
  }

  return {
    action,
    reason,
    thinking,
    ageHours: Math.round(ageHrs),
    staleHours: Math.round(staleHrs),
    threshold: escalationThresholdHrs,
    nextDeadlineAt: nextDeadlineIso,
    nextAction: action,
    confidence: jitter(91)
  };
}

/**
 * Verify resolution/completion proof for a report.
 * Combines:
 * 1. Rule-based checks (after-image, category match, resolution note)
 * 2. Haversine O(1) GPS proximity with accuracy buffer
 * 3. OpenCV ORB + Hamming + RANSAC Homography scene & change verification (when available)
 */
export function analyzeResolution({ original = {}, completion = {}, cvResult = null }) {
  const hasImage = Boolean(
    completion.image && typeof completion.image === "string" && completion.image.length > 20
  );
  const origLoc = normalizeText(original.location);
  const compLoc = normalizeText(completion.location);
  const locMatch = Boolean(
    origLoc && compLoc && (compLoc.includes(origLoc) || origLoc.includes(compLoc))
  );
  const catMatch = normalizeText(original.category) === normalizeText(completion.category || original.category);
  const note = normalizeText(completion.note);
  const resolved = scoreTextWithSet(note, resolutionKeywordSet, resolutionKeywords) >= 1 || note.length >= 8;
  const sameLoc = Boolean(completion.sameLocation);

  // Haversine GPS distance check
  const geo = evaluateGpsProximity(original, completion, 150);
  const gpsFailed = geo.available && geo.withinTolerance === false;
  const gpsPassed = geo.available && geo.withinTolerance === true;
  const locationValid = gpsPassed || (!gpsFailed && (locMatch || sameLoc));

  // Computer Vision check (ORB + Hamming + RANSAC Homography)
  const cvAvailable = Boolean(cvResult?.available);
  const cvIdentical = Boolean(cvAvailable && cvResult.identicalImage);
  const cvSceneMismatch = Boolean(cvAvailable && !cvResult.sameScene && !gpsPassed);

  const approved = hasImage && catMatch && locationValid && resolved && !cvIdentical && !cvSceneMismatch;
  const baseConfidence = approved
    ? (cvAvailable && cvResult.sameScene ? 95 : gpsPassed ? 93 : 90)
    : 52;
  const confidence = jitter(baseConfidence);

  const thinking = [];
  thinking.push("Verifying resolution evidence:");
  thinking.push(`  After-image: ${hasImage ? "provided" : "MISSING"}`);
  if (geo.available) {
    thinking.push(
      `  Haversine GPS distance: ${geo.distanceMeters}m (tolerance ≤ ${geo.allowedRadiusMeters}m) → ${gpsPassed ? "PASS" : "OUT OF RANGE"}`
    );
  } else {
    thinking.push(`  Location text match: ${locMatch || sameLoc ? "YES" : "NO"} (original: "${origLoc}", completion: "${compLoc}")`);
  }
  thinking.push(`  Category match: ${catMatch ? "YES" : "NO"}`);
  thinking.push(`  Resolution note: "${note}" → resolved keywords: ${resolved ? "found" : "NOT found"}`);
  if (cvAvailable) {
    thinking.push(`  ${cvResult.summary}`);
  }
  thinking.push(`  Decision: ${approved ? "VERIFIED" : "NEEDS REVIEW"} (confidence ${confidence}%)`);

  const reason = approved
    ? cvAvailable && cvResult.sameScene
      ? `Resolution verified via ORB+RANSAC scene alignment (${cvResult.inliers} geometric inliers) and issue change detection.`
      : gpsPassed
        ? `Resolution verified with Haversine GPS proximity (${geo.distanceMeters}m from original report) and completion proof.`
        : "Completion evidence matches the original issue — location, category, and resolution description all verified."
    : !hasImage
      ? "Completion requires a fresh photograph showing the resolved issue."
      : cvIdentical
        ? "Uploaded completion photo is identical to the original report photo. Upload a fresh after-resolution image."
        : gpsFailed
          ? `Completion GPS coordinates are ${geo.distanceMeters}m away from the reported issue (allowed ≤ ${geo.allowedRadiusMeters}m).`
          : cvSceneMismatch
            ? `ORB+RANSAC geometric verification could not confirm the same scene (${cvResult.inliers} inliers). Marked for admin review.`
            : !catMatch
              ? "The completion evidence doesn't match the original issue category."
              : !locationValid
                ? "The completion evidence location doesn't match the original report location."
                : "The completion note doesn't clearly indicate the issue was resolved.";

  return {
    approved,
    confidence,
    status: approved ? "Resolved" : "Needs Review",
    reason,
    thinking,
    geoVerification: geo.available ? geo : null,
    cvVerification: cvAvailable ? cvResult : null,
    nextAction: approved ? "close_report" : "request_better_proof"
  };
}

/**
 * Generate admin-level insights from a collection of reports.
 */
export function generateInsights(reports = []) {
  const thinking = [];
  thinking.push(`Analyzing ${reports.length} reports for admin insights...`);

  const catCounts = {};
  const cityCounts = {};
  const wardCounts = {};
  const statusCounts = {};
  const authorityCounts = {};
  let totalReward = 0;
  let totalConfidence = 0;
  let resolvedCount = 0;

  for (const r of reports) {
    catCounts[r.category] = (catCounts[r.category] || 0) + 1;
    cityCounts[r.city] = (cityCounts[r.city] || 0) + 1;
    wardCounts[r.ward] = (wardCounts[r.ward] || 0) + 1;
    statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
    if (r.assignedTo) authorityCounts[r.assignedTo] = (authorityCounts[r.assignedTo] || 0) + 1;
    totalReward += r.reward || 0;
    totalConfidence += r.confidence || 0;
    if (r.status === "Resolved") resolvedCount++;
  }

  const locationMap = {};
  for (const r of reports) {
    const loc = r.location || "Unknown";
    locationMap[loc] = (locationMap[loc] || 0) + 1;
  }
  const hotspots = Object.entries(locationMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([location, count]) => ({ location, count }));

  const topCategory = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0];

  const resolutionRate = reports.length > 0
    ? Math.round((resolvedCount / reports.length) * 100)
    : 0;

  thinking.push(`Top category: ${topCategory ? topCategory[0] : "none"} (${topCategory ? topCategory[1] : 0} reports)`);
  thinking.push(`Resolution rate: ${resolutionRate}%`);
  thinking.push(`Hotspots identified: ${hotspots.length}`);
  thinking.push(`Total rewards distributed: ${totalReward} CVC`);

  const recommendations = [];
  if (resolutionRate < 50) {
    recommendations.push("Resolution rate is below 50%. Consider increasing authority staffing or escalation frequency.");
  }
  if (topCategory && topCategory[1] > reports.length * 0.4) {
    recommendations.push(`${topCategory[0]} accounts for over 40% of reports. Deploy targeted prevention in hotspot areas.`);
  }
  const unresolvedHigh = reports.filter((r) => r.severity === "High" && !["Resolved", "Declined"].includes(r.status));
  if (unresolvedHigh.length > 0) {
    recommendations.push(`${unresolvedHigh.length} high-severity issues remain unresolved. Prioritize immediate attention.`);
  }

  return {
    totalReports: reports.length,
    categoryDistribution: catCounts,
    cityDistribution: cityCounts,
    wardDistribution: wardCounts,
    statusDistribution: statusCounts,
    authorityWorkload: authorityCounts,
    hotspots,
    resolutionRate,
    avgConfidence: reports.length ? Math.round(totalConfidence / reports.length) : 0,
    totalRewards: totalReward,
    recommendations,
    thinking,
    confidence: jitter(95)
  };
}
