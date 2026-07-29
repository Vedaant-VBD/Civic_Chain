import { Router } from "express";
import { body } from "express-validator";
import { createAuthority, getMe, googleLogin, login, logout, signup } from "../controllers/authController.js";
import { ensureDatabase } from "../config/db.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";

const router = Router();

const emailValidation = body("email").trim().isEmail().withMessage("A valid email is required.").normalizeEmail();
const passwordValidation = body("password")
  .isString().withMessage("Password is required.")
  .isLength({ min: 8, max: 72 }).withMessage("Password must be 8 to 72 characters long.");

router.post("/logout", logout);

router.post("/signup", [
  ensureDatabase,
  body("name").trim().isLength({ min: 2, max: 100 }).withMessage("Name must be 2 to 100 characters long."),
  emailValidation,
  passwordValidation,
  validateRequest
], signup);

router.post("/login", [emailValidation, passwordValidation, validateRequest], login);
router.post("/google", [body("idToken").isString().notEmpty().withMessage("Google ID token is required."), validateRequest], googleLogin);
router.get("/me", requireAuth, getMe);
router.post("/authorities", [
  requireAuth,
  requireRole("admin"),
  ensureDatabase,
  body("name").trim().isLength({ min: 2, max: 100 }).withMessage("Name must be 2 to 100 characters long."),
  emailValidation,
  passwordValidation,
  body("authorityType").optional().isIn(["government", "rwa", "other"]).withMessage("Authority type must be government, rwa, or other."),
  body("jurisdiction").optional().trim().isLength({ max: 140 }).withMessage("Jurisdiction must be 140 characters or fewer."),
  validateRequest
], createAuthority);

export default router;
