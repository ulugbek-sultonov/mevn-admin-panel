import config from "../../config/env.js";
import * as storage from "../../integrations/storage.js";
import authService from "../auth/auth.service.js";
import Category from "../categories/category.model.js";
import Image from "../images/image.model.js";
import Product from "../products/product.model.js";
import {DEMO_CATEGORIES, DEMO_PRODUCTS} from "./demo.data.js";

// ponytail: the demo wipes and rebuilds the whole catalogue, so it talks to the models
// directly instead of going through each module's service one record at a time.

export const demoEnabled = () => Boolean(config.demo.email && config.demo.password);

/**
 * Replaces all products, categories and images with the sample catalogue and resets the
 * demo account's password (which also signs visitors out). Only for a demo database.
 */
export async function resetDemo() {
  if (!demoEnabled()) throw new Error("DEMO_EMAIL and DEMO_PASSWORD are not set");

  const images = await Image.find({}, {fileId: 1});
  await Product.deleteMany({});
  await Promise.all([Category.deleteMany({}), Image.deleteMany({})]);
  await Promise.all(images.map(({fileId}) => storage.remove(fileId).catch(() => {}))); // already gone is fine

  const {user} = await authService.upsertUser({
    email: config.demo.email.toLowerCase(),
    userName: "Demo",
    password: config.demo.password,
  });

  const categories = await Category.insertMany(DEMO_CATEGORIES.map((name) => ({name})));
  const categoryId = Object.fromEntries(categories.map((c) => [c.name, c._id]));

  const products = await Promise.all(
    DEMO_PRODUCTS.map(async ({svg, category, title, ...rest}) => {
      const fileId = await storage.upload(Buffer.from(svg), `${title}.svg`);
      const image = await Image.create({fileId, uploadedBy: user._id});
      return {...rest, title, category: categoryId[category], image: image._id, createdBy: user._id};
    })
  );
  await Product.insertMany(products);

  return {categories: categories.length, products: products.length};
}
