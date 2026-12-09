import HttpError from "../../common/http-error.js";
import {createdStats} from "../../common/created-stats.js";
import productService from "../../../services/product.service.js";
import Category from "./category.model.js";

class CategoryService {
  list() {
    return Category.find().sort({createdAt: -1});
  }

  create({name}) {
    return Category.create({name});
  }

  async update(id, {name}) {
    const category = await Category.findByIdAndUpdate(id, {name}, {new: true, runValidators: true});
    if (!category) throw HttpError.NotFoundError("Kategoriya topilmadi");
    return category;
  }

  async remove(id) {
    const products = await productService.countByCategory(id);
    if (products) {
      throw new HttpError(`Kategoriyada ${products} ta mahsulot bor, avval ularni o'chiring yoki ko'chiring`, 409);
    }
    const category = await Category.findByIdAndDelete(id);
    if (!category) throw HttpError.NotFoundError("Kategoriya topilmadi");
  }

  stats() {
    return createdStats(Category);
  }
}

export default new CategoryService();
