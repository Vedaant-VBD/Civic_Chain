import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { assertJwtConfig } from "../utils/jwt.js";

export const requireAuth = asyncHandler(async (req, res, next) => {
  assertJwtConfig();
  const bearerToken = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.slice(7)
    : null;
  const token = req.cookies.token || bearerToken;

  if (!token) throw new AppError("Authentication is required.", 401);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.offlineUser && process.env.NODE_ENV !== "production") {
      req.user = {
        ...payload.offlineUser,
        toSafeObject() {
          return payload.offlineUser;
        }
      };
      return next();
    }
    if (payload.sub === "offline-admin" && process.env.NODE_ENV !== "production") {
      req.user = {
        id: "offline-admin",
        name: "CivicChain Admin",
        email: (process.env.ADMIN_EMAIL || "admin@civicchain.local").toLowerCase(),
        role: "admin",
        offline: true,
        toSafeObject() {
          return {
            id: this.id,
            name: this.name,
            email: this.email,
            role: this.role,
            offline: this.offline
          };
        }
      };
      return next();
    }
    const user = await User.findById(payload.sub);
    if (!user) throw new AppError("The account associated with this token no longer exists.", 401);
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("Invalid or expired authentication token.", 401);
  }
});

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    throw new AppError("You do not have permission to perform this action.", 403);
  }
  next();
};
