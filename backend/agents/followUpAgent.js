/**
 * Follow-Up Agent
 *
 * Autonomously monitors report progress and decides whether to
 * wait, send a reminder, or escalate based on how long a report
 * has been stale relative to its severity SLA threshold.
 */

import { evaluateFollowUp } from "./aiEngine.js";
import { recordDecision } from "./agentMemory.js";

export default class FollowUpAgent {
  constructor() {
    this.name = "FollowUpAgent";
  }

  async process(report) {
    const result = evaluateFollowUp({
      status:     report.status,
      assignedTo: report.assignedTo,
      createdAt:  report.createdAt,
      updatedAt:  report.updatedAt || report.createdAt,
      category:   report.category,
      severity:   report.severity
    });

    await recordDecision({
      reportId:   report.id || "unknown-report",
      agent:      this.name,
      action:     result.action,
      decision:   { action: result.action, ageHours: result.ageHours, staleHours: result.staleHours },
      thinking:   result.thinking,
      reason:     result.reason,
      confidence: result.confidence,
      nextAction: result.nextAction,
      metadata:   { threshold: result.threshold, nextDeadlineAt: result.nextDeadlineAt }
    });

    return {
      agent:          this.name,
      action:         result.action,
      reason:         result.reason,
      thinking:       result.thinking,
      ageHours:       result.ageHours,
      staleHours:     result.staleHours,
      threshold:      result.threshold,
      nextDeadlineAt: result.nextDeadlineAt,
      nextAction:     result.nextAction,
      confidence:     result.confidence,
      timestamp:      new Date().toISOString()
    };
  }
}
