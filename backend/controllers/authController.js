import { OAuth2Client } from "google-auth-library";
import { connectDatabase } from "../config/db.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { clearAuthCookie, sendAuthResponse } from "../utils/jwt.js";

const googleClient = new OAuth2Client();
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@civicchain.local").toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@123456";
const ADMIN_DB_TIMEOUT_MS = Number(process.env.ADMIN_DB_TIMEOUT_MS || 20000);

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

export const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) throw new AppError("An account with this email already exists.", 409);

  const user = await User.create({ name, email: normalizedEmail, password, provider: "local", role: "user" });
  sendAuthResponse(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase();
  if (normalizedEmail === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    try {
      await withTimeout(connectDatabase(), ADMIN_DB_TIMEOUT_MS, "MongoDB did not respond in time for admin login.");
    } catch (error) {
      if (process.env.NODE_ENV === "production") throw error;
      return sendAuthResponse(res, {
        id: "offline-admin",
        name: "CivicChain Admin",
        email: ADMIN_EMAIL,
        role: "admin",
        offline: true,
        dbWarning: error.message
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

  await connectDatabase();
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

  try {
    await withTimeout(connectDatabase(), ADMIN_DB_TIMEOUT_MS, "MongoDB did not respond in time for Google login.");
  } catch (error) {
    if (process.env.NODE_ENV === "production") throw error;
    return sendAuthResponse(res, {
      id: `offline-google-${payload.sub}`,
      name: payload.name || payload.email.split("@")[0],
      email: payload.email.toLowerCase(),
      role: "user",
      provider: "google",
      profileImage: payload.picture || null,
      offline: true,
      dbWarning: error.message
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

export const createAuthority = asyncHandler(async (req, res) => {
  const { name, email, password, authorityType = "government", jurisdiction = "" } = req.body;
  const normalizedEmail = email.toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) throw new AppError("An account with this email already exists.", 409);

  const authority = await User.create({
    name,
    email: normalizedEmail,
    password,
    provider: "local",
    role: "authority",
    authorityType,
    jurisdiction
  });
  res.status(201).json({ authority: authority.toSafeObject() });
});
