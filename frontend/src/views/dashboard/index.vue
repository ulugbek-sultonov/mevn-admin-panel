<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { useAuth } from "@/app/config/store/auth";
import { AppAlert, AppBadge, AppButton, AppCard, AppCardHeader, AppTable, type AppTableColumn } from "@/components/ui";
import type { CategoryStats, IProduct, IStats, LowStockItem } from "@/models/catalog";
import { useDashboard } from "./store";

const { t, n } = useI18n();
const auth = useAuth();
const dashboard = useDashboard();

type CreatedKey = "products" | "categories" | "images";
const CARDS: { key: CreatedKey; label: string; to: string }[] = [
  { key: "products", label: "menu.products", to: "Products" },
  { key: "categories", label: "menu.categories", to: "Categories" },
  { key: "images", label: "menu.images", to: "Images" },
];
const cards = computed(() => CARDS.map((card) => ({ ...card, stats: dashboard.stats?.[card.key] as IStats[CreatedKey] | undefined })));
const inv = computed(() => dashboard.stats?.inventory);

const categoryColumns = computed<AppTableColumn<CategoryStats>[]>(() => [
  { key: "name", label: t("dashboard.colCategory") },
  { key: "count", label: t("dashboard.colCount"), type: "number", align: "right" },
  { key: "stock", label: t("dashboard.colStock"), type: "number", align: "right" },
  { key: "value", label: t("dashboard.colValue"), type: "number", align: "right", format: (v) => n(Number(v ?? 0)) },
]);

const lowStockColumns = computed<AppTableColumn<LowStockItem>[]>(() => [
  { key: "title", label: t("dashboard.colProduct"), type: "link", to: (row) => ({ name: "ProductEdit", params: { id: row._id } }) },
  { key: "stock", label: t("dashboard.colStock"), type: "badge", align: "right", tone: (row) => (row.stock === 0 ? "danger" : "warning") },
]);

const recentColumns = computed<AppTableColumn<IProduct>[]>(() => [
  { key: "title", label: t("dashboard.colProduct"), type: "link", to: (row) => ({ name: "ProductEdit", params: { id: row._id } }) },
  { key: "category", label: t("dashboard.colCategory"), value: (row) => row.category?.name ?? "—" },
  { key: "price", label: t("dashboard.colPrice"), type: "number", align: "right", format: (v) => n(Number(v ?? 0)) },
  { key: "stock", label: t("dashboard.colStock"), type: "number", align: "right" },
]);

