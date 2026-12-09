<script setup lang="ts">
import { watch } from "vue";
import { AppDialog, AppPagination } from "@/components/ui";
import type { IImage } from "@/models/catalog";
import { useProductEdit } from "../store/edit";

const open = defineModel<boolean>("open", { default: false });
const emit = defineEmits<{ select: [image: IImage] }>();
const { selectedId } = defineProps<{ selectedId?: string }>();

const store = useProductEdit();

function pick(image: IImage) {
  emit("select", image);
  open.value = false;
}

// Loads when opened, so the form page doesn't fetch images nobody looks at.
watch(open, (isOpen) => isOpen && store.loadImages());
watch(() => store.imagesPage, () => open.value && store.loadImages());
</script>

<!-- Grid of uploaded images; a click selects one and closes the dialog. -->
<template>
  <AppDialog v-model:open="open" variant="info" size="lg" scroll="inside" :title="$t('products.pickerTitle')" :cancel-label="$t('dialog.cancel')">
    <p v-if="!store.imagesLoading && !store.images.length" class="py-8 text-center text-body-sm text-(--color-text-muted)">
      {{ $t("products.noImages") }}
    </p>
    <ul v-else class="grid grid-cols-3 gap-3 sm:grid-cols-6" :aria-busy="store.imagesLoading">
      <li v-for="image in store.images" :key="image._id">
        <button
          type="button"
          :aria-pressed="image._id === selectedId"
          :class="[
            'block aspect-square w-full cursor-pointer overflow-hidden rounded-(--radius-md) border-2 bg-(--color-bg-muted) outline-none focus-visible:shadow-(--shadow-focus-ring)',
            image._id === selectedId ? 'border-(--color-border-focus)' : 'border-transparent hover:border-(--color-border-hover)',
          ]"
          @click="pick(image)"
        >
          <img :src="image.url" alt="" loading="lazy" class="size-full object-cover" />
        </button>
      </li>
    </ul>
    <AppPagination
      v-if="store.imagesTotal > store.imagesLimit"
      v-model:page="store.imagesPage"
      :page-size="store.imagesLimit"
      :page-size-options="[]"
      :total="store.imagesTotal"
      class="mt-4"
    />
  </AppDialog>
</template>
