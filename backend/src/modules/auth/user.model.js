import {Schema, model} from "mongoose";

const userSchema = new Schema(
  {
    userName: {type: String, required: true, trim: true, maxlength: 100},
    email: {type: String, required: true, unique: true, trim: true, lowercase: true},
    // select: false keeps the hash out of every query unless asked for with "+password".
    password: {type: String, required: true, select: false},
    resetTokenHash: {type: String, select: false},
    resetTokenExpires: {type: Date, select: false},
  },
  {
    timestamps: true,
    versionKey: false,
    // The public shape the frontend expects (IUser), whatever else the document holds.
    toJSON: {transform: (doc, ret) => ({id: String(ret._id), userName: ret.userName, email: ret.email})},
  }
);

export default model("User", userSchema);
