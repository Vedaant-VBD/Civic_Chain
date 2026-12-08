import bcrypt from "bcrypt";
import { OAuth2Client } from "google-auth-library";
import { connectDatabase } from "../config/db.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { clearAuthCookie, sendAuthResponse } from "../utils/jwt.js";

const googleClient = new OAuth2Client();
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@civicchain.local").toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@123456";
const DB_CONNECT_TIMEOUT_MS = Number(process.env.ADMIN_DB_TIMEOUT_MS || 5000);

// Dev-only in-memory user store when MongoDB Atlas is unreachable (e.g., offline demo / DNS block)
const offlineUsers = new Map();

function cleanEnvValue(value) {
  return (value || "").trim().replace(/^['"]|['"]$/g, "");
}

function getGoogleAudiences() {
  return [
    cleanEnvValue(process.env.GOOGLE_CLIENT_ID),
    cleanEnvValue(process.env.VITE_GOOGLE_CLIENT_ID)
  ].filter(Boolean).filter((value, index, values) => values.indexOf(value) === index);
}

function withTimeout(promise, timeoutMs, message) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new AppError(message, 503)), timeoutMs);
    })
  ]);
}

async function tryConnectDatabase(label) {
  try {
    await withTimeout(connectDatabase(), DB_CONNECT_TIMEOUT_MS, `MongoDB did not respond in time for ${label}.`);
    return { connected: true, error: null };
  } catch (error) {
    if (process.env.NODE_ENV === "production") throw error;
    return { connected: false, error };
  }
}

function toSafeOfflineUser(record) {
  const { passwordHash, ...safe } = record;
  return safe;
}

function inferDepartmentFromText(text) {
  const t = (text || "").toLowerCase();
  if (/jal|water|sewage|drain|pipe|bwssb/.test(t)) return "water";
  if (/pwd|road|pothole|highway|public works/.test(t)) return "pothole";
  if (/sanitation|garbage|waste|mcd|swachh|clean/.test(t)) return "garbage";
  if (/electric|bses|bescom|light|power|discom/.test(t)) return "streetlight";
  if (/traffic|police|transport|rto/.test(t)) return "traffic";
  if (/pollution|environment|dpcc|cpcb|air/.test(t)) return "pollution";
  return "all";
}

