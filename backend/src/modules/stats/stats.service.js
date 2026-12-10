import categoryService from "../categories/category.service.js";
import productService from "../products/product.service.js";
import imageService from "../images/image.service.js";

const STATS_DAYS = 90;

function mergeByDay(prodRows, imgRows) {
  const map = new Map();
  for (const {date, count} of prodRows) {
    map.set(date, {date, products: count, images: 0});
  }
  for (const {date, count} of imgRows) {
    const entry = map.get(date) ?? {date, products: 0, images: 0};
    entry.images = count;
    map.set(date, entry);
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

class StatsService {
  async get() {
    const [products, categories, images, productInventory, prodByDay, imgByDay] = await Promise.all([
      productService.stats(),
      categoryService.stats(),
      imageService.stats(),
      productService.inventoryStats(),
      productService.createdByDay(STATS_DAYS),
      imageService.createdByDay(STATS_DAYS),
    ]);
    return {
      products,
      categories,
      images,
      ...productInventory,
      createdByDay: mergeByDay(prodByDay, imgByDay),
    };
  }
}

export default new StatsService();
