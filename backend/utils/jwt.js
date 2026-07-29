import jwt from "jsonwebtoken";

export function assertJwtConfig() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }
  if (process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters long.");
  }
}

export const createToken = (userId, extraClaims = {}) => {
  assertJwtConfig();
  return jwt.sign({ sub: userId, ...extraClaims }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
};

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true" || process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/"
});

export const sendAuthResponse = (res, user, statusCode = 200) => {
  const safeUser = typeof user.toSafeObject === "function" ? user.toSafeObject() : user;
  const token = createToken(user.id, safeUser.offline && process.env.NODE_ENV !== "production" ? { offlineUser: safeUser } : {});
  res.status(statusCode).cookie("token", token, getCookieOptions()).json({ user: safeUser });
};

export const clearAuthCookie = (res) =>
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true" || process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/"
  });
