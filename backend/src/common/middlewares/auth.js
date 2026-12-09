import HttpError from "../http-error.js";
import {verifyAccessToken} from "../access-token.js";
import {can} from "../permissions.js";

// Requires `Authorization: Bearer <access token>` and puts { id, role } into req.user.
export default function requireAuth(req, res, next) {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
  const user = scheme === "Bearer" && token ? verifyAccessToken(token) : null;
  if (!user) return next(HttpError.UnauthorizedError());
  req.user = user;
  next();
}

// requireAuth, then 403 unless the user's role grants `permission` (see common/permissions.js).
export function requirePermission(permission) {
  return (req, res, next) =>
    requireAuth(req, res, (error) => {
      if (error) return next(error);
      if (!can(req.user.role, permission)) return next(HttpError.ForbiddenError());
      next();
    });
}
