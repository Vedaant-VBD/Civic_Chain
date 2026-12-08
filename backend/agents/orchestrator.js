/**
 * Agent Orchestrator — The Brain of CivicChain's Agentic AI
 *
 * Chains agents together in an autonomous pipeline:
 *
 *   Report submitted
 *     → CitizenAssistant checks completeness
 *     → VerificationAgent validates quality, CV & duplicates
 *     → If approved → RoutingAgent assigns authority (HashMap O(1))
 *     → Returns full agent trail
 *
 *   Completion submitted
 *     → ResolutionAgent runs Haversine GPS + ORB/RANSAC CV + rule checks
 *
 *   Follow-Up check
 *     → MinHeap priority queue orders active reports by earliest SLA deadline
 *     → FollowUpAgent evaluates wait / reminder / escalation
 */

import ReportVerificationAgent from "./reportVerificationAgent.js";
import CitizenAssistantAgent from "./citizenAssistantAgent.js";
import RoutingAgent from "./routingAgent.js";
import FollowUpAgent from "./followUpAgent.js";
import ResolutionAgent from "./resolutionAgent.js";
import AdminInsightsAgent from "./adminInsightsAgent.js";
import { prioritizeFollowUpQueue } from "./aiEngine.js";
import { recordDecision, getReportTrail } from "./agentMemory.js";

const verificationAgent = new ReportVerificationAgent();
const citizenAssistant = new CitizenAssistantAgent();
const routingAgent = new RoutingAgent();
const followUpAgent = new FollowUpAgent();
const resolutionAgent = new ResolutionAgent();
const adminInsightsAgent = new AdminInsightsAgent();

/**
 * Process a new report through the full agentic pipeline.
 */
export async function processNewReport(report) {
  const trail = [];
  const startTime = Date.now();

  await recordDecision({
    reportId: report.id,
    agent: "Orchestrator",
    action: "pipeline_start",
    decision: { reportId: report.id },
    thinking: ["Starting agentic pipeline for new report", `Report: "${report.title}" (${report.category})`],
    reason: "New report received. Initiating autonomous agent pipeline.",
    confidence: 100,
    nextAction: "citizen_assistant_check",
    metadata: { title: report.title, category: report.category }
  });

  // Step 1: Citizen Assistant checks completeness
  const assistResult = await citizenAssistant.process(report);
  trail.push(assistResult);

  // Step 2: Verification Agent validates quality, CV, and duplicates
  const verifyResult = await verificationAgent.process(report);
  trail.push(verifyResult);

  let finalStatus = verifyResult.status;
  const finalConfidence = verifyResult.confidence;
  let assignedTo = "Not assigned";
  let routeResult = null;

  // Step 3: If approved, Routing Agent assigns authority
  if (verifyResult.approved) {
    routeResult = await routingAgent.process(report);
    trail.push(routeResult);
    assignedTo = routeResult.assignedTo;
    finalStatus = "Assigned";
  }

  const elapsed = Date.now() - startTime;
  await recordDecision({
    reportId: report.id,
    agent: "Orchestrator",
    action: "pipeline_complete",
    decision: { status: finalStatus, approved: verifyResult.approved, agentsRun: trail.length },
    thinking: [
      `Pipeline completed in ${elapsed}ms`,
      `Agents activated: ${trail.map((t) => t.agent).join(" → ")}`,
      `Final decision: ${finalStatus}`,
      `Confidence: ${finalConfidence}%`
    ],
    reason: `Agentic pipeline completed. ${trail.length} agents processed the report autonomously.`,
    confidence: finalConfidence,
    nextAction: verifyResult.approved ? "monitor_progress" : "await_citizen_update",
    metadata: { elapsedMs: elapsed }
  });

  return {
    status: finalStatus,
    confidence: finalConfidence,
    reward: verifyResult.reward,
    approved: verifyResult.approved,
    reason: verifyResult.reason,
    predictedCategory: verifyResult.predictedCategory,
    assignedTo,
    assignedAuthorityEmail: routeResult?.assignedAuthorityEmail || null,
    cvAnalysis: verifyResult.cvAnalysis || null,
    duplicateWarning: verifyResult.duplicateWarning || null,
    citizenAssistance: assistResult.needsHelp ? {
      missing: assistResult.missing,
      suggestions: assistResult.suggestions
    } : null,
    routing: routeResult ? {
      department: routeResult.department,
      zone: routeResult.zone,
      priority: routeResult.priority,
      distanceKm: routeResult.distanceKm ?? null
    } : null,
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
 * Run follow-up checks on a batch of reports prioritized by a Min-Heap (earliest SLA deadline first).
 */
export async function processFollowUps(reports = []) {
  const prioritized = prioritizeFollowUpQueue(reports);
  const results = [];

  for (const entry of prioritized) {
    const { report, deadlineMs } = entry;
    const result = await followUpAgent.process(report);
    results.push({
      reportId: report.id,
      title: report.title,
      severity: report.severity,
      assignedTo: report.assignedTo,
      deadlineAt: new Date(deadlineMs).toISOString(),
      ...result
    });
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
