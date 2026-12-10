import { defineStore } from "pinia";
import { ref } from "vue";
import { ProductService } from "@/services/product.service";
import { StatsService } from "@/services/stats.service";
import type { IProduct, IStats } from "@/models/catalog";

export const useDashboard = defineStore("dashboard", () => {
  const stats = ref<IStats | null>(null);
  const recentProducts = ref<IProduct[]>([]);
  const loading = ref(false);
  const error = ref(false);

  async function load() {
    loading.value = true;
    error.value = false;
    try {
      stats.value = (await StatsService.Get()).data;
    } catch {
      error.value = true;
    } finally {
      loading.value = false;
    }
    try {
      recentProducts.value = (await ProductService.List({ page: 1, limit: 5 })).data.items;
    } catch {
      recentProducts.value = [];
    }
  }

  return { stats, recentProducts, loading, error, load };
});
