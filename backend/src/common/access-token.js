import jwt from "jsonwebtoken";
import config from "../config/env.js";

// Short-lived JWT sent in the Authorization header. Refresh tokens are not JWTs
// (see modules/auth/session.model.js).
const TTL = "15m";

export function signAccessToken(userId) {
  return jwt.sign({id: String(userId)}, config.jwt.accessSecret, {expiresIn: TTL});
}

/** Returns { id } for a valid token, otherwise null. */
export function verifyAccessToken(token) {
  try {
    const {id} = jwt.verify(token, config.jwt.accessSecret);
    return id ? {id} : null;
  } catch {
    return null;
  }
}
