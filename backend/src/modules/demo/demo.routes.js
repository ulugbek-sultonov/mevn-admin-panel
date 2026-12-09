import {Router} from "express";
import config from "../../config/env.js";
import HttpError from "../../common/http-error.js";
import {resetDemo} from "./demo.service.js";

const router = Router();

// The demo account is meant to be public: the login page shows it to portfolio visitors.
router.get("/account", (req, res) => {
  res.json({email: config.demo.email, password: config.demo.password});
});

// Called once a day by Vercel Cron (vercel.json), which sends "Authorization: Bearer <CRON_SECRET>".
router.get("/reset", async (req, res) => {
  const secret = config.demo.cronSecret;
  if (!secret || req.get("authorization") !== `Bearer ${secret}`) throw HttpError.UnauthorizedError();
  res.json(await resetDemo());
});

export default router;
