/**
 * Report Verification Agent
 *
 * Autonomously analyzes a new civic report to determine if it is
 * legitimate. Checks title, category, image evidence (including OpenCV
 * visual quality analysis), severity, noise keywords, and duplicate detection.
 * Logs its decision to Agent Memory.
 */

import { analyzeReport } from "./aiEngine.js";
import { recordDecision } from "./agentMemory.js";
import { analyzeImageCV } from "../utils/cvBridge.js";
import { findPotentialDuplicate } from "../utils/algorithms.js";

export default class ReportVerificationAgent {
  constructor() {
    this.name = "VerificationAgent";
  }

  async process(report) {
    const cvAnalysis = await analyzeImageCV(report.image);
    const duplicateInfo = findPotentialDuplicate(report, report.existingReports || []);

    const result = analyzeReport({
      title: report.title,
      category: report.category,
      severity: report.severity,
      image: report.image,
      location: report.location,
      cvAnalysis,
      duplicateInfo
    });

    await recordDecision({
      reportId: report.id,
      agent: this.name,
      action: result.approved ? "approve_report" : "decline_report",
      decision: {
        approved: result.approved,
        confidence: result.confidence,
        predictedCategory: result.predictedCategory,
        duplicateOfId: duplicateInfo?.duplicateOfId || null
      },
      thinking: result.thinking,
      reason: result.reason,
      confidence: result.confidence,
      nextAction: result.nextAction,
      metadata: {
        scores: result.scores,
        severity: result.severity,
        cvAnalysis: result.cvAnalysis,
        duplicateWarning: result.duplicateWarning
      }
    });

    return {
      agent: this.name,
      approved: result.approved,
      confidence: result.confidence,
      reason: result.reason,
      thinking: result.thinking,
      reward: result.reward,
      status: result.approved ? "Verified" : "Declined",
      predictedCategory: result.predictedCategory,
      cvAnalysis: result.cvAnalysis,
      duplicateWarning: result.duplicateWarning,
      nextAction: result.nextAction,
      timestamp: new Date().toISOString()
    };
  }
}
