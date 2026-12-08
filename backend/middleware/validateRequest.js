import { validationResult } from "express-validator";

export const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map(({ path, msg }) => ({ field: path, message: msg }));
    return res.status(422).json({
      message: formatted.map((e) => e.message).join(" "),
      errors: formatted
    });
  }
  next();
};
