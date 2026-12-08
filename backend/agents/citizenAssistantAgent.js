/**
 * Citizen Assistant Agent
 *
 * When a report is incomplete or unclear, this agent autonomously
 * identifies what is missing and generates structured suggestions
 * for the citizen.
 */

import { assistCitizen } from "./aiEngine.js";
import { recordDecision } from "./agentMemory.js";

export default class CitizenAssistantAgent {
  constructor() {
    this.name = "CitizenAssistantAgent";
  }

  async process(report) {
    const result = assistCitizen({
      title:    report.title,
      category: report.category,
      image:    report.image,
      location: report.location,
      severity: report.severity
    });

    await recordDecision({
      reportId:   report.id,
      agent:      this.name,
      action:     result.needsHelp ? "request_more_info" : "report_complete",
      decision:   { needsHelp: result.needsHelp, missing: result.missing },
      thinking:   result.thinking,
      reason:     result.reason,
      confidence: result.confidence,
      nextAction: result.nextAction,
      metadata:   { suggestions: result.suggestions }
    });

    return {
      agent:       this.name,
      needsHelp:   result.needsHelp,
      missing:     result.missing,
      suggestions: result.suggestions,
      reason:      result.reason,
      thinking:    result.thinking,
      nextAction:  result.nextAction,
      confidence:  result.confidence,
      timestamp:   new Date().toISOString()
    };
  }
}
