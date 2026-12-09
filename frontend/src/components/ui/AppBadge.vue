<script setup lang="ts">
import AppIcon from "./AppIcon.vue";
import type { IconName } from "./icons";

export type BadgeTone = "success" | "danger" | "warning" | "info" | "neutral";
export interface AppBadgeProps {
  tone?: BadgeTone;
  leadingIcon?: IconName;
}

const { tone = "success", leadingIcon } = defineProps<AppBadgeProps>();

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: "bg-(--color-status-success-soft) text-(--color-status-success-text)",
  danger: "bg-(--color-status-danger-soft) text-(--color-status-danger-text)",
  warning: "bg-(--color-status-warning-soft) text-(--color-status-warning-text)",
  info: "bg-(--color-status-info-soft) text-(--color-status-info-text)",
  neutral: "bg-(--color-status-neutral-soft) text-(--color-status-neutral-text)",
};
</script>

<!-- Status badge matching Figma Badge (node 8:198). -->
<template>
  <span
    :class="[
      'inline-flex h-6 shrink-0 items-center gap-(--space-6) rounded-sm px-(--space-8) text-caption-medium whitespace-nowrap',
      TONE_CLASSES[tone],
    ]"
  >
    <AppIcon v-if="leadingIcon" :name="leadingIcon" :size="14" />
    <span><slot /></span>
  </span>
</template>
