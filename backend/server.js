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
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false }));

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'civicchain-verifier',
    endpoint: '/api/verify-report',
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

app.post('/api/verify-report', (req, res) => {
  const result = verifyInitialReport(req.body || {});
  console.log(JSON.stringify({ type: "report-verification", ...result.diagnostics, approved: result.approved }));
  const { diagnostics, ...response } = result;
  res.json(response);
});

app.post('/api/verify-resolution', (req, res) => {
  res.json(verifyResolution(req.body || {}));
});

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 4001;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = app.listen(port, () => {
    console.log(`Backend AI service running on http://localhost:${port}`);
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
