<script setup lang="ts">
import { computed, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import AppIcon from "@/components/ui/AppIcon.vue";
import AppLogo from "@/components/ui/AppLogo.vue";
import {
  useSidebarFlyout,
  useSlidingIndicator,
  type TemplateRefNode,
} from "@/composables/useSidebarFlyout";
import AppNavRailItem from "./AppNavRailItem.vue";
import AppSidebarNavGroups from "./AppSidebarNavGroups.vue";
import type { SidebarNavItem, SidebarSection } from "./sidebar";

const {
  sections,
  brand,
  userInitials,
  activeItemId,
  collapsible = true,
  onSettings,
} = defineProps<{
  sections: SidebarSection[];
  /** Small overline above the section title in the panel header. */
  brand?: string;
  userInitials?: string;
  /** Overrides the active item derived from the current route. */
  activeItemId?: string;
  /** Show the collapse / expand buttons. */
  collapsible?: boolean;
  /** Declared as a prop so that listening to `@settings` is what shows the settings rail button. */
  onSettings?: () => void;
}>();

const emit = defineEmits<{ "select-item": [sectionId: string, item: SidebarNavItem] }>();
defineSlots<{ footer?(): unknown }>();

/** Rail mode: the 272px panel is hidden and sections open in a flyout. */
const collapsed = defineModel<boolean>("collapsed", { default: false });
/** Section shown in the panel. Follows the route; a rail click switches it without navigating. */
const activeSectionId = defineModel<string>("activeSectionId");

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

// FLYOUT: viewport height minus the 8px top/bottom inset; no scale class for calc().
const FLYOUT_MAX_H = "max-h-[calc(100vh-16px)]"; // design-ok

/**
 * The item whose `to` is the longest prefix of the current path, so detail pages
 * (`/products/42`) keep their list item (`/products`) active. `/` only matches exactly.
 */
const routeMatch = computed(() => {
  let best: { sectionId: string; itemId: string; length: number } | null = null;
  for (const section of sections) {
    for (const group of section.groups) {
      for (const item of group.items) {
        if (item.to === undefined) continue;
        const path = router.resolve(item.to).path;
        const prefix = path.endsWith("/") ? path : `${path}/`;
        const hit = route.path === path || (path !== "/" && route.path.startsWith(prefix));
        if (hit && path.length > (best?.length ?? -1)) best = { sectionId: section.id, itemId: item.id, length: path.length };
      }
    }
  }
  return best;
});

watch(
  () => routeMatch.value?.sectionId,
  (id) => {
    if (id) activeSectionId.value = id;
  },
  { immediate: true },
);

const currentSection = computed(() => sections.find((s) => s.id === activeSectionId.value) ?? sections[0]);
const currentItemId = computed(() => activeItemId ?? routeMatch.value?.itemId ?? "");

const {
  sectionId: flyoutSectionId,
  flyoutId,
  top: flyoutTop,
  asideEl,
  flyoutEl,
  open: openFlyout,
  close: closeFlyout,
  setRailRef,
  onAsideLeave,
  onRailOver,
  onRailItemEnter,
  railItemAria,
  onFlyoutEnter,
} = useSidebarFlyout(collapsed);
const flyoutSection = computed(() => sections.find((s) => s.id === flyoutSectionId.value) ?? null);

const {
  container: railEl,
  setItemRef: setRailIndicatorRef,
  indicator: railIndicator,
  transition: railTransition,
} = useSlidingIndicator(
  () => currentSection.value?.id,
  () => sections.map((s) => s.id).join("|"),
);

// Panel sub-items share one sliding active background, like the rail.
const {
  container: navEl,
  setItemRef: setNavItemRef,
  indicator: navIndicator,
  transition: navTransition,
} = useSlidingIndicator(
  currentItemId,
  () => `${currentSection.value?.id}:${currentSection.value?.groups.flatMap((g) => g.items.map((i) => i.id)).join("|")}`,
);

// One stable ref callback per rail item, feeding both the indicator and the flyout.
const railRefs = new Map<string, (node: TemplateRefNode) => void>();
function railItemRef(id: string) {
  let fn = railRefs.get(id);
  if (!fn) {
    const indicatorRef = setRailIndicatorRef(id);
    fn = (node) => {
      indicatorRef(node);
      setRailRef(id, node);
    };
    railRefs.set(id, fn);
  }
  return fn;
}

function selectSection(id: string) {
  activeSectionId.value = id;
  openFlyout(id);
}

function onFlyoutSelect(item: SidebarNavItem) {
  if (flyoutSection.value) emit("select-item", flyoutSection.value.id, item);
  closeFlyout();
}

const indicatorStyle = (rect: { left: number; top: number; width: number; height: number }, transition: string) => ({
  width: `${rect.width}px`,
  height: `${rect.height}px`,
  transform: `translate3d(${rect.left}px, ${rect.top}px, 0)`,
  transition,
});
</script>

<!--
  Dual-column dark sidebar matching Figma Sidebar (node 9:593) and Flyout (node 29:5486):
  72px icon rail plus a 272px sub-navigation panel, or a floating flyout when collapsed.
-->
<template>
  <aside
    ref="asideEl"
    class="relative flex shrink-0 bg-(--color-bg-app) text-(--color-text-on-dark) select-none"
    @mouseleave="onAsideLeave"
  >
    <!-- Left 72px rail -->
    <div
      class="flex w-18 shrink-0 flex-col items-center gap-(--space-8) border-r border-(--color-border-sidebar) py-(--space-20)"
      @mouseover="onRailOver"
    >
      <AppLogo :size="40" />
      <div class="h-3 w-2.5" />

      <div
        v-if="collapsible"
        :inert="!collapsed || undefined"
        :class="[
          'shrink-0 overflow-hidden transition-all duration-300 ease-in-out motion-reduce:transition-none',
          collapsed ? 'h-7 opacity-100' : 'pointer-events-none -mt-2 h-0 opacity-0',
        ]"
      >
        <button
          type="button"
          :aria-label="t('a11y.expand')"
          :title="t('a11y.expand')"
          class="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-(--color-border-sidebar-strong) bg-(--color-bg-sidebar-active) text-(--color-text-on-dark) transition-colors hover:bg-(--color-bg-sidebar-hover)"
          @click="collapsed = false"
        >
          <AppIcon name="chevron-right" :size="16" />
        </button>
      </div>

      <div ref="railEl" class="relative flex flex-col items-center gap-(--space-8)">
        <span
          v-if="railIndicator"
          aria-hidden="true"
          :style="indicatorStyle(railIndicator, railTransition)"
          class="pointer-events-none absolute top-0 left-0 z-0 rounded-xl border border-(--color-border-sidebar-strong) bg-(--color-bg-sidebar-active)"
        />
        <AppNavRailItem
          v-for="section in sections"
          :key="section.id"
          :ref="railItemRef(section.id)"
          v-bind="railItemAria(section.id)"
          :icon="section.icon"
          :label="section.label"
          :tooltip="!collapsed"
          :active="section.id === currentSection?.id"
          hide-active-bg
          @mouseenter="onRailItemEnter(section.id)"
          @click="selectSection(section.id)"
        />
      </div>

      <div class="flex-1" />

      <slot name="footer" />

      <AppNavRailItem v-if="onSettings" icon="settings" :label="t('a11y.settings')" @click="onSettings()" />

      <div
        v-if="userInitials"
        class="flex size-9 shrink-0 items-center justify-center rounded-full border border-(--color-border-sidebar-strong) bg-(--color-bg-sidebar-active) text-body-sm-semibold text-(--color-text-on-dark)"
      >
        {{ userInitials }}
      </div>
    </div>

    <!-- Right 272px panel (smoothly collapses/expands) -->
    <div
      v-if="currentSection"
      :inert="collapsed || undefined"
      :class="[
        'h-full min-h-0 shrink-0 overflow-hidden transition-all duration-300 ease-in-out motion-reduce:transition-none',
        collapsed ? 'pointer-events-none w-0 opacity-0' : 'w-68 opacity-100',
      ]"
    >
      <div class="flex h-full w-68 flex-col">
        <div
          class="flex h-20 shrink-0 items-center justify-between border-b border-(--color-border-sidebar) px-(--space-20)"
        >
          <div class="flex min-w-0 flex-col gap-0.5">
            <span v-if="brand" class="truncate text-overline text-(--color-text-on-dark-subtle)">{{ brand }}</span>
            <span class="truncate text-heading-panel text-(--color-text-on-dark)">{{ currentSection.label }}</span>
          </div>
          <button
            v-if="collapsible"
            type="button"
            :aria-label="t('a11y.collapse')"
            :title="t('a11y.collapse')"
            class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-(--color-border-sidebar-strong) bg-(--color-bg-sidebar-active) text-(--color-text-on-dark) transition-colors hover:bg-(--color-bg-sidebar-hover)"
            @click="collapsed = true"
          >
            <AppIcon name="chevron-left" :size="16" />
          </button>
        </div>

        <nav
          ref="navEl"
          :aria-label="currentSection.label"
          class="relative flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-(--space-12) pt-(--space-12) pb-(--space-16)"
        >
          <span
            v-if="navIndicator"
            aria-hidden="true"
            :style="indicatorStyle(navIndicator, navTransition)"
            class="pointer-events-none absolute top-0 left-0 rounded-md bg-(--color-bg-sidebar-hover)"
          >
            <span class="absolute top-1.75 left-0 h-5 w-0.75 rounded-xs bg-(--color-accent-default)" />
          </span>
          <AppSidebarNavGroups
            :groups="currentSection.groups"
            :active-item-id="currentItemId"
            :set-item-ref="setNavItemRef"
            @select="(item) => emit('select-item', currentSection!.id, item)"
          />
        </nav>
      </div>
    </div>

    <!-- Collapsed flyout (Figma 29:5486): 8px right of the rail, top aligned with its rail item -->
    <nav
      v-if="flyoutSection"
      :id="flyoutId"
      ref="flyoutEl"
      :aria-label="flyoutSection.label"
      :style="{ top: `${flyoutTop}px` }"
      class="animate-sidebar-flyout absolute left-18 z-40 pl-2"
      @mouseenter="onFlyoutEnter"
    >
      <div
        :class="[
          'flex w-65 flex-col gap-0.5 overflow-y-auto rounded-xl border border-(--color-border-sidebar-strong) bg-(--color-bg-app) p-2 shadow-(--shadow-flyout)',
          FLYOUT_MAX_H,
        ]"
      >
        <div class="sticky top-0 z-10 bg-(--color-bg-app) px-3 pt-1.5 pb-2">
          <p class="text-body-semibold text-(--color-text-on-dark)">{{ flyoutSection.label }}</p>
        </div>
        <AppSidebarNavGroups
          :groups="flyoutSection.groups"
          :active-item-id="currentItemId"
          flyout
          @select="onFlyoutSelect"
        />
      </div>
    </nav>
  </aside>
</template>
