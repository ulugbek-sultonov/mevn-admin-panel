<script setup lang="ts">
import { onMounted, ref, useTemplateRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { AppAlert, AppButton, AppIcon, AppIconButton, AppPagination } from "@/components/ui";
import { useConfirm } from "@/composables/useConfirm";
import { useToast } from "@/composables/useToast";
import { errorMessage } from "@/services/api.service";
import { formatDate } from "@/utils/format";
import type { IImage } from "@/models/catalog";
import { useAuth } from "@/app/config/store/auth";
import { useImages } from "./store";

const { t } = useI18n();
const store = useImages();
const { confirm } = useConfirm();
const toast = useToast();
const canWrite = useAuth().can("images.write");

const fileInput = useTemplateRef<HTMLInputElement>("file");
const uploading = ref(false);

// Several files may be picked; they go one by one so each failure gets its own message.
async function onFiles(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = [...(input.files ?? [])];
  input.value = ""; // picking the same file again must fire `change` again
  uploading.value = true;
  for (const file of files) {
    try {
      await store.upload(file);
      toast.success(t("images.uploaded"), { description: file.name });
    } catch (e) {
      toast.error(errorMessage(e), { description: file.name }); // 413 too big, 415 not an image
    }
  }
  uploading.value = false;
}

async function remove(image: IImage) {
  if (!(await confirm({ title: t("images.deleteConfirm"), variant: "danger", confirmLabel: t("common.delete") }))) return;
  try {
    await store.remove(image._id);
    toast.success(t("common.deleted"));
  } catch (e) {
    toast.error(errorMessage(e)); // 409: a product uses it
  }
}

watch(() => [store.page, store.limit], store.load);
onMounted(store.load);
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex flex-col gap-1">
        <h1 class="text-heading-page text-(--color-text-primary)">{{ $t("menu.images") }}</h1>
        <p class="text-body-sm text-(--color-text-muted)">{{ $t("images.hint") }}</p>
      </div>
      <AppButton v-if="canWrite" leading-icon="upload" :loading="uploading" @click="fileInput?.click()">{{ $t("images.upload") }}</AppButton>
      <input
        ref="file"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
        multiple
        class="hidden"
        @change="onFiles"
      />
    </div>

    <AppAlert v-if="store.error" tone="error" :title="$t('table.errorTitle')" :action-label="$t('table.retry')" @action="store.load" />

    <div
      v-else-if="!store.loading && !store.items.length"
      class="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-(--color-border-control) bg-(--color-bg-subtle) px-6 py-16 text-center"
    >
      <AppIcon name="image" :size="28" class="text-(--color-text-muted)" />
      <p class="text-body-medium text-(--color-text-primary)">{{ $t("images.emptyTitle") }}</p>
      <p class="text-body-sm text-(--color-text-muted)">{{ $t("images.emptySubtitle") }}</p>
    </div>

    <ul v-else class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      <li
        v-for="image in store.items"
        :key="image._id"
        class="group flex flex-col overflow-hidden rounded-xl border border-(--color-border-default) bg-(--color-bg-surface)"
      >
        <a :href="image.url" target="_blank" rel="noopener" class="block aspect-square bg-(--color-bg-muted)">
          <img :src="image.url" :alt="formatDate(image.createdAt)" loading="lazy" class="size-full object-cover" />
        </a>
        <div class="flex items-center justify-between gap-2 py-1.5 pr-1.5 pl-3">
          <span class="truncate text-caption text-(--color-text-muted)">{{ formatDate(image.createdAt) }}</span>
          <AppIconButton v-if="canWrite" icon="trash" :label="$t('common.delete')" :size="34" @click="remove(image)" />
        </div>
      </li>
    </ul>

    <AppPagination
      v-if="store.total > store.limit"
      v-model:page="store.page"
      v-model:page-size="store.limit"
      :total="store.total"
      :page-size-options="[24, 48, 96]"
    />
  </div>
</template>
