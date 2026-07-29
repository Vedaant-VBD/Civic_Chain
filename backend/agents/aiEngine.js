/**
 * AI Engine — Central reasoning module for all CivicChain agents.
 *
 * Provides structured "think → decide → act" intelligence.
 * Currently uses smart local heuristics (keyword NLP, severity analysis,
 * weighted scoring).  Swap this module for OpenAI / Gemini integration
 * later without touching individual agents.
 */

// ── keyword dictionaries ────────────────────────────────────────────
export const categoryKeywords = {
  garbage:     ["garbage", "trash", "litter", "dump", "waste", "bin", "rubbish", "debris", "filth", "junk"],
  pothole:     ["pothole", "crack", "hole", "sinkhole", "bump", "cavity", "pavement", "asphalt", "road", "crater"],
  traffic:     ["traffic", "helmet", "violation", "signal", "lane", "vehicle", "parking", "speed", "crosswalk", "accident"],
  streetlight: ["streetlight", "light", "lamp", "pole", "dark", "bulb", "electric", "wiring"],
  water:       ["water", "leak", "drain", "pipe", "sewage", "overflow", "flood", "tap", "supply"],
  pollution:   ["pollution", "smoke", "air", "plastic", "spill", "emission", "chemical", "toxic", "smell"]
};

const noiseKeywords = [
  "game", "screenshot", "screen", "browser", "chrome", "firefox",
  "dino", "dinosaur", "arcade", "score", "pixel", "minecraft",
  "youtube", "tiktok", "keyboard", "mouse"
];

const resolutionKeywords = [
  "cleared", "clean", "fixed", "repaired", "removed",
  "resolved", "restored", "done", "completed", "patched"
];

// ── authority knowledge base ────────────────────────────────────────
export const authorityDatabase = {
  garbage:     { name: "Municipal Sanitation Dept",    zone: "Sanitation" },
  pothole:     { name: "Public Works Department",      zone: "PWD" },
  traffic:     { name: "Traffic Police Division",      zone: "Traffic" },
  streetlight: { name: "Electricity Board",            zone: "Electrical" },
  water:       { name: "Water Supply Board",           zone: "Water" },
  pollution:   { name: "Pollution Control Board",      zone: "Environment" }
};

const cityZones = {
  Delhi:     ["Central", "North", "South", "East", "West", "New Delhi"],
  Mumbai:    ["South", "Western", "Central", "Eastern", "Harbor"],
  Bengaluru: ["East", "West", "South", "North", "Mahadevapura"]
};

// ── helpers ─────────────────────────────────────────────────────────
function normalize(text) {
  return (text || "").toLowerCase().trim();
}

function scoreText(text, keywords) {
  return keywords.reduce((sum, w) => sum + (text.includes(w) ? 1 : 0), 0);
}

function pickZone(city, ward) {
  const zones = cityZones[city] || cityZones.Delhi;
  const wardNum = parseInt((ward || "").replace(/\D/g, ""), 10) || 1;
  return zones[wardNum % zones.length];
}

function jitter(base, range = 6) {
  return Math.max(0, Math.min(100, base + Math.floor(Math.random() * range * 2) - range));
}

// ── core AI reasoning functions ─────────────────────────────────────

/**
 * Analyze a civic report and decide whether it is valid.
 * Returns structured AI reasoning.
 */
export function analyzeReport({ title, category, severity, image, location }) {
  const t     = normalize(title);
  const cat   = normalize(category);
  const hasImage = Boolean(image && typeof image === "string" && image.length > 20);
  const noise    = scoreText(t, noiseKeywords);

  // Score every category against the title
  const scores = Object.fromEntries(
    Object.entries(categoryKeywords).map(([k, kws]) => [k, scoreText(t, kws)])
  );

  const bestCat      = Object.entries(scores).reduce((b, [k, s]) => s > b.s ? { k, s } : b, { k: "unknown", s: 0 });
  const selectedScore = scores[cat] || 0;
  const titleLong    = t.length >= 6;
  const isValid      = Object.keys(categoryKeywords).includes(cat);
  const mismatch     = isValid && bestCat.k !== cat && bestCat.s >= 2 && selectedScore < bestCat.s;
  const hasEvidence  = isValid && selectedScore >= 1;

  const approved = hasImage && !noise && titleLong && hasEvidence && !mismatch;
  const confidence = jitter(approved ? 92 : 58);

  // Build structured reasoning
  const thinking = [];
  thinking.push(`Analyzing report: "${title}"`);
  thinking.push(`Category selected: ${category}, detected: ${bestCat.k} (score ${bestCat.s})`);
  thinking.push(`Image evidence: ${hasImage ? "present" : "MISSING"}`);
  thinking.push(`Title length: ${t.length} chars, noise score: ${noise}`);
  if (mismatch) thinking.push(`⚠ Category mismatch: title suggests ${bestCat.k} but user chose ${cat}`);
  if (!hasEvidence) thinking.push(`⚠ Insufficient keyword evidence for ${cat}`);
  thinking.push(`Severity: ${severity || "Medium"}`);
  thinking.push(`Decision: ${approved ? "APPROVE" : "DECLINE"} (confidence ${confidence}%)`);

  const reason = approved
    ? "Report contains valid civic evidence, image proof, and matching category description."
    : !hasImage
      ? "No image evidence attached. Real civic reports need photo proof."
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
    scores
  };
}

