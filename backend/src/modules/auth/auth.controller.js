import {matchedData} from "express-validator";
import config from "../../config/env.js";
import authService, {REFRESH_TTL} from "./auth.service.js";

const COOKIE = "refreshToken";
// Sent only to /api/auth, never to the rest of the API; unreadable from JavaScript.
const cookieOptions = {httpOnly: true, secure: config.isProd, sameSite: "lax", path: "/api/auth"};

// The refresh token goes to the cookie only; the body carries { user, accessToken }.
function sendSession(res, {user, accessToken, refreshToken}) {
  res.cookie(COOKIE, refreshToken, {...cookieOptions, maxAge: REFRESH_TTL});
  res.json({user, accessToken});
}

class AuthController {
  async login(req, res) {
    // ponytail: drops the cookie the pre-phase-5 backend set on path "/"; remove after 2027-01.
    res.clearCookie(COOKIE, {path: "/"});
    sendSession(res, await authService.login(matchedData(req), req.get("user-agent")));
  }

  async refresh(req, res) {
    try {
      sendSession(res, await authService.refresh(req.cookies[COOKIE], req.get("user-agent")));
    } catch (error) {
      res.clearCookie(COOKIE, cookieOptions);
      throw error;
    }
  }

  async logout(req, res) {
    await authService.logout(req.cookies[COOKIE]);
    res.clearCookie(COOKIE, cookieOptions);
    res.status(204).end();
  }

  async me(req, res) {
    res.json(await authService.me(req.user.id));
  }

  async forgotPassword(req, res) {
    await authService.forgotPassword(matchedData(req));
    res.status(204).end();
  }

  async resetPassword(req, res) {
    await authService.resetPassword(matchedData(req));
    res.status(204).end();
  }
}

export default new AuthController();
