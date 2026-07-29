/**
 * Agent Orchestrator — The Brain of CivicChain's Agentic AI
 *
 * Chains agents together in an autonomous pipeline:
 *
 *   Report submitted
 *     → CitizenAssistant checks completeness
 *     → If incomplete → return suggestions
 *     → VerificationAgent validates quality
 *     → If declined → return decline reason
 *     → RoutingAgent assigns authority
 *     → Returns full agent trail
 *
 * Each step is autonomous — agents decide and act independently.
 * The orchestrator simply passes data between them and collects
 * the full decision trail.
 */

import ReportVerificationAgent from "./reportVerificationAgent.js";
import CitizenAssistantAgent   from "./citizenAssistantAgent.js";
import RoutingAgent            from "./routingAgent.js";
import FollowUpAgent           from "./followUpAgent.js";
import ResolutionAgent         from "./resolutionAgent.js";
import AdminInsightsAgent      from "./adminInsightsAgent.js";
import { recordDecision, getReportTrail } from "./agentMemory.js";

// Singleton agent instances
const verificationAgent  = new ReportVerificationAgent();
const citizenAssistant   = new CitizenAssistantAgent();
const routingAgent       = new RoutingAgent();
const followUpAgent      = new FollowUpAgent();
const resolutionAgent    = new ResolutionAgent();
const adminInsightsAgent = new AdminInsightsAgent();

/**
 * Process a new report through the full agentic pipeline.
 * Returns the final report state + complete agent activity trail.
 */
export async function processNewReport(report) {
  const trail = [];
  const startTime = Date.now();

  // Log orchestrator start
  await recordDecision({
    reportId:   report.id,
    agent:      "Orchestrator",
    action:     "pipeline_start",
    decision:   { reportId: report.id },
    thinking:   ["Starting agentic pipeline for new report", `Report: "${report.title}" (${report.category})`],
    reason:     "New report received. Initiating autonomous agent pipeline.",
    confidence: 100,
    nextAction: "citizen_assistant_check",
    metadata:   { title: report.title, category: report.category }
  });

  // ── Step 1: Citizen Assistant checks completeness ──
  const assistResult = await citizenAssistant.process(report);
  trail.push(assistResult);

  if (assistResult.needsHelp) {
    // Report is incomplete — return suggestions but still verify what we have
    // (Agentic behavior: don't just reject, try to help)
  }

  // ── Step 2: Verification Agent validates ──
  const verifyResult = await verificationAgent.process(report);
  trail.push(verifyResult);

  let finalStatus = verifyResult.status;
  let finalConfidence = verifyResult.confidence;
  let assignedTo = "Not assigned";
  let routeResult = null;

  // ── Step 3: If approved, Routing Agent assigns authority ──
  if (verifyResult.approved) {
    routeResult = await routingAgent.process(report);
    trail.push(routeResult);
    assignedTo = routeResult.assignedTo;
    finalStatus = "Assigned";
  }

  // Log orchestrator completion
  const elapsed = Date.now() - startTime;
  await recordDecision({
    reportId:   report.id,
    agent:      "Orchestrator",
    action:     "pipeline_complete",
    decision:   { status: finalStatus, approved: verifyResult.approved, agentsRun: trail.length },
    thinking:   [
      `Pipeline completed in ${elapsed}ms`,
      `Agents activated: ${trail.map(t => t.agent).join(" → ")}`,
      `Final decision: ${finalStatus}`,
      `Confidence: ${finalConfidence}%`
    ],
    reason:     `Agentic pipeline completed. ${trail.length} agents processed the report autonomously.`,
    confidence: finalConfidence,
    nextAction: verifyResult.approved ? "monitor_progress" : "await_citizen_update",
    metadata:   { elapsedMs: elapsed }
  });

  return {
    // Report state updates
    status:            finalStatus,
    confidence:        finalConfidence,
    reward:            verifyResult.reward,
    approved:          verifyResult.approved,
    reason:            verifyResult.reason,
    predictedCategory: verifyResult.predictedCategory,
    assignedTo,

    // Citizen assistance info (if applicable)
    citizenAssistance: assistResult.needsHelp ? {
      missing:     assistResult.missing,
      suggestions: assistResult.suggestions
    } : null,

    // Routing info (if applicable)
    routing: routeResult ? {
      department: routeResult.department,
      zone:       routeResult.zone,
      priority:   routeResult.priority
    } : null,

    // Full agent activity trail
    agentTrail: trail,
    pipelineMs: elapsed
  };
}

/**
 * Process resolution proof through the Resolution Agent.
 */
export async function processResolution(original, completion) {
  const result = await resolutionAgent.process(original, completion);
  return {
    ...result,
    agentTrail: [result]
  };
}

/**
 * Run follow-up checks on a batch of reports.
 */
export async function processFollowUps(reports) {
  const results = [];
  for (const report of reports) {
    const result = await followUpAgent.process(report);
    results.push({ reportId: report.id, ...result });
  }
  return results;
}

/**
 * Generate admin insights from all reports.
 */
export async function processInsights(reports) {
  return adminInsightsAgent.process(reports);
}

/**
 * Get the full agent trail for a specific report.
 */
export async function getAgentTrail(reportId) {
  return getReportTrail(reportId);
}
