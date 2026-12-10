import HttpError from "../../common/http-error.js";
import {createdByDay, createdStats} from "../../common/created-stats.js";
import * as storage from "../../integrations/storage.js";
import productService from "../products/product.service.js";
import Image from "./image.model.js";

class ImageService {
  async list({skip, limit}) {
    const [items, total] = await Promise.all([
      Image.find().sort({createdAt: -1}).skip(skip).limit(limit),
      Image.countDocuments(),
    ]);
    return {items, total};
  }

  async create(file, userId) {
    const fileId = await storage.upload(file.buffer, file.originalname);
    try {
      return await Image.create({fileId, uploadedBy: userId});
    } catch (error) {
      // Don't leave a file in the bucket that nothing points to.
      await storage.remove(fileId).catch((e) => console.error(`Orphan file ${fileId}:`, e.message));
      throw error;
    }
  }

  async remove(id) {
    const image = await Image.findById(id);
    if (!image) throw HttpError.NotFoundError("Rasm topilmadi");

    const products = await productService.countByImage(image._id);
    if (products) throw new HttpError(`Rasm ${products} ta mahsulotda ishlatilmoqda`, 409);

    // Record first: a file left in the bucket is harmless, a record without a file is a broken link.
    await image.deleteOne();
    await storage.remove(image.fileId).catch((e) => console.error(`Orphan file ${image.fileId}:`, e.message));
  }

  async exists(id) {
    return Boolean(await Image.exists({_id: id}));
  }

  stats() {
    return createdStats(Image);
  }

  createdByDay(days = 90) {
    return createdByDay(Image, days);
  }
}

export default new ImageService();
