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
 * Record an agent decision.  Works even when MongoDB is offline by
 * falling back to an in-memory array.
 */
const memoryFallback = [];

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
