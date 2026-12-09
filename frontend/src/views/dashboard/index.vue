<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useAuth } from "@/app/config/store/auth";
import { AppAlert, AppCard } from "@/components/ui";
import type { IStats } from "@/models/catalog";
import { useDashboard } from "./store";

const auth = useAuth();
const dashboard = useDashboard();

const CARDS: { key: keyof IStats; label: string; to: string }[] = [
  { key: "products", label: "menu.products", to: "Products" },
  { key: "categories", label: "menu.categories", to: "Categories" },
  { key: "images", label: "menu.images", to: "Images" },
];
const cards = computed(() => CARDS.map((card) => ({ ...card, stats: dashboard.stats?.[card.key] })));

onMounted(dashboard.load);
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-1">
      <h1 class="text-heading-page text-(--color-text-primary)">{{ $t("menu.dashboard") }}</h1>
      <p class="text-body text-(--color-text-muted)">{{ $t("dashboard.welcome", { name: auth.user?.userName ?? "" }) }}</p>
    </div>

    <AppAlert v-if="dashboard.error" tone="error" :title="$t('table.errorTitle')" :description="$t('table.errorSubtitle')" />

    <div class="grid gap-4 sm:grid-cols-3">
      <AppCard v-for="card in cards" :key="card.key" @click="$router.push({ name: card.to })">
        <div class="flex flex-col gap-2">
          <span class="text-body-sm-medium text-(--color-text-muted)">{{ $t(card.label) }}</span>
          <span v-if="card.stats" class="text-heading-kpi text-(--color-text-primary)">{{ card.stats.total }}</span>
          <span v-else class="h-8 w-16 animate-pulse rounded-(--radius-sm) bg-(--color-bg-muted)" />
          <div class="flex flex-wrap gap-x-4 gap-y-1 text-caption text-(--color-text-muted)">
            <span>{{ $t("dashboard.last24h", { count: card.stats?.last24h ?? 0 }) }}</span>
            <span>{{ $t("dashboard.last3d", { count: card.stats?.last3d ?? 0 }) }}</span>
          </div>
        </div>
      </AppCard>
    </div>
  </div>
</template>
