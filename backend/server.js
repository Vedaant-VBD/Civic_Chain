import "./config/env.js";
import express from 'express';
import cookieParser from "cookie-parser";
import cors from 'cors';
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { fileURLToPath } from 'url';
import authRoutes from "./routes/authRoutes.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";
import { verifyInitialReport, verifyResolution } from "./utils/verificationRules.js";
import { getDatabaseDiagnostics } from "./config/db.js";
import {
  processNewReport,
  processResolution,
  processFollowUps,
  processInsights,
  getAgentTrail
} from "./agents/orchestrator.js";

export const app = express();
const defaultAllowedOrigins = [
  "http://127.0.0.1:5173",
  "http://localhost:5173",
  "http://127.0.0.1:5174",
  "http://localhost:5174",
  "http://127.0.0.1:5175",
  "http://localhost:5175"
];
const allowedOrigins = [
  ...(process.env.CLIENT_ORIGIN || "").split(","),
  ...defaultAllowedOrigins
]
  .map((origin) => origin.trim())
  .filter(Boolean)
  .filter((origin, index, origins) => origins.indexOf(origin) === index);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false }));

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'civicchain-agentic-ai',
    endpoint: '/api/verify-report',
    agenticEndpoints: {
      processReport: '/api/agent/process-report',
      verifyResolution: '/api/agent/verify-resolution',
      agentLogs: '/api/agent/logs/:reportId',
      insights: '/api/agent/insights',
      followUp: '/api/agent/follow-up'
    },
    auth: '/api/auth'
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/db-health', async (req, res) => {
  const diagnostics = await getDatabaseDiagnostics();
  res.status(diagnostics.ok ? 200 : 503).json(diagnostics);
});

app.use('/api/auth', authRoutes);

// ── Legacy verification endpoints (kept for backward compat) ────────
app.post('/api/verify-report', (req, res) => {
  const result = verifyInitialReport(req.body || {});
  console.log(JSON.stringify({ type: "report-verification", ...result.diagnostics, approved: result.approved }));
  const { diagnostics, ...response } = result;
  res.json(response);
});

app.post('/api/verify-resolution', (req, res) => {
  res.json(verifyResolution(req.body || {}));
});

// ── Agentic AI endpoints ────────────────────────────────────────────

/**
 * POST /api/agent/process-report
 * Run the full agentic pipeline on a new civic report.
 * Agents: CitizenAssistant → Verification → Routing
 * Also handles { type: "resolution", original, completion } for backward compatibility.
 */
app.post('/api/agent/process-report', async (req, res) => {
  try {
    const body = req.body || {};
    if (body.type === "resolution") {
      const result = await processResolution(body.original || {}, body.completion || {});
      return res.json(result);
    }

    const report = { ...body };
    if (!report.id) {
      report.id = `CC-${Math.floor(3000 + Math.random() * 5999)}`;
    }
    const result = await processNewReport(report);
    console.log(JSON.stringify({
      type: "agentic-pipeline",
      reportId: report.id,
      approved: result.approved,
      agents: result.agentTrail.length,
      pipelineMs: result.pipelineMs
    }));
    res.json(result);
  } catch (error) {
    console.error("[Agentic Pipeline Error]", error);
    res.status(500).json({ error: "Agentic pipeline failed", message: error.message });
  }
});

/**
 * POST /api/agent/verify-resolution
 * Run the Resolution Agent on authority completion proof
 * (Haversine GPS proximity + OpenCV ORB/RANSAC Homography + rule checks).
 */
app.post('/api/agent/verify-resolution', async (req, res) => {
  try {
    const { original = {}, completion = {} } = req.body || {};
    const result = await processResolution(original, completion);
    console.log(JSON.stringify({
      type: "agentic-resolution",
      reportId: original.id || "unknown",
      approved: result.approved,
      status: result.status,
      hasGeo: Boolean(result.geoVerification),
      hasCv: Boolean(result.cvVerification)
    }));
    res.json(result);
  } catch (error) {
    console.error("[Resolution Agent Error]", error);
    res.status(500).json({ error: "Resolution verification failed", message: error.message });
  }
});

/**
 * GET /api/agent/logs/:reportId
 * Fetch the full agent decision trail for a specific report.
 */
app.get('/api/agent/logs/:reportId', async (req, res) => {
  try {
    const trail = await getAgentTrail(req.params.reportId);
    res.json({ reportId: req.params.reportId, trail });
  } catch (error) {
    console.error("[Agent Logs Error]", error);
    res.status(500).json({ error: "Failed to fetch agent logs", message: error.message });
  }
});

/**
 * POST /api/agent/insights
 * Run the Admin Insights Agent on a set of reports.
 */
app.post('/api/agent/insights', async (req, res) => {
  try {
    const { reports = [] } = req.body;
    const insights = await processInsights(reports);
    res.json(insights);
  } catch (error) {
    console.error("[Insights Error]", error);
    res.status(500).json({ error: "Insights generation failed", message: error.message });
  }
});

/**
 * POST /api/agent/follow-up
 * Run the Follow-Up Agent on open reports ordered by Min-Heap SLA deadlines.
 */
app.post('/api/agent/follow-up', async (req, res) => {
  try {
    const { reports = [] } = req.body;
    const active = reports.filter((r) => !["Resolved", "Declined"].includes(r.status));
    const results = await processFollowUps(active);
    const escalatedCount = results.filter((r) => r.action === "escalate_to_admin").length;
    const reminderCount = results.filter((r) => r.action === "send_reminder").length;
    const waitingCount = results.filter((r) => r.action === "wait").length;
    res.json({
      processed: results.length,
      escalatedCount,
      reminderCount,
      waitingCount,
      scheduler: "MinHeap Priority Queue (O(log n) SLA ordering)",
      results
    });
  } catch (error) {
    console.error("[Follow-Up Error]", error);
    res.status(500).json({ error: "Follow-up processing failed", message: error.message });
  }
});

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 4001;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = app.listen(port, () => {
    console.log(`Backend Agentic AI service running on http://localhost:${port}`);
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use. Set PORT to another value or stop the existing backend.`);
      process.exit(1);
    }
    console.error(error);
    process.exit(1);
  });
}
