/**
 * AgentMemory — MongoDB model for persisting AI agent decisions.
 *
 * Every time an agent makes a decision, it is logged here so that:
 * - Future agents have context from past actions on the same report
 * - The frontend can display the full agent decision trail
 * - Admins can audit AI behavior
 */

import mongoose from "mongoose";

const agentLogSchema = new mongoose.Schema(
  {
    reportId: { type: String, required: true, index: true },
    agent: {
      type: String,
      required: true,
      enum: [
        "VerificationAgent",
        "CitizenAssistantAgent",
        "RoutingAgent",
        "FollowUpAgent",
        "ResolutionAgent",
        "AdminInsightsAgent",
        "Orchestrator"
      ]
    },
    action: { type: String, required: true },
    decision: { type: mongoose.Schema.Types.Mixed, default: {} },
    thinking: [{ type: String }],
    reason: { type: String, default: "" },
    confidence: { type: Number, default: 0, min: 0, max: 100 },
    nextAction: { type: String, default: "" },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true, versionKey: false }
);

// Compound index for fast report-timeline queries
agentLogSchema.index({ reportId: 1, createdAt: 1 });

const AgentLog = mongoose.models.AgentLog || mongoose.model("AgentLog", agentLogSchema);

/**
 * Record an agent decision. Works even when MongoDB is offline by
 * falling back to an in-memory array pre-seeded with historical audit logs
 * for previously completed and active demo complaints.
 */
const hr = 60 * 60 * 1000;
const now = Date.now();

function makeSeedLog(id, reportId, agent, action, decision, thinking, reason, confidence, nextAction, offsetMs) {
  const ts = new Date(now - offsetMs);
  return {
    _id: id,
    reportId,
    agent,
    action,
    decision,
    thinking,
    reason,
    confidence,
    nextAction,
    metadata: { seeded: true },
    createdAt: ts,
    updatedAt: ts
  };
}

const memoryFallback = [
  // CC-2038 — Completed Delhi garbage cleanup
  makeSeedLog("seed-2038-1", "CC-2038", "CitizenAssistantAgent", "report_complete", { needsHelp: false, missing: [] },
    ["Checking report completeness", "Image: provided", "Location: Lajpat Nagar Central Market, Block B", "Decision: Report is complete"],
    "Report has all required information (photo, GPS, title, location).", 96, "proceed_to_verification", 26 * hr),
  makeSeedLog("seed-2038-2", "CC-2038", "VerificationAgent", "approve_report", { approved: true, predictedCategory: "garbage" },
    ["Analyzing report: \"Overflowing garbage pile outside Lajpat Nagar market lane\"", "Category selected: garbage, detected: garbage (score 2)", "Decision: APPROVE (confidence 94%)"],
    "Report contains valid civic evidence, image proof, and matching garbage category description.", 94, "route_to_authority", 26 * hr - 2000),
  makeSeedLog("seed-2038-3", "CC-2038", "RoutingAgent", "assign_authority", { assignedTo: "Sanitation East Zone", department: "Municipal Sanitation Dept", priority: "urgent" },
    ["HashMap O(1) department lookup: Municipal Sanitation Dept", "Zone calculation: East (Ward 09)", "Assigned to: Sanitation East Zone"],
    "Routed to Sanitation East Zone (Municipal Sanitation Dept) with urgent priority.", 95, "notify_authority", 26 * hr - 4000),
  makeSeedLog("seed-2038-4", "CC-2038", "ResolutionAgent", "verify_resolution", { approved: true, status: "Resolved" },
    ["Haversine GPS distance: 11.1m (tolerance ≤ 166m) → PASS", "ORB+RANSAC CV: keypoints=(1000, 1000), Hamming matches=335, RANSAC inliers=330 (98%), sceneMatch=YES, changeScore=16.4", "Decision: VERIFIED (confidence 97%)"],
    "Resolution verified via ORB+RANSAC scene alignment (330 geometric inliers) and issue change detection.", 97, "close_report", 18 * hr),

  // CC-2039 — Completed Bengaluru water leak repair
  makeSeedLog("seed-2039-1", "CC-2039", "CitizenAssistantAgent", "report_complete", { needsHelp: false, missing: [] },
    ["Checking report completeness", "Image: provided", "Location: Indiranagar 12th Main Service Road", "Decision: Report is complete"],
    "Report has all required information. No citizen intervention needed.", 97, "proceed_to_verification", 44 * hr),
  makeSeedLog("seed-2039-2", "CC-2039", "VerificationAgent", "approve_report", { approved: true, predictedCategory: "water" },
    ["Analyzing report: \"Burst municipal water pipe flooding Indiranagar service road\"", "Category selected: water, detected: water (score 3)", "Decision: APPROVE (confidence 95%)"],
    "Report contains valid civic evidence, real water leakage photo, and matching category description.", 95, "route_to_authority", 44 * hr - 2000),
  makeSeedLog("seed-2039-3", "CC-2039", "RoutingAgent", "assign_authority", { assignedTo: "Water East Zone", department: "Water Supply Board", priority: "urgent" },
    ["HashMap O(1) department lookup: Water Supply Board", "Zone calculation: East (Ward 18)", "Assigned to: Water East Zone"],
    "Routed to Water East Zone (Water Supply Board) with urgent priority.", 94, "notify_authority", 44 * hr - 4000),
  makeSeedLog("seed-2039-4", "CC-2039", "ResolutionAgent", "verify_resolution", { approved: true, status: "Resolved" },
    ["Haversine GPS distance: 15.5m (tolerance ≤ 165m) → PASS", "ORB+RANSAC CV: keypoints=(1000, 1000), Hamming matches=507, RANSAC inliers=499 (98%), sceneMatch=YES, changeScore=22.4", "Decision: VERIFIED (confidence 96%)"],
    "Resolution verified via ORB+RANSAC scene alignment (499 geometric inliers) and issue change detection.", 96, "close_report", 32 * hr),

  // CC-2035 — Completed Mumbai pothole repair
  makeSeedLog("seed-2035-1", "CC-2035", "CitizenAssistantAgent", "report_complete", { needsHelp: false, missing: [] },
    ["Checking report completeness", "Image: provided", "Location: Hill Road Crosswalk, Bandra West", "Decision: Report is complete"],
    "Report has all required information. No citizen intervention needed.", 96, "proceed_to_verification", 72 * hr),
  makeSeedLog("seed-2035-2", "CC-2035", "VerificationAgent", "approve_report", { approved: true, predictedCategory: "pothole" },
    ["Analyzing report: \"Deep pothole near Bandra pedestrian crosswalk\"", "Category selected: pothole, detected: pothole (score 2)", "Decision: APPROVE (confidence 95%)"],
    "Report contains valid civic evidence, street photo proof, and matching pothole description.", 95, "route_to_authority", 72 * hr - 2000),
  makeSeedLog("seed-2035-3", "CC-2035", "RoutingAgent", "assign_authority", { assignedTo: "PWD Harbor Zone", department: "Public Works Department", priority: "urgent" },
    ["HashMap O(1) department lookup: Public Works Department", "Zone calculation: Harbor (Ward 14)", "Assigned to: PWD Harbor Zone"],
    "Routed to PWD Harbor Zone (Public Works Department) with urgent priority.", 95, "notify_authority", 72 * hr - 4000),
  makeSeedLog("seed-2035-4", "CC-2035", "ResolutionAgent", "verify_resolution", { approved: true, status: "Resolved" },
    ["Haversine GPS distance: 11.1m (tolerance ≤ 163m) → PASS", "ORB+RANSAC CV: keypoints=(1000, 1000), Hamming matches=617, RANSAC inliers=617 (100%), sceneMatch=YES, changeScore=10.4", "Decision: VERIFIED (confidence 98%)"],
    "Resolution verified via ORB+RANSAC scene alignment (617 geometric inliers) and issue change detection.", 98, "close_report", 56 * hr),

  // CC-2041 — Active Delhi pothole (30h stale for Follow-Up demo)
  makeSeedLog("seed-2041-1", "CC-2041", "CitizenAssistantAgent", "report_complete", { needsHelp: false, missing: [] },
    ["Checking report completeness", "Image: provided", "Decision: Report is complete"],
    "Report has all required information.", 97, "proceed_to_verification", 30 * hr),
  makeSeedLog("seed-2041-2", "CC-2041", "VerificationAgent", "approve_report", { approved: true, predictedCategory: "pothole" },
    ["Analyzing report: \"Large pothole near Rajiv Chowk metro gate\"", "Decision: APPROVE (confidence 95%)"],
    "Report contains valid civic evidence, real street photograph, and matching pothole description.", 95, "route_to_authority", 30 * hr - 2000),
  makeSeedLog("seed-2041-3", "CC-2041", "RoutingAgent", "assign_authority", { assignedTo: "PWD New Delhi Zone", department: "Public Works Department", priority: "urgent" },
    ["HashMap O(1) department lookup: Public Works Department", "Zone calculation: New Delhi (Ward 11)", "Assigned to: PWD New Delhi Zone"],
    "Routed to PWD New Delhi Zone (Public Works Department) with urgent priority.", 96, "notify_authority", 30 * hr - 4000)
];

