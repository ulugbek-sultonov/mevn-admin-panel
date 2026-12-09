import {Schema, model} from "mongoose";

const productSchema = new Schema(
  {
    author: {type: Schema.ObjectId, ref: "User"},
    title: {type: String, required: true},
    description: {type: String, required: true},
    pictureUrl: {type: String, required: true},
    price: {type: Number, required: true},
    size: {type: String, required: true},
    category: {type: Schema.ObjectId, ref: "Category", required: true}, // Kategoriya ID'si
    stock: {type: Number, default: 0, required: true},
    status: {type: Boolean, default: true},
    discount: {type: Number, default: 0},
    discountedPrice: {type: Number},
    discountStart: {type: Date, default: null}, // Majburiy emas
    discountEnd: {type: Date, default: null}, // Majburiy emas
  },
  {
    timestamps: true,
  }
);

const productModel = model("Product", productSchema);

export default productModel;
