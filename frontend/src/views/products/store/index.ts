import { defineStore } from "pinia";
import { ref } from "vue";
import { CategoryService } from "@/services/category.service";
import { ProductService } from "@/services/product.service";
import type { ICategory, IProduct } from "@/models/catalog";

export const useProducts = defineStore("products", () => {
  const items = ref<IProduct[]>([]);
  const total = ref(0);
  const page = ref(1);
  const limit = ref(10);
  const q = ref("");
  const category = ref<string | undefined>();
  const loading = ref(false);
  const error = ref(false);
  /** Options for the category filter. */
  const categories = ref<ICategory[]>([]);

  async function load() {
    loading.value = true;
    error.value = false;
    try {
      const { data } = await ProductService.List({
        page: page.value,
        limit: limit.value,
        q: q.value.trim() || undefined,
        category: category.value || undefined,
      });
      items.value = data.items;
      total.value = data.total;
      if (!data.items.length && page.value > 1) {
        page.value -= 1;
        await load();
      }
    } catch {
      error.value = true;
    } finally {
      loading.value = false;
    }
  }

  async function loadCategories() {
    categories.value = (await CategoryService.List()).data;
  }

  async function remove(id: string) {
    await ProductService.Delete(id);
    await load();
  }

  return { items, total, page, limit, q, category, loading, error, categories, load, loadCategories, remove };
});
