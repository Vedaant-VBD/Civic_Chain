/**
 * Report Verification Agent
 *
 * Autonomously analyzes a new civic report to determine if it is
 * legitimate.  Checks title, category, image evidence, severity,
 * and noise keywords.  Logs its decision to Agent Memory.
 */

import { analyzeReport } from "./aiEngine.js";
import { recordDecision } from "./agentMemory.js";

export default class ReportVerificationAgent {
  constructor() {
    this.name = "VerificationAgent";
  }

  async process(report) {
    const result = analyzeReport({
      title:    report.title,
      category: report.category,
      severity: report.severity,
      image:    report.image,
      location: report.location
    });

    // Persist to agent memory
    await recordDecision({
      reportId:   report.id,
      agent:      this.name,
      action:     result.approved ? "approve_report" : "decline_report",
      decision:   { approved: result.approved, confidence: result.confidence, predictedCategory: result.predictedCategory },
      thinking:   result.thinking,
      reason:     result.reason,
      confidence: result.confidence,
      nextAction: result.nextAction,
      metadata:   { scores: result.scores, severity: result.severity }
    });

    return {
      agent:     this.name,
      approved:  result.approved,
      confidence: result.confidence,
      reason:    result.reason,
      thinking:  result.thinking,
      reward:    result.reward,
      status:    result.approved ? "Verified" : "Declined",
      predictedCategory: result.predictedCategory,
      nextAction: result.nextAction,
      timestamp: new Date().toISOString()
    };
  }
}
