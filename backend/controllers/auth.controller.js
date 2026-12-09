import HttpError from "../src/common/http-error.js";
import config from "../src/config/env.js";
import AuthService from "../services/auth.service.js";

class AuthController {
  static setCookie(res, token) {
    res.cookie("refreshToken", token, {
      httpOnly: true,
      secure: config.isProd, // HTTPS faqat ishlab chiqarish muhitida
      sameSite: 'Lax', // Lax, bu keng tarqalgan xavfsizlik o'lchovidir
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 kun
    });
  }

  async activation(req, res, next) {
    try {
      const userId = req.params.id;
      await AuthService.activation(userId);
      return res.redirect(config.clientUrl);
    } catch (error) {
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const {email, password} = req.body;
      const data = await AuthService.login(email, password);
      AuthController.setCookie(res, data.refreshToken);
      return res.json(data);
    } catch (error) {
      next(error);
    }
  }

  async logout(req, res, next) {
    try {
      const {refreshToken} = req.cookies;
      await AuthService.logout(refreshToken);
      res.clearCookie("refreshToken");
      return res.status(200).json({message: "Successfully logged out"});
    } catch (error) {
      next(error);
    }
  }

  async refresh(req, res, next) {
    try {
      const {refreshToken} = await req.cookies;
      if (!refreshToken) throw HttpError.UnauthorizedError("Refresh token not found");
      const data = await AuthService.refresh(refreshToken);
      AuthController.setCookie(res, data.refreshToken);
      return res.json(data);
    } catch (error) {
      next(error);
    }
  }

  async forgotPassword(req, res, next) {
    try {
      await AuthService.forgotPassword(req.body.email);
      return res.json({success: true});
    } catch (error) {
      next(error);
    }
  }

  async recoveryAccount(req, res, next) {
    try {
      const {token, password} = req.body;
      await AuthService.recoveryAccount(token, password);
      return res.json({success: true});
    } catch (error) {
      next(error);
    }
  }
}

export default new AuthController();