onMounted(dashboard.load);
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="flex flex-col gap-1">
        <h1 class="text-heading-page text-(--color-text-primary)">{{ $t("menu.dashboard") }}</h1>
        <p class="text-body text-(--color-text-muted)">{{ $t("dashboard.welcome", { name: auth.user?.userName ?? "" }) }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <AppButton size="sm" variant="primary" icon-left="plus" @click="$router.push({ name: 'ProductNew' })">{{ $t("dashboard.quickProduct") }}</AppButton>
        <AppButton size="sm" variant="secondary" icon-left="plus" @click="$router.push({ name: 'Categories' })">{{ $t("dashboard.quickCategory") }}</AppButton>
        <AppButton size="sm" variant="secondary" icon-left="plus" @click="$router.push({ name: 'Images' })">{{ $t("dashboard.quickImage") }}</AppButton>
      </div>
    </div>

    <AppAlert v-if="dashboard.error" tone="error" :title="$t('table.errorTitle')" :description="$t('table.errorSubtitle')" />

    <div class="grid gap-4 sm:grid-cols-3">
      <AppCard v-for="card in cards" :key="card.key" @click="$router.push({ name: card.to })">
        <div class="flex flex-col gap-2">
          <span class="text-body-sm-medium text-(--color-text-muted)">{{ $t(card.label) }}</span>
          <span v-if="card.stats" class="text-heading-kpi text-(--color-text-primary)">{{ card.stats.total }}</span>
          <span v-else class="h-8 w-16 animate-pulse rounded-sm bg-(--color-bg-muted)" />
          <div class="flex flex-wrap gap-x-4 gap-y-1 text-caption text-(--color-text-muted)">
            <span>{{ $t("dashboard.last24h", { count: card.stats?.last24h ?? 0 }) }}</span>
            <span>{{ $t("dashboard.last3d", { count: card.stats?.last3d ?? 0 }) }}</span>
          </div>
        </div>
      </AppCard>
    </div>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <AppCard>
        <div class="flex flex-col gap-1">
          <span class="text-body-sm-medium text-(--color-text-muted)">{{ $t("dashboard.inventoryValue") }}</span>
          <span v-if="inv" class="text-heading-kpi text-(--color-text-primary)">{{ n(inv.value) }}</span>
          <span v-else class="h-8 w-24 animate-pulse rounded-sm bg-(--color-bg-muted)" />
        </div>
      </AppCard>
      <AppCard>
        <div class="flex flex-col gap-1">
          <span class="text-body-sm-medium text-(--color-text-muted)">{{ $t("dashboard.activeInactive") }}</span>
          <span v-if="inv" class="text-heading-kpi text-(--color-text-primary)">{{ inv.active }} / {{ inv.inactive }}</span>
          <span v-else class="h-8 w-16 animate-pulse rounded-sm bg-(--color-bg-muted)" />
        </div>
      </AppCard>
      <AppCard>
        <div class="flex flex-col gap-2">
          <span class="text-body-sm-medium text-(--color-text-muted)">{{ $t("dashboard.lowStock") }}</span>
          <div v-if="inv" class="flex items-center gap-2">
            <span class="text-heading-kpi text-(--color-text-primary)">{{ inv.lowStock }}</span>
            <AppBadge v-if="inv.lowStock > 0" tone="warning" size="sm">{{ $t("dashboard.attention") }}</AppBadge>
          </div>
          <span v-else class="h-8 w-12 animate-pulse rounded-sm bg-(--color-bg-muted)" />
        </div>
      </AppCard>
      <AppCard>
        <div class="flex flex-col gap-2">
          <span class="text-body-sm-medium text-(--color-text-muted)">{{ $t("dashboard.outOfStock") }}</span>
          <div v-if="inv" class="flex items-center gap-2">
            <span class="text-heading-kpi text-(--color-text-primary)">{{ inv.outOfStock }}</span>
            <AppBadge v-if="inv.outOfStock > 0" tone="danger" size="sm">{{ $t("dashboard.empty") }}</AppBadge>
          </div>
          <span v-else class="h-8 w-12 animate-pulse rounded-sm bg-(--color-bg-muted)" />
        </div>
      </AppCard>
      <AppCard>
        <div class="flex flex-col gap-1">
          <span class="text-body-sm-medium text-(--color-text-muted)">{{ $t("dashboard.onDiscount") }}</span>
          <span v-if="inv" class="text-heading-kpi text-(--color-text-primary)">{{ inv.onDiscount }}</span>
          <span v-else class="h-8 w-12 animate-pulse rounded-sm bg-(--color-bg-muted)" />
        </div>
      </AppCard>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <AppCard>
        <AppCardHeader :title="$t('dashboard.byCategoryTitle')" />
        <AppTable
          :columns="categoryColumns"
          :rows="dashboard.stats?.byCategory ?? []"
          row-key="_id"
          :loading="dashboard.loading"
          :empty-title="$t('table.emptyTitle')"
        />
      </AppCard>

      <AppCard>
        <AppCardHeader :title="$t('dashboard.lowStockTitle')" />
        <AppTable
          :columns="lowStockColumns"
          :rows="dashboard.stats?.lowStockItems ?? []"
          row-key="_id"
          :loading="dashboard.loading"
          :empty-title="$t('table.emptyTitle')"
        />
      </AppCard>
    </div>

    <AppCard>
      <AppCardHeader :title="$t('dashboard.recentProductsTitle')" />
      <AppTable
        :columns="recentColumns"
        :rows="dashboard.recentProducts"
        row-key="_id"
        :loading="dashboard.loading"
        :empty-title="$t('table.emptyTitle')"
      />
    </AppCard>
  </div>
</template>
