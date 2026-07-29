/**
 * Resolution Agent
 *
 * Verifies completion proof submitted by an authority.
 * Compares before/after evidence, location, category, and
 * resolution note to decide if the issue is truly resolved.
 */

import { analyzeResolution } from "./aiEngine.js";
import { recordDecision } from "./agentMemory.js";

export default class ResolutionAgent {
  constructor() {
    this.name = "ResolutionAgent";
  }

  async process(original, completion) {
    const result = analyzeResolution({ original, completion });

    await recordDecision({
      reportId:   original.id,
      agent:      this.name,
      action:     result.approved ? "verify_resolution" : "reject_resolution",
      decision:   { approved: result.approved, status: result.status },
      thinking:   result.thinking,
      reason:     result.reason,
      confidence: result.confidence,
      nextAction: result.nextAction,
      metadata:   {}
    });

    return {
      agent:      this.name,
      approved:   result.approved,
      status:     result.status,
      confidence: result.confidence,
      reason:     result.reason,
      thinking:   result.thinking,
      nextAction: result.nextAction,
      timestamp:  new Date().toISOString()
    };
  }
}
