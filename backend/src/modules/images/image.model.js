import {Schema, model} from "mongoose";
import {viewUrl} from "../../integrations/storage.js";

const imageSchema = new Schema(
  {
    fileId: {type: String, required: true, unique: true},
    uploadedBy: {type: Schema.Types.ObjectId, ref: "User"},
  },
  {
    timestamps: true,
    versionKey: false,
    // The URL is derived, not stored, so a new endpoint or bucket never leaves stale links.
    toJSON: {virtuals: true, transform: (doc, ret) => void delete ret.id},
  }
);

imageSchema.virtual("url").get(function () {
  return viewUrl(this.fileId);
});

export default model("Images", imageSchema);
