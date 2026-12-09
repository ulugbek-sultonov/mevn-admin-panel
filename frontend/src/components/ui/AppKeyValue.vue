<script setup lang="ts">
import { computed } from "vue";
import AppBadge, { type BadgeTone } from "./AppBadge.vue";

/**
 * Read-only key-value field matching Figma Field (node 127:885).
 * Vertical for 2-column detail grids; horizontal for summary sidebars.
 */
const {
  label,
  value,
  layout = "vertical",
  badgeTone,
} = defineProps<{ label: string; value?: string | number | null; layout?: "vertical" | "horizontal"; badgeTone?: BadgeTone }>();

const isEmpty = computed(() => value === undefined || value === null || value === "");
</script>

<template>
  <div
    v-if="layout === 'horizontal'"
    class="flex w-full items-start justify-between gap-4 border-b border-(--color-border-row) py-3 text-body-sm"
  >
    <span class="shrink-0 text-(--color-text-muted)">{{ label }}</span>
    <AppBadge v-if="badgeTone && !isEmpty" :tone="badgeTone">{{ value }}</AppBadge>
    <span
      v-else
      :class="['text-right font-semibold', isEmpty ? 'text-(--color-text-placeholder)' : 'text-(--color-text-primary)']"
    >
      {{ isEmpty ? "—" : value }}
    </span>
  </div>
  <div v-else class="flex w-full flex-col items-start gap-0.5 border-t border-(--color-border-row) py-3">
    <span class="text-caption text-(--color-text-muted)">{{ label }}</span>
    <div v-if="badgeTone && !isEmpty" class="mt-0.5"><AppBadge :tone="badgeTone">{{ value }}</AppBadge></div>
    <p v-else :class="['text-body-medium', isEmpty ? 'text-(--color-text-placeholder)' : 'text-(--color-text-primary)']">
      {{ isEmpty ? "—" : value }}
    </p>
  </div>
</template>
