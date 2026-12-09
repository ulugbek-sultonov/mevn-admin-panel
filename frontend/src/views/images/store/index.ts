import { defineStore } from "pinia";
import { ref } from "vue";
import { ImageService } from "@/services/image.service";
import type { IImage } from "@/models/catalog";

export const useImages = defineStore("images", () => {
  const items = ref<IImage[]>([]);
  const total = ref(0);
  const page = ref(1);
  const limit = ref(24);
  const loading = ref(false);
  const error = ref(false);

  async function load() {
    loading.value = true;
    error.value = false;
    try {
      const { data } = await ImageService.List({ page: page.value, limit: limit.value });
      items.value = data.items;
      total.value = data.total;
      // The last item of the last page was deleted: step back instead of showing an empty page.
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

  async function upload(file: File) {
    await ImageService.Upload(file);
    page.value = 1; // newest first
    await load();
  }

  async function remove(id: string) {
    await ImageService.Delete(id);
    await load();
  }

  return { items, total, page, limit, loading, error, load, upload, remove };
});
