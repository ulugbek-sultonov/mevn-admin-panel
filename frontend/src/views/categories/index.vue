<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { AppButton, AppDialog, AppFormField, AppIconButton, AppInput, AppTable, AppTooltip, type AppTableColumn } from "@/components/ui";
import { useConfirm } from "@/composables/useConfirm";
import { useToast } from "@/composables/useToast";
import { errorMessage, fieldErrors } from "@/services/api.service";
import { formatDate } from "@/utils/format";
import type { ICategory } from "@/models/catalog";
import { useAuth } from "@/app/config/store/auth";
import { useCategories } from "./store";

const { t } = useI18n();
const store = useCategories();
const { confirm } = useConfirm();
const toast = useToast();
const canWrite = useAuth().can("categories.write");

// computed: labels follow the language switcher
const columns = computed<AppTableColumn<ICategory>[]>(() => [
  { key: "name", label: t("categories.name") },
  { key: "createdAt", label: t("common.createdAt"), width: "200px", format: (value) => formatDate(value as string) },
  ...(canWrite ? [{ key: "actions", label: t("common.actions"), width: "104px", align: "right" as const }] : []),
]);

// --- Create / edit dialog ---
const dialogOpen = ref(false);
const editing = ref<ICategory | null>(null);
const name = ref("");
const nameError = ref("");

function openDialog(category: ICategory | null) {
  editing.value = category;
  name.value = category?.name ?? "";
  nameError.value = "";
  dialogOpen.value = true;
}

async function submit() {
  nameError.value = "";
  try {
    await store.save(editing.value?._id ?? null, name.value);
    dialogOpen.value = false;
    toast.success(t("common.saved"));
  } catch (e) {
    // 400 → under the field; 409 (duplicate name) and the rest → also under the field, it's the only one
    nameError.value = fieldErrors(e).name ?? errorMessage(e);
  }
}

async function remove(category: ICategory) {
  const ok = await confirm({
    title: t("categories.deleteConfirm", { name: category.name }),
    variant: "danger",
    confirmLabel: t("common.delete"),
  });
  if (!ok) return;
  try {
    await store.remove(category._id);
    toast.success(t("common.deleted"));
  } catch (e) {
    toast.error(errorMessage(e)); // 409: the category still has products
  }
}

onMounted(store.load);
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <h1 class="text-heading-page text-(--color-text-primary)">{{ $t("menu.categories") }}</h1>
      <AppButton v-if="canWrite" leading-icon="plus" @click="openDialog(null)">{{ $t("categories.add") }}</AppButton>
    </div>

    <AppTable :columns :rows="store.items" row-key="_id" :loading="store.loading" :error="store.error" @retry="store.load">
      <template #cell-actions="{ row }">
        <div class="flex justify-end gap-1">
          <AppTooltip :content="$t('common.edit')">
            <AppIconButton icon="pencil" :label="$t('common.edit')" :size="34" @click="openDialog(row)" />
          </AppTooltip>
          <AppTooltip :content="$t('common.delete')">
            <AppIconButton icon="trash" :label="$t('common.delete')" :size="34" @click="remove(row)" />
          </AppTooltip>
        </div>
      </template>
    </AppTable>

    <AppDialog
      v-model:open="dialogOpen"
      variant="default"
      size="md"
      :icon="null"
      :title="editing ? $t('categories.editTitle') : $t('categories.add')"
      :confirm-label="$t('common.save')"
      :confirm-disabled="!name.trim()"
      @confirm="submit"
    >
      <form @submit.prevent="submit">
        <AppFormField :label="$t('categories.name')" required :error-text="nameError">
          <AppInput v-model="name" maxlength="100" autofocus />
        </AppFormField>
      </form>
    </AppDialog>
  </div>
</template>
