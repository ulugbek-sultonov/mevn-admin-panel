import {Schema, model} from "mongoose";

const categorySchema = new Schema(
  {
    // The unique index, not a lookup in code, keeps names unique: a duplicate
    // becomes error 11000, which the error handler turns into 409.
    name: {type: String, required: true, trim: true, unique: true, maxlength: 100},
  },
  {timestamps: true, versionKey: false}
);

export default model("Category", categorySchema);
