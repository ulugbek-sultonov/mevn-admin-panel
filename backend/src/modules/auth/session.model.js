import {Schema, model} from "mongoose";

// One row per signed-in device. The refresh token itself is a random string kept only
// in the browser's httpOnly cookie; the database stores its SHA-256, so a leaked
// database holds no usable tokens.
const sessionSchema = new Schema(
  {
    user: {type: Schema.Types.ObjectId, ref: "User", required: true, index: true},
    tokenHash: {type: String, required: true, unique: true},
    // Set when the token was exchanged for a new one. Presenting it again later
    // means it was copied, so every session of the user is closed.
    rotatedAt: {type: Date, default: null},
    userAgent: {type: String, maxlength: 300},
    // TTL index: MongoDB deletes the row once this date passes.
    expiresAt: {type: Date, required: true, index: {expires: 0}},
  },
  {timestamps: true, versionKey: false}
);

export default model("Session", sessionSchema);
