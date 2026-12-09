import {Schema, model} from "mongoose";

const productSchema = new Schema(
  {
    title: {type: String, required: true, trim: true, maxlength: 200},
    description: {type: String, required: true, trim: true, maxlength: 5000},
    category: {type: Schema.Types.ObjectId, ref: "Category", required: true, index: true},
    image: {type: Schema.Types.ObjectId, ref: "Images", required: true, index: true},
    price: {type: Number, required: true, min: 0},
    size: {type: String, required: true, trim: true, maxlength: 50},
    stock: {type: Number, required: true, min: 0, default: 0},
    isActive: {type: Boolean, default: true},
    discountPercent: {type: Number, min: 0, max: 100, default: 0},
    discountStart: {type: Date, default: null},
    discountEnd: {
      type: Date,
      default: null,
      validate: {
        validator(end) {
          return !end || !this.discountStart || end >= this.discountStart;
        },
        message: "Chegirma tugash sanasi boshlanishidan oldin bo'lmasin",
      },
    },
    // Audit only: any signed-in user may edit any product.
    createdBy: {type: Schema.Types.ObjectId, ref: "User"},
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {virtuals: true, transform: (doc, ret) => void delete ret.id},
  }
);

// Computed on read, so it never goes stale when the discount window opens or closes.
// Either date may be empty: no start means "from now", no end means "until changed".
productSchema.virtual("discountedPrice").get(function () {
  const now = new Date();
  const active =
    this.discountPercent > 0 &&
    (!this.discountStart || this.discountStart <= now) &&
    (!this.discountEnd || now <= this.discountEnd);
  return active ? Math.round(this.price * (100 - this.discountPercent)) / 100 : null;
});

export default model("Product", productSchema);
