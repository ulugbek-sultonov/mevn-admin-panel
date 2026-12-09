<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import {
  AppAlert,
  AppButton,
  AppCard,
  AppFormField,
  AppIcon,
  AppInput,
  AppSelect,
  AppSwitch,
  AppTextarea,
} from "@/components/ui";
import { useToast } from "@/composables/useToast";
import { errorMessage, fieldErrors } from "@/services/api.service";
import type { ProductInput } from "@/models/catalog";
import ImagePicker from "./components/ImagePicker.vue";
import { useProductEdit } from "./store/edit";

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const toast = useToast();
const store = useProductEdit();

const id = computed(() => (route.params.id as string | undefined) ?? null);

// Dates are edited as YYYY-MM-DD (local day) and sent as ISO instants: the discount
// starts at 00:00 of its first day and ends at 23:59:59 of its last day.
const toDay = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const fromDay = (day: string, end: boolean) => (day ? new Date(`${day}T${end ? "23:59:59.999" : "00:00"}`).toISOString() : null);

const form = reactive({
  title: "",
  description: "",
  category: undefined as string | undefined,
  image: null as { _id: string; url: string } | null,
  price: "" as number | string,
  size: "",
  stock: 0 as number | string,
  isActive: true,
  discountPercent: 0 as number | string,
  discountStart: "",
  discountEnd: "",
});
const errors = ref<Record<string, string>>({});
const loading = ref(false);
const loadError = ref("");
const saving = ref(false);
const pickerOpen = ref(false);

const categoryOptions = computed(() => store.categories.map((c) => ({ value: c._id, label: c.name })));

async function load() {
  loading.value = true;
  loadError.value = "";
  try {
    const [product] = await Promise.all([id.value ? store.get(id.value) : null, store.loadCategories()]);
    if (product) {
      Object.assign(form, {
        title: product.title,
        description: product.description,
        category: product.category?._id,
        image: product.image,
        price: product.price,
        size: product.size,
        stock: product.stock,
        isActive: product.isActive,
        discountPercent: product.discountPercent,
        discountStart: toDay(product.discountStart),
        discountEnd: toDay(product.discountEnd),
      });
    }
  } catch (e) {
    loadError.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
}

const num = (value: number | string) => (value === "" ? Number.NaN : Number(value));

async function submit() {
  errors.value = {};
  const data: ProductInput = {
    title: form.title,
    description: form.description,
    category: form.category ?? "",
    image: form.image?._id ?? "",
    price: num(form.price),
    size: form.size,
    stock: num(form.stock),
    isActive: form.isActive,
    discountPercent: num(form.discountPercent),
    discountStart: fromDay(form.discountStart, false),
    discountEnd: fromDay(form.discountEnd, true),
  };
  saving.value = true;
  try {
    await store.save(id.value, data);
    toast.success(t("common.saved"));
    router.push({ name: "Products" });
  } catch (e) {
    errors.value = fieldErrors(e);
    // Unknown category/image comes as { fields: [...] }; anything else without field errors → toast.
    if (!Object.keys(errors.value).length) toast.error(errorMessage(e));
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <AppButton variant="secondary" size="sm" leading-icon="chevron-left" @click="router.push({ name: 'Products' })">
          {{ $t("common.back") }}
        </AppButton>
        <h1 class="text-heading-page text-(--color-text-primary)">
          {{ id ? $t("products.editTitle") : $t("products.add") }}
        </h1>
      </div>
    </div>

    <AppAlert v-if="loadError" tone="error" :title="loadError" :action-label="$t('table.retry')" @action="load" />

    <form v-else class="grid gap-6 lg:grid-cols-3" :aria-busy="loading" @submit.prevent="submit">
      <AppCard class="lg:col-span-2">
        <div class="grid gap-4 sm:grid-cols-2">
          <AppFormField :label="$t('products.fields.title')" required :error-text="errors.title" class="sm:col-span-2">
            <AppInput v-model="form.title" maxlength="200" :disabled="loading" />
          </AppFormField>
          <AppFormField :label="$t('products.fields.description')" required :error-text="errors.description" class="sm:col-span-2">
            <AppTextarea v-model="form.description" :maxlength="5000" auto-resize :max-rows="12" :disabled="loading" />
          </AppFormField>
          <AppFormField :label="$t('products.fields.category')" required :error-text="errors.category">
            <AppSelect v-model="form.category" :options="categoryOptions" searchable :disabled="loading" />
          </AppFormField>
          <AppFormField :label="$t('products.fields.size')" required :error-text="errors.size">
            <AppInput v-model="form.size" maxlength="50" :disabled="loading" />
          </AppFormField>
          <AppFormField :label="$t('products.fields.price')" required :error-text="errors.price">
            <AppInput v-model="form.price" type="number" min="0" step="any" :disabled="loading" />
          </AppFormField>
          <AppFormField :label="$t('products.fields.stock')" :error-text="errors.stock">
            <AppInput v-model="form.stock" type="number" min="0" step="1" :disabled="loading" />
          </AppFormField>
        </div>
      </AppCard>

      <div class="flex flex-col gap-6">
        <AppCard>
          <AppFormField :label="$t('products.fields.image')" required :error-text="errors.image">
            <button
              type="button"
              :disabled="loading"
              class="flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-(--color-border-control) bg-(--color-bg-subtle) outline-none transition-colors hover:border-(--color-border-hover) focus-visible:shadow-(--shadow-focus-ring)"
              @click="pickerOpen = true"
            >
              <img v-if="form.image" :src="form.image.url" alt="" class="size-full object-cover" />
              <span v-else class="flex flex-col items-center gap-2 text-caption-medium text-(--color-text-muted)">
                <AppIcon name="image" :size="24" />
                {{ $t("products.chooseImage") }}
              </span>
            </button>
          </AppFormField>
        </AppCard>

        <AppCard>
          <AppSwitch v-model="form.isActive" :label="$t('products.fields.isActive')" :disabled="loading" />
          <AppFormField :label="$t('products.fields.discountPercent')" :error-text="errors.discountPercent">
            <AppInput v-model="form.discountPercent" type="number" min="0" max="100" step="any" suffix="%" :disabled="loading" />
          </AppFormField>
          <AppFormField :label="$t('products.fields.discountStart')" optional :error-text="errors.discountStart">
            <AppInput v-model="form.discountStart" type="date" :disabled="loading" />
          </AppFormField>
          <AppFormField :label="$t('products.fields.discountEnd')" optional :error-text="errors.discountEnd">
            <AppInput v-model="form.discountEnd" type="date" :min="form.discountStart || undefined" :disabled="loading" />
          </AppFormField>
        </AppCard>

        <AppButton type="submit" full-width :loading="saving" :disabled="loading">{{ $t("common.save") }}</AppButton>
      </div>
    </form>

    <ImagePicker v-model:open="pickerOpen" :selected-id="form.image?._id" @select="form.image = $event" />
  </div>
</template>
