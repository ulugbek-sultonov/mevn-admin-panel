<script setup lang="ts">
import { ref, type FunctionalComponent } from "vue";
import { cn } from "@/utils/cn";
import AppIcon from "@/components/ui/AppIcon.vue";
import AppTooltip from "@/components/ui/AppTooltip.vue";
import type { IconName } from "@/components/ui/icons";
import { NAV_FOCUS_RING } from "./sidebar";

// Listeners and aria-* go to the button, not the tooltip wrapper.
defineOptions({ inheritAttrs: false });

const {
  icon,
  label,
  tooltip = true,
  active = false,
  hideActiveBg = false,
} = defineProps<{
  icon: IconName;
  /** Accessible name, and the tooltip text unless `tooltip` is false. */
  label: string;
  /** Show `label` as a tooltip (off in a collapsed Sidebar, where the flyout names the section). */
  tooltip?: boolean;
  active?: boolean;
  /** Set by AppSidebar, which draws one shared sliding active box instead. */
  hideActiveBg?: boolean;
}>();

const el = ref<HTMLButtonElement | null>(null);
/** The button itself, for AppSidebar's indicator and focus return (the root may be the tooltip). */
defineExpose({ el });

// Renders its slot unchanged: the no-tooltip branch, so the button markup is written once.
const Passthrough: FunctionalComponent = (_, { slots }) => slots.default?.();
</script>

<!-- Rail icon button (44x44) inside the 72px left navigation rail (Figma node 8:252). -->
<template>
  <component :is="tooltip ? AppTooltip : Passthrough" v-bind="tooltip ? { content: label, placement: 'right' } : {}">
    <button
      ref="el"
      type="button"
      v-bind="$attrs"
      :aria-label="label"
      :aria-current="active ? 'true' : undefined"
      :class="
        cn(
          'relative z-10 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-transparent text-(--color-text-on-dark-muted) transition-colors duration-200 hover:bg-(--color-bg-sidebar-hover) hover:text-(--color-text-on-dark) active:bg-(--color-bg-sidebar-active) aria-current:text-(--color-text-on-dark)',
          NAV_FOCUS_RING,
          hideActiveBg
            ? 'aria-current:bg-transparent'
            : 'aria-current:border-(--color-border-sidebar-strong) aria-current:bg-(--color-bg-sidebar-active)',
        )
      "
    >
      <AppIcon :name="icon" :size="20" />
    </button>
  </component>
</template>
