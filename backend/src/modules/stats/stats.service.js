import categoryService from "../categories/category.service.js";
import productService from "../../../services/product.service.js";
import imageService from "../images/image.service.js";

class StatsService {
  async get() {
    const [products, categories, images] = await Promise.all([
      productService.stats(),
      categoryService.stats(),
      imageService.stats(),
    ]);
    return {products, categories, images};
  }
}

export default new StatsService();