/**
 * Decide which authority should handle this report.
 */
export function routeReport({ category, city, ward, severity, location }) {
  const cat  = normalize(category);
  const dept = authorityDatabase[cat] || { name: "General Civic Body", zone: "General" };
  const zone = pickZone(city, ward);
  const assignedTo = `${dept.zone} ${zone} Zone`;

  const thinking = [];
  thinking.push(`Routing report: category=${category}, city=${city}, ward=${ward}`);
  thinking.push(`Department lookup: ${dept.name}`);
  thinking.push(`Zone calculation: ${zone} (based on ward)`);
  thinking.push(`Severity: ${severity} → ${severity === "High" ? "Priority routing" : "Standard routing"}`);
  thinking.push(`Assigned to: ${assignedTo}`);

  return {
    assignedTo,
    department: dept.name,
    zone,
    priority: severity === "High" ? "urgent" : severity === "Medium" ? "normal" : "low",
    thinking,
    reason: `Routed to ${assignedTo} (${dept.name}) based on category ${category} and location analysis.`,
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
  if (!location || location.trim().length < 3) {
    missing.push("location_details");
    suggestions.push("Provide the exact location or enable GPS for automatic detection.");
  }

  const t = normalize(title || "");
  const cat = normalize(category);
  const selectedScore = scoreText(t, categoryKeywords[cat] || []);
  if (selectedScore === 0 && title && title.length >= 6) {
    missing.push("category_evidence");
    suggestions.push(`Your title doesn't mention anything related to "${category}". Describe the specific ${category} problem.`);
  }

  const needsHelp = missing.length > 0;
  const thinking = [];
  thinking.push(`Checking report completeness for citizen assistance`);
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
 * Decide what to do about a delayed report.
 */
export function evaluateFollowUp({ status, assignedTo, createdAt, updatedAt, category, severity }) {
  const now     = Date.now();
  const created = new Date(createdAt || now).getTime();
  const updated = new Date(updatedAt || created).getTime();
  const ageHrs  = (now - created) / (1000 * 60 * 60);
  const staleHrs = (now - updated) / (1000 * 60 * 60);

  let action = "wait";
  let reason = "";
  const thinking = [];

  thinking.push(`Monitoring report: status=${status}, assigned=${assignedTo}`);
  thinking.push(`Age: ${ageHrs.toFixed(1)} hrs, last update: ${staleHrs.toFixed(1)} hrs ago`);
  thinking.push(`Severity: ${severity}, Category: ${category}`);

  const escalationThresholdHrs = severity === "High" ? 24 : severity === "Medium" ? 48 : 72;

  if (status === "Resolved" || status === "Declined") {
    action = "no_action";
    reason = "Report is already closed.";
    thinking.push("Report is closed — no follow-up needed.");
  } else if (staleHrs > escalationThresholdHrs * 2) {
    action = "escalate_to_admin";
    reason = `Report has been unattended for ${Math.round(staleHrs)} hours. Escalating to admin for intervention.`;
    thinking.push(`CRITICAL: ${Math.round(staleHrs)} hrs without update exceeds 2x threshold (${escalationThresholdHrs * 2} hrs). Escalating.`);
  } else if (staleHrs > escalationThresholdHrs) {
    action = "send_reminder";
    reason = `Report has been pending for ${Math.round(staleHrs)} hours. Sending reminder to ${assignedTo}.`;
    thinking.push(`WARNING: ${Math.round(staleHrs)} hrs without update exceeds threshold (${escalationThresholdHrs} hrs). Sending reminder.`);
  } else {
    action = "wait";
    reason = `Report is within acceptable response time (${Math.round(staleHrs)}/${escalationThresholdHrs} hrs).`;
    thinking.push(`Within acceptable window. Next check after ${escalationThresholdHrs - Math.round(staleHrs)} hrs.`);
  }

  return {
    action,
    reason,
    thinking,
    ageHours: Math.round(ageHrs),
    staleHours: Math.round(staleHrs),
    threshold: escalationThresholdHrs,
    nextAction: action,
    confidence: jitter(91)
  };
}

/**
 * Verify resolution/completion proof for a report.
 */
export function analyzeResolution({ original = {}, completion = {} }) {
  const hasImage = Boolean(
    completion.image && typeof completion.image === "string" && completion.image.length > 20
  );
  const origLoc = normalize(original.location);
  const compLoc = normalize(completion.location);
  const locMatch = Boolean(
    origLoc && compLoc &&
    (compLoc.includes(origLoc) || origLoc.includes(compLoc))
  );
  const catMatch = normalize(original.category) === normalize(completion.category || original.category);
  const note     = normalize(completion.note);
  const resolved = scoreText(note, resolutionKeywords) >= 1 || note.length >= 8;
  const sameLoc  = Boolean(completion.sameLocation);

  const approved = hasImage && catMatch && (locMatch || sameLoc) && resolved;
  const confidence = jitter(approved ? 90 : 52);

  const thinking = [];
  thinking.push("Verifying resolution evidence:");
  thinking.push(`  After-image: ${hasImage ? "provided" : "MISSING"}`);
  thinking.push(`  Location match: ${locMatch || sameLoc ? "YES" : "NO"} (original: "${origLoc}", completion: "${compLoc}")`);
  thinking.push(`  Category match: ${catMatch ? "YES" : "NO"}`);
  thinking.push(`  Resolution note: "${note}" → resolved keywords: ${resolved ? "found" : "NOT found"}`);
  thinking.push(`  Decision: ${approved ? "VERIFIED" : "NEEDS REVIEW"} (confidence ${confidence}%)`);

  const reason = approved
    ? "Completion evidence matches the original issue — location, category, and resolution description all verified."
    : !hasImage
      ? "Completion requires a fresh photograph showing the resolved issue."
      : !catMatch
        ? "The completion evidence doesn't match the original issue category."
        : !(locMatch || sameLoc)
          ? "The completion evidence location doesn't match the original report location."
          : "The completion note doesn't clearly indicate the issue was resolved.";

  return {
    approved,
    confidence,
    status: approved ? "Resolved" : "Needs Review",
    reason,
    thinking,
    nextAction: approved ? "close_report" : "request_better_proof"
  };
}

/**
 * Generate admin-level insights from a collection of reports.
 */
export function generateInsights(reports = []) {
  const thinking = [];
  thinking.push(`Analyzing ${reports.length} reports for admin insights...`);

  // Category distribution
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

  // Find hotspots (top locations)
  const locationMap = {};
  for (const r of reports) {
    const loc = r.location || "Unknown";
    locationMap[loc] = (locationMap[loc] || 0) + 1;
  }
  const hotspots = Object.entries(locationMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([location, count]) => ({ location, count }));

  // Top category
  const topCategory = Object.entries(catCounts)
    .sort((a, b) => b[1] - a[1])[0];

  const resolutionRate = reports.length > 0
    ? Math.round((resolvedCount / reports.length) * 100)
    : 0;

  thinking.push(`Top category: ${topCategory ? topCategory[0] : "none"} (${topCategory ? topCategory[1] : 0} reports)`);
  thinking.push(`Resolution rate: ${resolutionRate}%`);
  thinking.push(`Hotspots identified: ${hotspots.length}`);
  thinking.push(`Total rewards distributed: ${totalReward} CVC`);

  // Generate recommendations
  const recommendations = [];
  if (resolutionRate < 50) {
    recommendations.push("Resolution rate is below 50%. Consider increasing authority staffing or escalation frequency.");
  }
  if (topCategory && topCategory[1] > reports.length * 0.4) {
    recommendations.push(`${topCategory[0]} accounts for over 40% of reports. Deploy targeted prevention in hotspot areas.`);
  }
  const unresolvedHigh = reports.filter(r => r.severity === "High" && !["Resolved", "Declined"].includes(r.status));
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
