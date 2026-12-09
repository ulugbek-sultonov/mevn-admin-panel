import mongoose from "mongoose";
import config from "./config/env.js";
import app from "./app.js";

// Vercel function entry (api/index.js re-exports it). A warm instance keeps one MongoDB
// connection for all its requests; a failed attempt is retried on the next request.
let connecting;

export default async function handler(req, res) {
  connecting ??= mongoose.connect(config.dbUrl).catch((error) => {
    connecting = undefined;
    throw error;
  });
  await connecting;
  return app(req, res);
}
