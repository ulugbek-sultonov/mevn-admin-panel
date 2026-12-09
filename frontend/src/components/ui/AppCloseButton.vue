<script setup lang="ts">
import { useAttrs } from "vue";
import { useI18n } from "vue-i18n";
import { cn } from "@/utils/cn";
import AppIcon from "./AppIcon.vue";

/**
 * Icon-only "x" button shared by Modal, Toast, Alert, inputs and selects.
 * Accessible name defaults to the translated "Close"; pass `label` for clear/remove actions.
 * The hit area is `size-5`; override with a class.
 */
const { iconSize = 14, label } = defineProps<{ iconSize?: number; label?: string }>();
const { t } = useI18n();
// callers resize the hit area (`size-3.5`), so their class must replace the default one, not add to it
defineOptions({ inheritAttrs: false });
const attrs = useAttrs();
</script>

<template>
  <button
    type="button"
    v-bind="{ ...attrs, class: undefined }"
    :aria-label="label ?? t('a11y.close')"
    :class="
      cn(
        'inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm text-(--color-text-muted) transition-colors outline-none hover:text-(--color-text-primary) focus-visible:shadow-(--shadow-focus-ring)',
        attrs.class as string,
      )
    "
  >
    <AppIcon name="x" :size="iconSize" />
  </button>
</template>
