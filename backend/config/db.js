import mongoose from "mongoose";
import dns from "dns";
import dnsPromises from "dns/promises";
import { getMongoUri } from "./env.js";
import AppError from "../utils/AppError.js";

mongoose.set("bufferCommands", false);

let connectionPromise = null;

function toDatabaseError(error) {
  return new AppError(`Database connection failed: ${error.message}`, 503);
}

function configureMongoDns(mongoUri) {
  const parsedUri = new URL(mongoUri);
  if (parsedUri.protocol !== "mongodb+srv:") return;

  const servers = (process.env.MONGODB_DNS_SERVERS || "")
    .split(",")
    .map((server) => server.trim())
    .filter(Boolean);

  if (servers.length) {
    dns.setServers(servers);
  }
}

function getConnectionUri() {
  const mongoUri = getMongoUri();
  if (!mongoUri) return "";

  const parsedUri = new URL(mongoUri);
  const configuredDbName = (process.env.MONGODB_DB_NAME || process.env.DB_NAME || "").trim();
  if (configuredDbName && (!parsedUri.pathname || parsedUri.pathname === "/")) {
    parsedUri.pathname = `/${configuredDbName}`;
    return parsedUri.toString();
  }
  if (!parsedUri.pathname || parsedUri.pathname === "/") {
    parsedUri.pathname = "/test";
    return parsedUri.toString();
  }

  return mongoUri;
}

function getSrvRecordName(mongoUri) {
  const parsedUri = new URL(mongoUri);
  if (parsedUri.protocol !== "mongodb+srv:") return "";
  return `_mongodb._tcp.${parsedUri.hostname}`;
}

async function assertSrvRecordResolves(mongoUri) {
  const srvRecord = getSrvRecordName(mongoUri);
  if (!srvRecord) return;

  const timeoutMs = Number(process.env.MONGODB_DNS_TIMEOUT_MS || 8000);
  await Promise.race([
    dnsPromises.resolveSrv(srvRecord),
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`DNS SRV lookup timed out for ${srvRecord}`)), timeoutMs);
    })
  ]);
}

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connectionPromise) return connectionPromise;

  const mongoUri = getConnectionUri();
  if (!mongoUri) {
    throw new AppError("MONGODB_URI is not configured.", 503);
  }

  configureMongoDns(mongoUri);
  connectionPromise = assertSrvRecordResolves(mongoUri).then(() => mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: Number(process.env.MONGODB_TIMEOUT_MS || 15000),
    connectTimeoutMS: Number(process.env.MONGODB_TIMEOUT_MS || 15000),
    socketTimeoutMS: 20000,
    bufferCommands: false
  }))
    .then(() => {
      if (mongoose.connection.readyState !== 1) {
        throw new Error("MongoDB connection did not become ready.");
      }

      console.log(`MongoDB connected: ${mongoose.connection.host}`);
      return mongoose.connection;
    })
    .catch((error) => {
      connectionPromise = null;
      throw toDatabaseError(error);
    });

  return connectionPromise;
}

export async function getDatabaseDiagnostics() {
  const mongoUri = getConnectionUri();
  if (!mongoUri) {
    return { configured: false, ok: false, message: "MONGODB_URI is not configured." };
  }

  const parsedUri = new URL(mongoUri);
  const diagnostics = {
    configured: true,
    ok: false,
    protocol: parsedUri.protocol,
    host: parsedUri.hostname,
    database: parsedUri.pathname.replace("/", "") || "test",
    srvRecord: getSrvRecordName(mongoUri) || null
  };

  try {
    await connectDatabase();
    return {
      ...diagnostics,
      ok: true,
      readyState: mongoose.connection.readyState,
      connectedHost: mongoose.connection.host,
      connectedDatabase: mongoose.connection.name
    };
  } catch (error) {
    return {
      ...diagnostics,
      message: error.message,
      hint: diagnostics.srvRecord
        ? "Your network/DNS is timing out while resolving the MongoDB Atlas SRV record. Try another network, disable VPN/firewall DNS filtering, or use a non-SRV mongodb:// Atlas connection string."
        : "MongoDB connection failed. Check URI, credentials, and Atlas Network Access."
    };
  }
}

export function ensureDatabase(req, res, next) {
  connectDatabase()
    .then(() => next())
    .catch((error) => {
      res.status(503).json({
        message: error.message || "Database connection is unavailable."
      });
    });
}

mongoose.connection.on("error", (error) => {
  console.error("MongoDB connection error:", error.message);
});