function parseOptionalNumber(val) {
  if (val === "" || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

export async function getRegisteredAuthorities() {
  const results = [];
  for (const record of offlineUsers.values()) {
    if (record.role === "authority") {
      results.push(toSafeOfflineUser(record));
    }
  }

  try {
    if (User.db?.readyState === 1) {
      const dbAuthorities = await User.find({ role: "authority" }).lean();
      for (const auth of dbAuthorities) {
        if (!results.some((r) => r.email === auth.email)) {
          results.push({
            id: String(auth._id),
            name: auth.name,
            email: auth.email,
            role: auth.role,
            authorityType: auth.authorityType,
            department: auth.department || inferDepartmentFromText(`${auth.name} ${auth.jurisdiction}`),
            city: auth.city || "",
            ward: auth.ward || "",
            jurisdiction: auth.jurisdiction || "",
            latitude: auth.latitude ?? null,
            longitude: auth.longitude ?? null,
            serviceRadiusKm: auth.serviceRadiusKm || 10
          });
        }
      }
    }
  } catch {
    // Offline fallback already populated
  }
  return results;
}

export const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase();
  const db = await tryConnectDatabase("signup");

  if (!db.connected) {
    if (normalizedEmail === ADMIN_EMAIL || offlineUsers.has(normalizedEmail)) {
      throw new AppError("An account with this email already exists.", 409);
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const offlineRecord = {
      id: `offline-user-${Date.now()}`,
      name,
      email: normalizedEmail,
      passwordHash,
      provider: "local",
      role: "user",
      points: 0,
      offline: true,
      dbWarning: db.error.message
    };
    offlineUsers.set(normalizedEmail, offlineRecord);
    return sendAuthResponse(res, toSafeOfflineUser(offlineRecord), 201);
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) throw new AppError("An account with this email already exists.", 409);

  const user = await User.create({ name, email: normalizedEmail, password, provider: "local", role: "user" });
  sendAuthResponse(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase();
  const db = await tryConnectDatabase("login");

  if (normalizedEmail === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    if (!db.connected) {
      return sendAuthResponse(res, {
        id: "offline-admin",
        name: "CivicChain Admin",
        email: ADMIN_EMAIL,
        role: "admin",
        offline: true,
        dbWarning: db.error.message
      });
    }

    let admin = await User.findOne({ email: ADMIN_EMAIL }).select("+password");
    if (!admin) {
      admin = await User.create({
        name: "CivicChain Admin",
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        provider: "local",
        role: "admin"
      });
      admin = await User.findById(admin.id).select("+password");
    }

    admin.name = "CivicChain Admin";
    admin.provider = "local";
    admin.role = "admin";
    if (!admin.password || !(await admin.comparePassword(ADMIN_PASSWORD))) {
      admin.password = ADMIN_PASSWORD;
    }
    await admin.save();
    return sendAuthResponse(res, admin);
  }

  if (!db.connected) {
    const offlineRecord = offlineUsers.get(normalizedEmail);
    if (!offlineRecord || !(await bcrypt.compare(password, offlineRecord.passwordHash))) {
      throw new AppError("Invalid email or password.", 401);
    }
    return sendAuthResponse(res, toSafeOfflineUser(offlineRecord));
  }

  const user = await User.findOne({ email: normalizedEmail }).select("+password");
  if (!user?.password || !(await user.comparePassword(password))) {
    throw new AppError("Invalid email or password.", 401);
  }
  sendAuthResponse(res, user);
});

export const googleLogin = asyncHandler(async (req, res) => {
  const googleAudiences = getGoogleAudiences();
  if (!googleAudiences.length) throw new AppError("Google OAuth is not configured.", 503);

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: req.body.idToken,
      audience: googleAudiences
    });
    payload = ticket.getPayload();
  } catch (error) {
    console.error("Google token verification failed:", error.message);
    throw new AppError(`Google token could not be verified: ${error.message}`, 401);
  }

  if (!payload?.sub || !payload.email || !payload.email_verified) {
    throw new AppError("Google account does not provide a verified email address.", 401);
  }

  const db = await tryConnectDatabase("Google login");
  if (!db.connected) {
    return sendAuthResponse(res, {
      id: `offline-google-${payload.sub}`,
      name: payload.name || payload.email.split("@")[0],
      email: payload.email.toLowerCase(),
      role: "user",
      provider: "google",
      profileImage: payload.picture || null,
      offline: true,
      dbWarning: db.error.message
    });
  }

  let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email: payload.email.toLowerCase() }] });
  if (user) {
    if (!user.googleId) {
      user.googleId = payload.sub;
      user.provider = "google";
      user.profileImage ||= payload.picture || null;
      await user.save();
    }
  } else {
    user = await User.create({
      name: payload.name || payload.email.split("@")[0],
      email: payload.email.toLowerCase(),
      googleId: payload.sub,
      provider: "google",
      role: "user",
      profileImage: payload.picture || null
    });
  }

  sendAuthResponse(res, user);
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeObject() });
});

export const logout = (req, res) => {
  clearAuthCookie(res);
  res.status(204).send();
};

export const listAuthorities = asyncHandler(async (req, res) => {
  const authorities = await getRegisteredAuthorities();
  res.json({ authorities });
});

export const createAuthority = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    authorityType = "government",
    department,
    city = "",
    ward = "",
    jurisdiction = "",
    latitude,
    longitude,
    serviceRadiusKm = 10
  } = req.body;
  const normalizedEmail = email.toLowerCase();
  const resolvedDepartment = department || inferDepartmentFromText(`${name} ${jurisdiction}`);
  const parsedLat = parseOptionalNumber(latitude);
  const parsedLng = parseOptionalNumber(longitude);
  const parsedRadius = parseOptionalNumber(serviceRadiusKm) || 10;

  const db = await tryConnectDatabase("authority creation");

  if (!db.connected) {
    if (normalizedEmail === ADMIN_EMAIL || offlineUsers.has(normalizedEmail)) {
      throw new AppError("An account with this email already exists.", 409);
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const offlineRecord = {
      id: `offline-authority-${Date.now()}`,
      name,
      email: normalizedEmail,
      passwordHash,
      provider: "local",
      role: "authority",
      authorityType,
      department: resolvedDepartment,
      city: city.trim(),
      ward: ward.trim(),
      jurisdiction: jurisdiction.trim(),
      latitude: parsedLat,
      longitude: parsedLng,
      serviceRadiusKm: parsedRadius,
      offline: true,
      dbWarning: db.error.message
    };
    offlineUsers.set(normalizedEmail, offlineRecord);
    return res.status(201).json({ authority: toSafeOfflineUser(offlineRecord) });
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) throw new AppError("An account with this email already exists.", 409);

  const authority = await User.create({
    name,
    email: normalizedEmail,
    password,
    provider: "local",
    role: "authority",
    authorityType,
    department: resolvedDepartment,
    city: city.trim(),
    ward: ward.trim(),
    jurisdiction: jurisdiction.trim(),
    latitude: parsedLat,
    longitude: parsedLng,
    serviceRadiusKm: parsedRadius
  });
  res.status(201).json({ authority: authority.toSafeObject() });
});
