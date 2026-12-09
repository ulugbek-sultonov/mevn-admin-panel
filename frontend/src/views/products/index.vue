<script setup lang="ts">
import { computed, onMounted, watch } from "vue";
import { useI18n } from "vue-i18n";
import {
  AppButton,
  AppIcon,
  AppIconButton,
  AppInput,
  AppPagination,
  AppSelect,
  AppTable,
  AppTooltip,
  type AppTableColumn,
} from "@/components/ui";
import { useConfirm } from "@/composables/useConfirm";
import { useToast } from "@/composables/useToast";
import { errorMessage } from "@/services/api.service";
import { formatNumber } from "@/utils/format";
import type { IProduct } from "@/models/catalog";
import { useAuth } from "@/app/config/store/auth";
import { useProducts } from "./store";

const { t } = useI18n();
const store = useProducts();
const { confirm } = useConfirm();
const toast = useToast();
const canWrite = useAuth().can("products.write");

const columns = computed<AppTableColumn<IProduct>[]>(() => [
  { key: "image", label: "", width: "64px" },
  {
    key: "title",
    label: t("products.fields.title"),
    // A viewer has no edit page to open, so the title stays plain text.
    ...(canWrite ? { type: "link" as const, to: (row: IProduct) => ({ name: "ProductEdit", params: { id: row._id } }) } : {}),
    secondary: (row) => row.size,
  },
  { key: "category", label: t("products.fields.category"), value: (row) => row.category?.name ?? "—" },
  {
    key: "price",
    label: t("products.fields.price"),
    type: "number",
    value: (row) => row.discountedPrice ?? row.price,
    format: (value) => formatNumber(value as number),
    secondary: (row) => (row.discountedPrice == null ? undefined : `${formatNumber(row.price)} · −${row.discountPercent}%`),
  },
  { key: "stock", label: t("products.fields.stock"), type: "number", format: (value) => formatNumber(value as number) },
  {
    key: "isActive",
    label: t("products.fields.isActive"),
    type: "badge",
    format: (value) => t(value ? "products.active" : "products.inactive"),
    tone: (row) => (row.isActive ? "success" : "neutral"),
  },
  ...(canWrite ? [{ key: "actions", label: t("common.actions"), width: "104px", align: "right" as const }] : []),
]);

const categoryOptions = computed(() => store.categories.map((c) => ({ value: c._id, label: c.name })));
const filtered = computed(() => Boolean(store.q.trim() || store.category));

function resetFilters() {
  store.q = "";
  store.category = undefined;
}

async function remove(product: IProduct) {
  const ok = await confirm({
    title: t("products.deleteConfirm", { title: product.title }),
    variant: "danger",
    confirmLabel: t("common.delete"),
  });
  if (!ok) return;
  try {
    await store.remove(product._id);
    toast.success(t("common.deleted"));
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

// Search waits for a pause in typing; filters go back to page 1.
let searchTimer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => store.q,
  () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => (store.page === 1 ? store.load() : (store.page = 1)), 300);
  },
);
watch(
  () => store.category,
  () => (store.page === 1 ? store.load() : (store.page = 1)),
);
watch(() => [store.page, store.limit], store.load);

onMounted(() => {
  store.load();
  store.loadCategories().catch(() => {}); // the filter just stays empty
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <h1 class="text-heading-page text-(--color-text-primary)">{{ $t("menu.products") }}</h1>
      <AppButton v-if="canWrite" leading-icon="plus" @click="$router.push({ name: 'ProductCreate' })">{{ $t("products.add") }}</AppButton>
    </div>

    <div class="flex flex-wrap gap-3">
      <AppInput v-model="store.q" leading-icon="search" :placeholder="$t('products.search')" class="w-full sm:w-72" />
      <AppSelect
        v-model="store.category"
        :options="categoryOptions"
        :placeholder="$t('products.allCategories')"
        clearable
        searchable
        class="w-full sm:w-60"
      />
    </div>

    <AppTable
      :columns
      :rows="store.items"
      row-key="_id"
      :loading="store.loading"
      :error="store.error"
      :filtered
      @retry="store.load"
      @reset-filters="resetFilters"
    >
      <template #cell-image="{ row }">
        <img v-if="row.image" :src="row.image.url" alt="" loading="lazy" class="size-10 rounded-(--radius-sm) object-cover" />
        <span v-else class="flex size-10 items-center justify-center rounded-(--radius-sm) bg-(--color-bg-muted)">
          <AppIcon name="image" :size="16" class="text-(--color-text-muted)" />
        </span>
      </template>
      <template #cell-actions="{ row }">
        <div class="flex justify-end gap-1">
          <AppTooltip :content="$t('common.edit')">
            <AppIconButton
              icon="pencil"
              :label="$t('common.edit')"
              :size="34"
              @click="$router.push({ name: 'ProductEdit', params: { id: row._id } })"
            />
          </AppTooltip>
          <AppTooltip :content="$t('common.delete')">
            <AppIconButton icon="trash" :label="$t('common.delete')" :size="34" @click="remove(row)" />
          </AppTooltip>
        </div>
      </template>
    </AppTable>

    <AppPagination v-if="store.total" v-model:page="store.page" v-model:page-size="store.limit" :total="store.total" />
  </div>
</template>
