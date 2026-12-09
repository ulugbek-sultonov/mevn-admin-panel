<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from "vue-router";
import { cn } from "@/utils/cn";
import { NAV_FOCUS_RING } from "./sidebar";

const {
  label,
  count,
  to,
  active = false,
  hideActiveBg = false,
} = defineProps<{
  label: string;
  count?: number | string;
  /** Renders a <RouterLink> instead of a button. */
  to?: RouteLocationRaw;
  active?: boolean;
  /** Set by AppSidebar, which draws one shared sliding active background + marker instead. */
  hideActiveBg?: boolean;
}>();

const BASE =
  "relative flex h-8.5 w-full shrink-0 cursor-pointer items-center gap-(--space-6) rounded-md pr-(--space-10) pl-3.5 text-left text-body-sm text-(--color-text-on-dark-muted) transition-colors duration-100 hover:bg-(--color-bg-sidebar-hover) hover:text-(--color-text-on-dark) active:bg-(--color-bg-sidebar-active) aria-[current=page]:font-medium aria-[current=page]:text-(--color-text-on-dark)"; // design-ok: attribute variant
const ACTIVE_BG = "aria-[current=page]:bg-(--color-bg-sidebar-hover)"; // design-ok: attribute variant
const NO_ACTIVE_BG = "aria-[current=page]:bg-transparent"; // design-ok: attribute variant
</script>

<!--
  Sub-page item inside the Sidebar panel or the collapsed flyout (Figma node 8:237).
  `aria-current` is ours, not RouterLink's, so the active state follows the Sidebar's route match.
-->
<template>
  <component
    :is="to ? RouterLink : 'button'"
    :to="to"
    :type="to ? undefined : 'button'"
    :aria-current="active ? 'page' : undefined"
    :class="cn(BASE, NAV_FOCUS_RING, hideActiveBg ? NO_ACTIVE_BG : ACTIVE_BG)"
  >
    <span
      v-if="active && !hideActiveBg"
      aria-hidden="true"
      class="absolute top-1.75 left-0 h-5 w-0.75 rounded-xs bg-(--color-accent-default)"
    />
    <span class="min-w-0 flex-1 truncate">{{ label }}</span>
    <span v-if="count !== undefined" class="shrink-0 text-caption text-(--color-text-on-dark-subtle)">{{ count }}</span>
  </component>
</template>
