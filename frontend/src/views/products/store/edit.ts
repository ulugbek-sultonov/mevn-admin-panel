import { defineStore } from "pinia";
import { ref } from "vue";
import { CategoryService } from "@/services/category.service";
import { ImageService } from "@/services/image.service";
import { ProductService } from "@/services/product.service";
import type { ICategory, IImage, IProduct, ProductInput } from "@/models/catalog";

/** State of the product form page and its image picker. */
export const useProductEdit = defineStore("product-edit", () => {
  const categories = ref<ICategory[]>([]);

  const images = ref<IImage[]>([]);
  const imagesTotal = ref(0);
  const imagesPage = ref(1);
  const imagesLimit = 18;
  const imagesLoading = ref(false);

  async function loadCategories() {
    categories.value = (await CategoryService.List()).data;
  }

  async function get(id: string): Promise<IProduct> {
    return (await ProductService.Get(id)).data;
  }

  async function loadImages() {
    imagesLoading.value = true;
    try {
      const { data } = await ImageService.List({ page: imagesPage.value, limit: imagesLimit });
      images.value = data.items;
      imagesTotal.value = data.total;
    } finally {
      imagesLoading.value = false;
    }
  }

  async function save(id: string | null, data: ProductInput): Promise<IProduct> {
    return (id ? await ProductService.Update(id, data) : await ProductService.Create(data)).data;
  }

  return { categories, images, imagesTotal, imagesPage, imagesLimit, imagesLoading, loadCategories, get, loadImages, save };
});
