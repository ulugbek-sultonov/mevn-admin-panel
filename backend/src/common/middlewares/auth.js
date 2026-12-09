import HttpError from "../http-error.js";
import tokenService from "../../../services/token.service.js";

export default function (req, res, next) {
  try {
    const authorizationHeader = req.headers.authorization;
    if (!authorizationHeader) return next(HttpError.UnauthorizedError());

    const accessToken = authorizationHeader.split(" ")[1];
    if (!accessToken) return next(HttpError.UnauthorizedError());

    const userData = tokenService.validateAccessToken(accessToken);
    if (!userData) return next(HttpError.UnauthorizedError());

    req.user = userData;
    next();
  } catch (error) {
    return next(HttpError.UnauthorizedError());
  }
}
