import jwt from "jsonwebtoken";
import config from "../config/env.js";

const TTL = "15m";

export function signAccessToken(user) {
  return jwt.sign({id: String(user._id), role: user.role}, config.jwt.accessSecret, {expiresIn: TTL});
}

export function verifyAccessToken(token) {
  try {
    const {id, role} = jwt.verify(token, config.jwt.accessSecret);
    return id ? {id, role} : null;
  } catch {
    return null;
  }
}
