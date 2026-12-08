/**
 * Routing Agent
 *
 * Intelligently decides which authority/department should handle a
 * verified civic report using:
 * 1. Registered authority directory (Department + Haversine GPS geofence / jurisdiction match)
 * 2. Fallback O(1) HashMap department + ward zone mapping
 */

import { routeReport } from "./aiEngine.js";
import { recordDecision } from "./agentMemory.js";
import { getRegisteredAuthorities } from "../controllers/authController.js";

export default class RoutingAgent {
  constructor() {
    this.name = "RoutingAgent";
  }

  async process(report) {
    const registeredAuthorities =
      Array.isArray(report.registeredAuthorities) && report.registeredAuthorities.length > 0
        ? report.registeredAuthorities
        : await getRegisteredAuthorities();

    const result = routeReport({
      category:  report.category,
      city:      report.city,
      ward:      report.ward,
      severity:  report.severity,
      location:  report.location,
      latitude:  report.latitude,
      longitude: report.longitude,
      registeredAuthorities
    });

    await recordDecision({
      reportId:   report.id,
      agent:      this.name,
      action:     "assign_authority",
      decision:   {
        assignedTo: result.assignedTo,
        assignedAuthorityEmail: result.assignedAuthorityEmail,
        department: result.department,
        priority: result.priority,
        distanceKm: result.distanceKm
      },
      thinking:   result.thinking,
      reason:     result.reason,
      confidence: result.confidence,
      nextAction: result.nextAction,
      metadata:   { zone: result.zone, distanceKm: result.distanceKm }
    });

    return {
      agent:                  this.name,
      assignedTo:             result.assignedTo,
      assignedAuthorityEmail: result.assignedAuthorityEmail,
      assignedAuthorityId:    result.assignedAuthorityId,
      department:             result.department,
      zone:                   result.zone,
      priority:               result.priority,
      distanceKm:             result.distanceKm,
      reason:                 result.reason,
      thinking:               result.thinking,
      nextAction:             result.nextAction,
      confidence:             result.confidence,
      timestamp:              new Date().toISOString()
    };
  }
}