export async function recordDecision({ reportId, agent, action, decision, thinking, reason, confidence, nextAction, metadata }) {
  const entry = { reportId, agent, action, decision, thinking, reason, confidence, nextAction, metadata };

  try {
    if (mongoose.connection.readyState === 1) {
      return await AgentLog.create(entry);
    }
  } catch (err) {
    console.warn(`[AgentMemory] MongoDB write failed, using fallback: ${err.message}`);
  }

  // Fallback: store in memory
  const fallbackEntry = { ...entry, _id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, createdAt: new Date(), updatedAt: new Date() };
  memoryFallback.push(fallbackEntry);
  return fallbackEntry;
}

/**
 * Get the full agent decision trail for a report.
 */
export async function getReportTrail(reportId) {
  try {
    if (mongoose.connection.readyState === 1) {
      const dbLogs = await AgentLog.find({ reportId }).sort({ createdAt: 1 }).lean();
      const memLogs = memoryFallback.filter(l => l.reportId === reportId);
      return [...dbLogs, ...memLogs].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    }
  } catch (err) {
    console.warn(`[AgentMemory] MongoDB read failed: ${err.message}`);
  }

  return memoryFallback.filter(l => l.reportId === reportId);
}

/**
 * Get past decisions for context (e.g., how many reports from this ward).
 */
export async function getContextStats() {
  try {
    if (mongoose.connection.readyState === 1) {
      const total = await AgentLog.countDocuments();
      const byAgent = await AgentLog.aggregate([
        { $group: { _id: "$agent", count: { $sum: 1 } } }
      ]);
      return { total, byAgent: Object.fromEntries(byAgent.map(a => [a._id, a.count])) };
    }
  } catch {
    // silent
  }

  return {
    total: memoryFallback.length,
    byAgent: memoryFallback.reduce((acc, l) => { acc[l.agent] = (acc[l.agent] || 0) + 1; return acc; }, {})
  };
}

export default AgentLog;
