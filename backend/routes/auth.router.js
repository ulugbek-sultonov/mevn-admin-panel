import express from "express";
import authController from "../controllers/auth.controller.js";
import {loginValidator} from "../validators/auth.validator.js";
import {validate} from "../middlewares/validate.middleware.js";

const router = express.Router();
router.get("/activation/:id", authController.activation);
router.post("/login", loginValidator, validate, authController.login);
router.post("/logout", authController.logout);
router.get("/refresh", authController.refresh);
router.post("/forgot-password", authController.forgotPassword);
router.put("/recovery-account", authController.recoveryAccount);

export default router;
