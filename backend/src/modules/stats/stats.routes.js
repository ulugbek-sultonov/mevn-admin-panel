import {Router} from "express";
import requireAuth from "../../common/middlewares/auth.js";
import statsService from "./stats.service.js";

const router = Router();

// ponytail: one handler, so no controller file
router.get("/", requireAuth, async (req, res) => {
  res.json(await statsService.get());
});

export default router;
