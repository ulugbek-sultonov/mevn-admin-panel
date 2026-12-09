<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { cn } from "@/utils/cn";
import AppCloseButton from "@/components/ui/AppCloseButton.vue";
import AppIcon from "@/components/ui/AppIcon.vue";
import AppInput from "@/components/ui/AppInput.vue";
import type { IconName } from "@/components/ui/icons";

export interface ToolbarTab {
  id: string;
  label: string;
  count?: number | string;
  icon?: IconName;
  disabled?: boolean;
}

export interface AppliedFilterChip {
  id: string;
  label: string;
}

const {
  tabs = [],
  searchPlaceholder,
  appliedFilters = [],
  onResetFilters,
} = defineProps<{
  /** Status tabs (segmented). Empty: no tab strip. */
  tabs?: ToolbarTab[];
  searchPlaceholder?: string;
  appliedFilters?: AppliedFilterChip[];
  /** Declared as a prop so that listening to `@reset-filters` is what shows the "Clear all" link. */
  onResetFilters?: () => void;
}>();

const emit = defineEmits<{ "filter-click": []; "remove-filter": [id: string] }>();

/** Active tab id. */
const tab = defineModel<string>("tab");
const search = defineModel<string>("search", { default: "" });

const { t } = useI18n();
const isApplied = computed(() => appliedFilters.length > 0);

// --- Tab strip: WAI-ARIA tabs with roving tabindex, arrows / Home / End, automatic activation ---
const tabButtons = new Map<string, HTMLButtonElement>();
const enabledTabs = computed(() => tabs.filter((item) => !item.disabled));
// The active tab is the single Tab stop (first enabled one if the active is disabled).
const tabStop = computed(() =>
  enabledTabs.value.some((item) => item.id === tab.value) ? tab.value : enabledTabs.value[0]?.id,
);

function setTabRef(id: string, el: unknown) {
  if (el instanceof HTMLButtonElement) tabButtons.set(id, el);
}

function onTabKeydown(e: KeyboardEvent) {
  const list = enabledTabs.value;
  const current = list.findIndex((item) => tabButtons.get(item.id) === document.activeElement);
  if (current === -1) return;
  let target: number;
  if (e.key === "ArrowRight") target = (current + 1) % list.length;
  else if (e.key === "ArrowLeft") target = (current - 1 + list.length) % list.length;
  else if (e.key === "Home") target = 0;
  else if (e.key === "End") target = list.length - 1;
  else return;
  e.preventDefault();
  const id = list[target].id;
  tabButtons.get(id)?.focus();
  tab.value = id;
}

const FILTER_BTN_BASE =
  "inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-solid px-3.5 text-body-medium transition-[background-color,border-color,box-shadow] duration-100 outline-none select-none focus-visible:shadow-(--shadow-focus-ring)"; // design-ok: transition list from the kit
const FILTER_BTN_APPLIED =
  "border-(--color-accent-border) bg-(--color-accent-soft) text-(--color-accent-text) hover:bg-(--color-accent-soft-strong) active:bg-(--color-accent-soft-strong) active:shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)]"; // design-ok: pressed shadow from the kit
const FILTER_BTN_IDLE =
  "border-(--color-border-control) bg-(--color-bg-surface) text-(--color-text-primary) hover:border-(--color-border-hover) hover:bg-(--color-bg-hover) active:bg-(--color-bg-muted) active:border-(--color-border-hover) active:shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)]"; // design-ok: pressed shadow from the kit
</script>

<!--
  Registry toolbar matching Figma Toolbar (node 127:801): status tabs + search field +
  filter button (Figma node 127:689) + optional applied filter chips strip (Chip, node 127:788).
-->
<template>
  <div class="flex w-full flex-col gap-3">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div
        v-if="tabs.length"
        role="tablist"
        aria-orientation="horizontal"
        class="relative inline-flex flex-wrap items-center gap-0.5 rounded-lg bg-(--color-bg-muted) p-0.75"
        @keydown="onTabKeydown"
      >
        <button
          v-for="item in tabs"
          :key="item.id"
          :ref="(el) => setTabRef(item.id, el)"
          type="button"
          role="tab"
          :aria-selected="item.id === tab"
          :tabindex="item.id === tabStop ? 0 : -1"
          :disabled="item.disabled"
          class="group relative z-10 inline-flex h-8.5 shrink-0 cursor-pointer items-center gap-(--space-6) rounded-md px-(--space-14) text-body-medium whitespace-nowrap text-(--color-text-muted) transition-colors duration-200 outline-none select-none hover:text-(--color-text-primary) focus-visible:shadow-(--shadow-focus-ring) disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-(--color-text-muted) aria-selected:bg-(--color-bg-surface) aria-selected:text-(--color-text-primary)"
          @click="tab = item.id"
        >
          <AppIcon v-if="item.icon" :name="item.icon" :size="16" />
          <span>{{ item.label }}</span>
          <span
            v-if="item.count !== undefined"
            class="inline-flex items-center rounded-sm bg-(--color-bg-track) px-(--space-6) text-caption text-(--color-text-muted) transition-colors duration-200 group-aria-selected:bg-(--color-accent-soft-strong) group-aria-selected:text-(--color-accent-text)"
          >
            {{ item.count }}
          </span>
        </button>
      </div>

      <div class="ml-auto flex items-center gap-2">
        <div class="w-55">
          <AppInput
            v-model="search"
            leading-icon="search"
            :placeholder="searchPlaceholder ?? t('form.searchPlaceholder')"
          />
        </div>
        <button
          type="button"
          :class="cn(FILTER_BTN_BASE, isApplied ? FILTER_BTN_APPLIED : FILTER_BTN_IDLE)"
          @click="emit('filter-click')"
        >
          <AppIcon
            name="filter"
            :size="16"
            :class="isApplied ? 'text-(--color-accent-text)' : 'text-(--color-text-primary)'"
          />
          <span>{{ t("toolbar.filter") }}</span>
          <span
            v-if="isApplied"
            class="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-(--color-accent-default) px-1.5 text-caption-medium text-(--color-text-on-accent)"
          >
            {{ appliedFilters.length }}
          </span>
        </button>
      </div>
    </div>

    <div v-if="isApplied" class="flex flex-wrap items-center gap-2">
      <span class="text-body-sm text-(--color-text-muted)">{{ t("toolbar.filtersLabel") }}</span>
      <span
        v-for="chip in appliedFilters"
        :key="chip.id"
        class="inline-flex h-7 shrink-0 items-center gap-(--space-6) rounded-full bg-(--color-bg-muted) px-(--space-10) text-body-sm-medium whitespace-nowrap text-(--color-text-primary)"
      >
        <span>{{ chip.label }}</span>
        <AppCloseButton
          :icon-size="12"
          :label="t('a11y.remove', { label: chip.label })"
          class="size-4 rounded-full duration-100 active:bg-(--color-border-default)"
          @click="emit('remove-filter', chip.id)"
        />
      </span>
      <button
        v-if="onResetFilters"
        type="button"
        class="cursor-pointer text-body-sm-medium text-(--color-accent-text) hover:underline"
        @click="onResetFilters()"
      >
        {{ t("toolbar.resetAll") }}
      </button>
    </div>
  </div>
</template>
