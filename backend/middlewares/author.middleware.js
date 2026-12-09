import HttpError from "../src/common/http-error.js";
import productModel from "../models/product.model.js";

export default async function (req, res, next) {
  try {
    const product = await productModel.findById(req.params.id);
    const authorId = req.user.id;
    if (product.author.toString() !== authorId) {
      return next(
        HttpError.BadRequestError("Faqat muallif o'zgartira olishi mumkin")
      );
    }
    next();
  } catch (error) {
    return next(HttpError.BadRequestError("Only author can edit this product"));
  }
}

