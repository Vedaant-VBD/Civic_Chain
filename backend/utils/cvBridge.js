/**
 * Node.js → Python OpenCV Bridge
 *
 * Calls backend/cv/cv_verify.py for real OpenCV image quality and
 * ORB + Hamming + RANSAC Homography before/after verification.
 * Fast-skips non-base64 URLs or tiny test payloads and falls back
 * gracefully if Python/OpenCV is unavailable.
 */

import { spawn } from "child_process";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

const scriptPath = resolve(dirname(fileURLToPath(import.meta.url)), "../cv/cv_verify.py");

function isDecodableBase64Image(value) {
  if (!value || typeof value !== "string") return false;
  if (!value.startsWith("data:image/")) return false;
  const commaIdx = value.indexOf(",");
  if (commaIdx === -1) return false;
  // Require at least ~100 base64 chars (~75 bytes) so tiny mock strings fast-skip
  return value.length - commaIdx > 100;
}

function runPythonCv(payload, timeoutMs = 6000) {
  return new Promise((resolvePromise) => {
    const pythonCmd = process.env.PYTHON_BIN || "python";
    let settled = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolvePromise(result);
    };

    try {
      const child = spawn(pythonCmd, [scriptPath], { stdio: ["pipe", "pipe", "pipe"] });
      let stdout = "";
      let stderr = "";

      const timer = setTimeout(() => {
        child.kill();
        finish({ available: false, reason: "CV verification timed out." });
      }, timeoutMs);

      child.stdout.on("data", (chunk) => {
        stdout += chunk.toString();
      });

      child.stderr.on("data", (chunk) => {
        stderr += chunk.toString();
      });

      child.on("error", () => {
        clearTimeout(timer);
        finish({ available: false, reason: "Python CV worker unavailable." });
      });

      child.on("close", (code) => {
        clearTimeout(timer);
        if (code !== 0 || !stdout.trim()) {
          finish({ available: false, reason: stderr.trim() || "CV worker returned no output." });
          return;
        }
        try {
          finish(JSON.parse(stdout));
        } catch {
          finish({ available: false, reason: "Invalid JSON from CV worker." });
        }
      });

      child.stdin.write(JSON.stringify(payload));
      child.stdin.end();
    } catch {
      finish({ available: false, reason: "Failed to start CV worker." });
    }
  });
}

export async function analyzeImageCV(image) {
  if (!isDecodableBase64Image(image)) {
    return { available: false, reason: "Not a decodable base64 image." };
  }
  return runPythonCv({ mode: "analyze", image });
}

export async function verifyResolutionCV(beforeImage, afterImage) {
  if (!isDecodableBase64Image(beforeImage) || !isDecodableBase64Image(afterImage)) {
    return { available: false, reason: "Before/after images are not decodable base64 images." };
  }
  return runPythonCv({ mode: "verify_resolution", beforeImage, afterImage });
}
