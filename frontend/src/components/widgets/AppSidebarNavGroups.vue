<script setup lang="ts">
import type { TemplateRefNode } from "@/composables/useSidebarFlyout";
import AppNavSubItem from "./AppNavSubItem.vue";
import type { SidebarNavGroup, SidebarNavItem } from "./sidebar";

const {
  groups,
  activeItemId,
  flyout = false,
  setItemRef,
} = defineProps<{
  groups: SidebarNavGroup[];
  activeItemId: string;
  /** Collapsed flyout: group labels line up with the item text (Figma 29:5486). */
  flyout?: boolean;
  /** Item refs for a shared sliding indicator; the items then drop their own active background. */
  setItemRef?: (id: string) => (node: TemplateRefNode) => void;
}>();
defineEmits<{ select: [item: SidebarNavItem] }>();
</script>

<!-- Labelled groups of AppNavSubItem: the Sidebar panel and the collapsed flyout. -->
<template>
  <div v-for="(group, groupIndex) in groups" :key="groupIndex" class="flex w-full flex-col gap-0.5">
    <div v-if="group.label" :class="['pt-(--space-10) pb-(--space-4)', flyout ? 'px-(--space-14)' : 'px-(--space-10)']">
      <span class="text-overline text-(--color-text-on-dark-subtle)">{{ group.label }}</span>
    </div>
    <AppNavSubItem
      v-for="item in group.items"
      :key="item.id"
      :ref="setItemRef?.(item.id)"
      :label="item.label"
      :count="item.count"
      :to="item.to"
      :active="item.id === activeItemId"
      :hide-active-bg="Boolean(setItemRef)"
      @click="$emit('select', item)"
    />
  </div>
</template>
