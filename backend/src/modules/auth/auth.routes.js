import {Router} from "express";
import requireAuth from "../../common/middlewares/auth.js";
import {validate} from "../../common/middlewares/validate.js";
import {loginLimiter, passwordResetLimiter} from "../../common/middlewares/rate-limit.js";
import * as rules from "./auth.validators.js";
import controller from "./auth.controller.js";

const router = Router();

router.post("/login", loginLimiter, rules.login, validate, controller.login);
router.post("/refresh", controller.refresh);
router.post("/logout", controller.logout);
router.get("/me", requireAuth, controller.me);
router.post("/forgot-password", passwordResetLimiter, rules.forgotPassword, validate, controller.forgotPassword);
router.post("/reset-password", passwordResetLimiter, rules.resetPassword, validate, controller.resetPassword);

export default router;
