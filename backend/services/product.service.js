import HttpError from "../src/common/http-error.js";
import productModel from "../models/product.model.js";

class ProductService {
  async getAll() {
    const allProducts = await productModel
      .find()
      .populate("author", "userName")
      .populate("category", "categoryName")
      .sort({createdAt: -1})
    if (!allProducts) throw HttpError.NotFoundError("Mahsulotlar topilmadi!");
    return allProducts;
  }

  async create(product, author) {
    return await productModel.create({
      ...product,
      author,
    });
  }

  async delete(id) {
    const existingProduct = await productModel.findById(id);
    if (!existingProduct) throw HttpError.NotFoundError("Mahsulot topilmadi!");
    return await productModel.findByIdAndDelete(id);
  }

  async edit({author, ...product}, id) { // author is set on create only
    const existingProduct = await productModel.findById(id);
    if (!existingProduct) throw HttpError.NotFoundError("Mahsulot topilmadi");
    return await productModel.findByIdAndUpdate(id, product, {new: true});
  }

  async getOne(id) {
    const product = await productModel.findById(id).populate("category", "categoryName");
    if (!product) throw HttpError.BadRequestError("Mahsulot topilmadi");
    return product;
  }
}

export default new ProductService();
