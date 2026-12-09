import HttpError from "../../common/http-error.js";
import {createdStats} from "../../common/created-stats.js";
import categoryService from "../categories/category.service.js";
import imageService from "../images/image.service.js";
import Product from "./product.model.js";

const populate = [
  {path: "category", select: "name"},
  {path: "image", select: "fileId"},
  {path: "createdBy", select: "userName"},
];

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

class ProductService {
  async list({skip, limit, category, q}) {
    const filter = {};
    if (category) filter.category = category;
    if (q) filter.title = {$regex: escapeRegex(q), $options: "i"};

    const [items, total] = await Promise.all([
      Product.find(filter).sort({createdAt: -1}).skip(skip).limit(limit).populate(populate),
      Product.countDocuments(filter),
    ]);
    return {items, total};
  }

  async get(id) {
    const product = await Product.findById(id).populate(populate);
    if (!product) throw HttpError.NotFoundError("Mahsulot topilmadi");
    return product;
  }

  async create(data, userId) {
    await this.#assertRefsExist(data);
    const product = await Product.create({...data, createdBy: userId});
    return product.populate(populate);
  }

  async update(id, data) {
    const product = await Product.findById(id);
    if (!product) throw HttpError.NotFoundError("Mahsulot topilmadi");
    await this.#assertRefsExist(data);
    // save() rather than findByIdAndUpdate, so validators see the whole document
    // (discountEnd is checked against the stored discountStart).
    await product.set(data).save();
    return product.populate(populate);
  }

  async remove(id) {
    const product = await Product.findByIdAndDelete(id);
    if (!product) throw HttpError.NotFoundError("Mahsulot topilmadi");
  }

  countByCategory(categoryId) {
    return Product.countDocuments({category: categoryId});
  }

  countByImage(imageId) {
    return Product.countDocuments({image: imageId});
  }

  stats() {
    return createdStats(Product);
  }

  async #assertRefsExist({category, image}) {
    const [categoryFound, imageFound] = await Promise.all([
      category === undefined || categoryService.exists(category),
      image === undefined || imageService.exists(image),
    ]);
    const missing = [!categoryFound && "category", !imageFound && "image"].filter(Boolean);
    if (missing.length) {
      throw HttpError.BadRequestError("Bog'langan yozuv topilmadi", {fields: missing});
    }
  }
}

export default new ProductService();
