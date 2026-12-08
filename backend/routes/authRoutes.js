import { Router } from "express";
import { body } from "express-validator";
import { createAuthority, getMe, googleLogin, listAuthorities, login, logout, signup } from "../controllers/authController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";

const router = Router();

const emailValidation = body("email").trim().isEmail().withMessage("A valid email is required.").normalizeEmail();
const passwordValidation = body("password")
  .isString().withMessage("Password is required.")
  .isLength({ min: 8, max: 72 }).withMessage("Password must be 8 to 72 characters long.");

router.post("/logout", logout);

router.post("/signup", [
  body("name").trim().isLength({ min: 2, max: 100 }).withMessage("Name must be 2 to 100 characters long."),
  emailValidation,
  passwordValidation,
  validateRequest
], signup);

router.post("/login", [emailValidation, passwordValidation, validateRequest], login);
router.post("/google", [body("idToken").isString().notEmpty().withMessage("Google ID token is required."), validateRequest], googleLogin);
router.get("/me", requireAuth, getMe);
router.get("/authorities", requireAuth, requireRole("admin"), listAuthorities);
router.post("/authorities", [
  requireAuth,
  requireRole("admin"),
  body("name").trim().isLength({ min: 2, max: 100 }).withMessage("Name must be 2 to 100 characters long."),
  emailValidation,
  passwordValidation,
  body("authorityType").optional().isIn(["government", "rwa", "other"]).withMessage("Authority type must be government, rwa, or other."),
  body("department").optional().isIn(["garbage", "pothole", "traffic", "streetlight", "water", "pollution", "all"]).withMessage("Select a valid department category."),
  body("city").optional().trim().isLength({ max: 80 }).withMessage("City must be 80 characters or fewer."),
  body("ward").optional().trim().isLength({ max: 60 }).withMessage("Ward must be 60 characters or fewer."),
  body("jurisdiction").optional().trim().isLength({ max: 140 }).withMessage("Jurisdiction must be 140 characters or fewer."),
  body("latitude").optional({ nullable: true }).isFloat({ min: -90, max: 90 }).withMessage("Latitude must be between -90 and 90."),
  body("longitude").optional({ nullable: true }).isFloat({ min: -180, max: 180 }).withMessage("Longitude must be between -180 and 180."),
  body("serviceRadiusKm").optional().isFloat({ min: 0.5, max: 100 }).withMessage("Service radius must be between 0.5 and 100 km."),
  validateRequest
], createAuthority);

export default router;
