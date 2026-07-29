/**
 * Routing Agent
 *
 * Intelligently decides which authority/department should handle a
 * verified civic report based on category, city, ward, severity,
 * and location analysis.
 */

import { routeReport } from "./aiEngine.js";
import { recordDecision } from "./agentMemory.js";

export default class RoutingAgent {
  constructor() {
    this.name = "RoutingAgent";
  }

  async process(report) {
    const result = routeReport({
      category: report.category,
      city:     report.city,
      ward:     report.ward,
      severity: report.severity,
      location: report.location
    });

    await recordDecision({
      reportId:   report.id,
      agent:      this.name,
      action:     "assign_authority",
      decision:   { assignedTo: result.assignedTo, department: result.department, priority: result.priority },
      thinking:   result.thinking,
      reason:     result.reason,
      confidence: result.confidence,
      nextAction: result.nextAction,
      metadata:   { zone: result.zone }
    });

    return {
      agent:      this.name,
      assignedTo: result.assignedTo,
      department: result.department,
      zone:       result.zone,
      priority:   result.priority,
      reason:     result.reason,
      thinking:   result.thinking,
      nextAction: result.nextAction,
      confidence: result.confidence,
      timestamp:  new Date().toISOString()
    };
  }
}
