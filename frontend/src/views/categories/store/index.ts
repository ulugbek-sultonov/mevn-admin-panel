import { defineStore } from "pinia";
import { ref } from "vue";
import { CategoryService } from "@/services/category.service";
import type { ICategory } from "@/models/catalog";

export const useCategories = defineStore("categories", () => {
  const items = ref<ICategory[]>([]);
  const loading = ref(false);
  const error = ref(false);

  async function load() {
    loading.value = true;
    error.value = false;
    try {
      items.value = (await CategoryService.List()).data;
    } catch {
      error.value = true;
    } finally {
      loading.value = false;
    }
  }

  /** Creates when `id` is null. Errors are left to the caller (the form shows them). */
  async function save(id: string | null, name: string) {
    const { data } = id ? await CategoryService.Update(id, name) : await CategoryService.Create(name);
    items.value = id ? items.value.map((item) => (item._id === id ? data : item)) : [data, ...items.value];
  }

  async function remove(id: string) {
    await CategoryService.Delete(id);
    items.value = items.value.filter((item) => item._id !== id);
  }

  return { items, loading, error, load, save, remove };
});
