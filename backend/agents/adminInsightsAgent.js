/**
 * Admin Insights Agent
 *
 * Analyzes all civic reports and generates city-level intelligence:
 * hotspot analysis, category trends, authority performance metrics,
 * resolution rates, and AI-generated recommendations.
 */

import { generateInsights } from "./aiEngine.js";
import { recordDecision } from "./agentMemory.js";

export default class AdminInsightsAgent {
  constructor() {
    this.name = "AdminInsightsAgent";
  }

  async process(reports) {
    const result = generateInsights(reports);

    await recordDecision({
      reportId:   "system-insights",
      agent:      this.name,
      action:     "generate_insights",
      decision:   {
        totalReports: result.totalReports,
        resolutionRate: result.resolutionRate,
        hotspotCount: result.hotspots.length,
        recommendationCount: result.recommendations.length
      },
      thinking:   result.thinking,
      reason:     `Generated insights for ${result.totalReports} reports. Resolution rate: ${result.resolutionRate}%.`,
      confidence: result.confidence,
      nextAction: "display_dashboard",
      metadata:   { generatedAt: new Date().toISOString() }
    });

    return {
      agent:       this.name,
      ...result,
      timestamp:   new Date().toISOString()
    };
  }
}
