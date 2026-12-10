import HttpError from "../../common/http-error.js";
import {createdByDay, createdStats} from "../../common/created-stats.js";
import categoryService from "../categories/category.service.js";
import imageService from "../images/image.service.js";
import Product from "./product.model.js";

export const LOW_STOCK = 5;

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

  createdByDay(days = 90) {
    return createdByDay(Product, days);
  }

  async inventoryStats() {
    const now = new Date();
    const [res] = await Product.aggregate([
      {
        $facet: {
          inventory: [
            {
              $group: {
                _id: null,
                value: {$sum: {$multiply: ["$price", "$stock"]}},
                active: {$sum: {$cond: ["$isActive", 1, 0]}},
                inactive: {$sum: {$cond: ["$isActive", 0, 1]}},
                lowStock: {
                  $sum: {$cond: [{$and: [{$gt: ["$stock", 0]}, {$lte: ["$stock", LOW_STOCK]}]}, 1, 0]},
                },
                outOfStock: {$sum: {$cond: [{$eq: ["$stock", 0]}, 1, 0]}},
                onDiscount: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          {$gt: ["$discountPercent", 0]},
                          {$or: [{$not: ["$discountStart"]}, {$lte: ["$discountStart", now]}]},
                          {$or: [{$not: ["$discountEnd"]}, {$gte: ["$discountEnd", now]}]},
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
            {$project: {_id: 0}},
          ],
          byCategory: [
            {
              $group: {
                _id: "$category",
                count: {$sum: 1},
                stock: {$sum: "$stock"},
                value: {$sum: {$multiply: ["$price", "$stock"]}},
              },
            },
            {
              $lookup: {
                from: "categories",
                localField: "_id",
                foreignField: "_id",
                as: "cat",
              },
            },
            {$unwind: "$cat"},
            {$project: {_id: 1, name: "$cat.name", count: 1, stock: 1, value: 1}},
            {$sort: {count: -1}},
          ],
          lowStockItems: [
            {$match: {stock: {$lte: LOW_STOCK}}},
            {$sort: {stock: 1, title: 1}},
            {$limit: 5},
            {$project: {_id: 1, title: 1, stock: 1}},
          ],
        },
      },
    ]);

    return {
      inventory: res.inventory[0] ?? {
        value: 0,
        active: 0,
        inactive: 0,
        lowStock: 0,
        outOfStock: 0,
        onDiscount: 0,
      },
      byCategory: res.byCategory,
      lowStockItems: res.lowStockItems,
    };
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
