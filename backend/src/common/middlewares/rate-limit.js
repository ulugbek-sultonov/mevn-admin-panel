import rateLimit from "express-rate-limit";
import HttpError from "../http-error.js";

// ponytail: in-memory counters per IP, fine for one process. Behind a reverse proxy
// set app.set("trust proxy", 1), or every client shares the proxy's IP.
const limiter = (options) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(new HttpError("Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring", 429)),
    ...options,
  });

// Password guessing: only failed logins count.
export const loginLimiter = limiter({limit: 10, skipSuccessfulRequests: true});

// Reset mails and reset attempts: every request counts, so the mailbox can't be flooded.
export const passwordResetLimiter = limiter({limit: 5});
