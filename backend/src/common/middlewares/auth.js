import HttpError from "../http-error.js";
import {verifyAccessToken} from "../access-token.js";

// Requires `Authorization: Bearer <access token>` and puts { id } into req.user.
export default function requireAuth(req, res, next) {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
  const user = scheme === "Bearer" && token ? verifyAccessToken(token) : null;
  if (!user) return next(HttpError.UnauthorizedError());
  req.user = user;
  next();
}
