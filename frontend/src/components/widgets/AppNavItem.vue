<script setup lang="ts">
import { cn } from "@/utils/cn";
import AppIcon from "@/components/ui/AppIcon.vue";
import { NAV_FOCUS_RING } from "./sidebar";

const {
  label,
  active = false,
  showChevron = true,
} = defineProps<{
  label: string;
  /** Expanded state (`aria-expanded`). */
  active?: boolean;
  showChevron?: boolean;
}>();
</script>

<!-- Expandable section header inside the dark navigation panel (Figma node 8:227). -->
<template>
  <button
    type="button"
    :aria-expanded="active"
    :class="
      cn(
        'group flex h-10 w-full cursor-pointer items-center justify-between rounded-lg border border-transparent px-(--space-12) text-body-medium text-(--color-text-on-dark-muted) transition-colors duration-100 hover:bg-(--color-bg-sidebar-hover) hover:text-(--color-text-on-dark) active:bg-(--color-bg-sidebar-active) aria-expanded:border-(--color-border-sidebar-strong) aria-expanded:bg-(--color-bg-sidebar-active) aria-expanded:text-(--color-text-on-dark)',
        NAV_FOCUS_RING,
      )
    "
  >
    <span class="truncate">{{ label }}</span>
    <AppIcon v-if="showChevron" name="chevron-down" :size="16" class="transition-transform group-aria-expanded:rotate-180" />
  </button>
</template>
