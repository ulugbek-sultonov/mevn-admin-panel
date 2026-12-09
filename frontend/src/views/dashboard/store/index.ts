import { defineStore } from "pinia";
import { ref } from "vue";
import { StatsService } from "@/services/stats.service";
import type { IStats } from "@/models/catalog";

export const useDashboard = defineStore("dashboard", () => {
  const stats = ref<IStats | null>(null);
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
  }

  return { stats, loading, error, load };
});
