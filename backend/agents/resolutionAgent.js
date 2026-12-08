/**
 * Resolution Agent
 *
 * Verifies completion proof submitted by an authority.
 * Combines:
 * - Before/after OpenCV ORB + Hamming + RANSAC Homography verification
 * - Haversine GPS distance verification with accuracy tolerance
 * - Category and resolution note validation
 */

import { analyzeResolution } from "./aiEngine.js";
import { recordDecision } from "./agentMemory.js";
import { verifyResolutionCV } from "../utils/cvBridge.js";

export default class ResolutionAgent {
  constructor() {
    this.name = "ResolutionAgent";
  }

  async process(original, completion) {
    const cvResult = await verifyResolutionCV(original?.image, completion?.image);
    const result = analyzeResolution({ original, completion, cvResult });

    await recordDecision({
      reportId:   original?.id || "unknown-report",
      agent:      this.name,
      action:     result.approved ? "verify_resolution" : "reject_resolution",
      decision:   {
        approved: result.approved,
        status: result.status,
        geoVerification: result.geoVerification,
        cvVerification: result.cvVerification
      },
      thinking:   result.thinking,
      reason:     result.reason,
      confidence: result.confidence,
      nextAction: result.nextAction,
      metadata:   {
        geoVerification: result.geoVerification,
        cvVerification: result.cvVerification
      }
    });

    return {
      agent:           this.name,
      approved:        result.approved,
      status:          result.status,
      confidence:      result.confidence,
      reason:          result.reason,
      thinking:        result.thinking,
      geoVerification: result.geoVerification,
      cvVerification:  result.cvVerification,
      nextAction:      result.nextAction,
      timestamp:       new Date().toISOString()
    };
  }
}
