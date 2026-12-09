<script setup lang="ts">
import { computed, mergeProps, ref, useTemplateRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { cn } from "@/utils/cn";
import { useSelectPopup } from "@/composables/useSelectPopup";
import AppCheckbox from "./AppCheckbox.vue";
import AppCloseButton from "./AppCloseButton.vue";
import AppIcon from "./AppIcon.vue";
import type { IconName } from "./icons";
import { FIELD_SIZE_CLASSES, fieldShellClasses, isAriaInvalid, useFieldAttrs, type FieldSize } from "./fieldStyles";

export interface SelectOption {
  value: string;
  label: string;
  count?: number | string;
  disabled?: boolean;
}

export interface AppSelectProps {
  options: SelectOption[];
  /** Multi-select with removable tags; v-model is then a `string[]`. */
  multiple?: boolean;
  placeholder?: string;
  size?: FieldSize;
  /** Single select only. */
  leadingIcon?: IconName;
  clearable?: boolean;
  searchable?: boolean;
  /** Options are being fetched: spinner instead of the chevron, skeleton rows in the open menu. */
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
  /** Multi: tags shown while closed; the rest collapse into a +N pill. */
  maxVisibleTags?: number;
  /** Multi: selection limit; the other options turn disabled once it is reached. */
  maxSelected?: number;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptySubtitle?: string;
}

defineOptions({ inheritAttrs: false });

const {
  options,
  multiple = false,
  placeholder,
  size = "md",
  leadingIcon,
  clearable = true,
  searchable = true,
  loading = false,
  error = false,
  disabled = false,
  maxVisibleTags = 3,
  maxSelected,
  searchPlaceholder,
  emptyTitle,
  emptySubtitle,
} = defineProps<AppSelectProps>();

/** `string | undefined` for a single select, `string[]` with `multiple`. */
const model = defineModel<string | string[] | undefined>();

const SKELETON_WIDTHS = [160, 120, 180, 140];
const SKELETON_CLASS = "h-2.5 animate-pulse rounded-[5px] bg-(--color-bg-muted)"; // design-ok: Figma skeleton radius

const { t } = useI18n();
const { control, rootClass, rootStyle } = useFieldAttrs();
const { open, close, rootRef, comboRef, listboxId, comboboxProps } = useSelectPopup(() => disabled);
const searchRef = useTemplateRef<HTMLInputElement>("search");
const listRef = useTemplateRef<HTMLDivElement>("list");

const isError = computed(() => error || isAriaInvalid(control.value["aria-invalid"]));
const values = computed<string[]>(() =>
  Array.isArray(model.value) ? model.value : model.value ? [model.value] : [],
);
const selectedOption = computed(() => (multiple ? undefined : options.find((opt) => opt.value === model.value)));
const selectedItems = computed(() => options.filter((opt) => values.value.includes(opt.value)));
const visibleItems = computed(() => (open.value ? selectedItems.value : selectedItems.value.slice(0, maxVisibleTags)));
const hiddenCount = computed(() => (open.value ? 0 : Math.max(0, selectedItems.value.length - maxVisibleTags)));
const showClear = computed(
  () => clearable && !disabled && (multiple ? selectedItems.value.length > 0 : Boolean(selectedOption.value)),
);

const limitReached = computed(() => multiple && maxSelected !== undefined && values.value.length >= maxSelected);
const menuOptions = computed(() =>
  limitReached.value
    ? options.map((opt) => (values.value.includes(opt.value) ? opt : { ...opt, disabled: true }))
    : options,
);
const selectedLabel = computed(() =>
  maxSelected !== undefined
    ? t("form.selectedOfMax", { count: values.value.length, max: maxSelected })
    : t("form.selectedCount", { count: values.value.length }),
);

// --- Menu: search, highlight (active descendant), keyboard ---
const query = ref("");
const activeValue = ref<string | null>(null);

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return menuOptions.value;
  return menuOptions.value.filter((opt) => opt.label.toLowerCase().includes(q));
});
const enabled = computed(() => filtered.value.filter((opt) => !opt.disabled));
// Keep the highlight while it is still in the filtered list, otherwise fall back to the selection or the first option.
const active = computed(
  () =>
    enabled.value.find((opt) => opt.value === activeValue.value) ??
    enabled.value.find((opt) => values.value.includes(opt.value)) ??
    enabled.value[0],
);
const optionId = (idx: number) => `${listboxId}-${idx}`;
const activeId = computed(() =>
  open.value && active.value && !loading ? optionId(filtered.value.indexOf(active.value)) : undefined,
);

watch(
  open,
  (isOpen) => {
    if (isOpen) (searchable ? searchRef.value : listRef.value)?.focus();
    else {
      query.value = "";
      activeValue.value = null;
    }
  },
  { flush: "post" },
);

watch(
  activeId,
  (id) => {
    if (id) document.getElementById(id)?.scrollIntoView({ block: "nearest" });
  },
  { flush: "post" },
);

function select(value: string) {
  if (multiple) {
    model.value = values.value.includes(value) ? values.value.filter((v) => v !== value) : [...values.value, value];
  } else {
    model.value = value;
    close();
  }
}

function clearAll() {
  model.value = multiple ? [] : undefined;
}

function move(step: 1 | -1) {
  const list = enabled.value;
  if (list.length === 0) return;
  const current = active.value ? list.indexOf(active.value) : -1;
  const next = current === -1 ? (step === 1 ? 0 : list.length - 1) : (current + step + list.length) % list.length;
  activeValue.value = list[next].value;
}

function onMenuKeydown(e: KeyboardEvent) {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    move(e.key === "ArrowDown" ? 1 : -1);
  } else if (e.key === "Enter" && active.value && !loading) {
    e.preventDefault();
    select(active.value.value);
  }
}

const comboClasses = computed(() =>
  cn(
    "flex w-full items-center border border-solid transition-shadow outline-none select-none",
    multiple
      ? cn(
          "gap-(--space-6)",
          size === "md"
            ? "min-h-10 rounded-lg px-(--space-8) py-(--space-6) text-body"
            : "min-h-8 rounded-md px-(--space-6) py-(--space-4) text-body-sm",
        )
      : cn("gap-(--space-8)", FIELD_SIZE_CLASSES[size]),
    !disabled && "cursor-pointer",
    fieldShellClasses({ disabled, error: isError.value, open: open.value }),
  ),
);

function optionClasses(opt: SelectOption) {
  const selected = values.value.includes(opt.value);
  return cn(
    "group flex h-9 w-full shrink-0 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-left transition-colors aria-disabled:cursor-not-allowed",
    // Highlight and single-selected both set the background; selected must win (cn keeps the later one).
    opt.value === active.value?.value && !opt.disabled && "bg-(--color-bg-hover)",
    !multiple && selected && !opt.disabled && "bg-(--color-bg-selected)",
  );
}
</script>

<!--
  Select field with an integrated searchable dropdown: single (Figma node 120:677) or, with
  `multiple`, removable tags and a +N overflow pill (node 120:776; all tags wrap while open).
  Menu matches Figma Select menu (node 122:705). Keyboard: Enter / Space / arrows open,
  arrows move the highlight, Enter selects, Escape closes.
-->
<template>
  <div ref="rootRef" :class="cn('relative w-full', rootClass)" :style="rootStyle">
    <div
      ref="comboRef"
      v-bind="mergeProps(control, comboboxProps)"
      :aria-invalid="isError || undefined"
      :class="comboClasses"
    >
      <template v-if="!multiple">
        <AppIcon
          v-if="leadingIcon"
          :name="leadingIcon"
          :size="16"
          :class="disabled ? 'text-(--color-text-disabled)' : 'text-(--color-text-muted)'"
        />
        <span
          :class="[
            'min-w-0 flex-1 truncate',
            disabled
              ? 'text-(--color-text-disabled)'
              : selectedOption
                ? 'text-(--color-text-primary)'
                : 'text-(--color-text-placeholder)',
          ]"
        >
          {{ selectedOption ? selectedOption.label : (placeholder ?? t("form.selectPlaceholder")) }}
        </span>
      </template>

      <div v-else class="flex min-w-0 flex-1 flex-wrap items-center gap-(--space-6)">
        <span v-if="selectedItems.length === 0" class="pl-1 text-(--color-text-placeholder)">
          {{ placeholder ?? t("form.multiSelectPlaceholder") }}
        </span>
        <template v-else>
          <span
            v-for="item in visibleItems"
            :key="item.value"
            class="inline-flex items-center gap-(--space-4) rounded-sm bg-(--color-bg-muted) px-(--space-8) py-(--space-2) text-caption-medium"
          >
            <span :class="disabled ? 'text-(--color-text-disabled)' : 'text-(--color-text-primary)'">{{ item.label }}</span>
            <AppCloseButton
              v-if="!disabled"
              :icon-size="12"
              :label="t('a11y.remove', { label: item.label })"
              class="size-3.5"
              @click.stop="select(item.value)"
            />
          </span>
          <span
            v-if="hiddenCount > 0"
            class="inline-flex items-center rounded-sm bg-(--color-accent-soft) px-(--space-8) py-(--space-2) text-caption-medium text-(--color-accent-text)"
          >
            +{{ hiddenCount }}
          </span>
        </template>
      </div>

      <AppCloseButton v-if="showClear" :label="t('a11y.clear')" class="hover:bg-(--color-bg-muted)" @click.stop="clearAll" />

      <AppIcon v-if="loading" name="spinner" :size="16" spin class="text-(--color-text-muted)" />
      <AppIcon
        v-else
        :name="open ? 'chevron-up' : 'chevron-down'"
        :size="16"
        :class="disabled ? 'text-(--color-text-disabled)' : 'text-(--color-text-muted)'"
      />
    </div>

    <div v-if="open" :class="['absolute top-full left-0 z-40 mt-1.5 w-full', multiple ? 'min-w-68' : 'min-w-60']">
      <div
        class="flex w-full flex-col gap-0.5 rounded-xl border border-(--color-border-default) bg-(--color-bg-surface) p-1.5 shadow-(--shadow-popover)"
        @keydown="onMenuKeydown"
      >
        <template v-if="searchable">
          <div class="flex h-9 w-full shrink-0 items-center gap-2 rounded-md bg-(--color-bg-subtle) px-2.5">
            <AppIcon name="search" :size="16" class="text-(--color-text-muted)" />
            <input
              ref="search"
              v-model="query"
              type="text"
              :placeholder="searchPlaceholder ?? t('form.searchInMenu')"
              :aria-controls="listboxId"
              :aria-activedescendant="activeId"
              aria-autocomplete="list"
              class="min-w-0 flex-1 bg-transparent text-body text-(--color-text-primary) outline-none placeholder:text-(--color-text-placeholder)"
            />
            <AppCloseButton v-if="query" :icon-size="12" :label="t('a11y.clear')" @click="query = ''" />
          </div>
          <div class="h-1 w-full shrink-0" />
        </template>

        <div
          :id="listboxId"
          ref="list"
          role="listbox"
          :aria-multiselectable="multiple || undefined"
          :aria-busy="loading || undefined"
          :aria-activedescendant="searchable ? undefined : activeId"
          :tabindex="searchable ? undefined : -1"
          class="flex max-h-60 flex-col gap-0.5 overflow-y-auto outline-none"
        >
          <div v-if="loading" class="flex flex-col gap-3 px-2.5 py-2">
            <div v-for="w in SKELETON_WIDTHS" :key="w" :style="{ width: `${w}px` }" :class="SKELETON_CLASS" />
          </div>

          <div v-else-if="filtered.length === 0" class="flex flex-col items-center gap-1 px-3 py-5 text-center">
            <p class="text-body-medium text-(--color-text-primary)">{{ emptyTitle ?? t("form.emptyTitle") }}</p>
            <p class="text-caption text-(--color-text-muted)">{{ emptySubtitle ?? t("form.emptySubtitle") }}</p>
          </div>

          <template v-else>
            <!-- mousedown.prevent keeps focus in the search input / listbox, so the keyboard keeps working after a click. -->
            <div
              v-for="(opt, idx) in filtered"
              :id="optionId(idx)"
              :key="opt.value"
              role="option"
              :aria-selected="values.includes(opt.value)"
              :aria-disabled="opt.disabled || undefined"
              :class="optionClasses(opt)"
              @mousedown.prevent
              @mousemove="!opt.disabled && (activeValue = opt.value)"
              @click="!opt.disabled && select(opt.value)"
            >
              <span v-if="multiple" aria-hidden="true" class="pointer-events-none flex items-center">
                <AppCheckbox :model-value="values.includes(opt.value)" :disabled="opt.disabled" readonly tabindex="-1" />
              </span>
              <span
                :class="[
                  'min-w-0 flex-1 truncate text-body text-(--color-text-primary)',
                  !multiple && 'group-aria-selected:text-(--color-accent-text)',
                  'group-aria-disabled:text-(--color-text-disabled)',
                ]"
              >
                {{ opt.label }}
              </span>
              <span v-if="opt.count !== undefined" class="shrink-0 text-caption text-(--color-text-muted)">{{ opt.count }}</span>
              <AppIcon
                v-if="!multiple && values.includes(opt.value)"
                name="check"
                :size="16"
                class="text-(--color-accent-default)"
              />
            </div>
          </template>
        </div>

        <div
          v-if="multiple && !loading && filtered.length > 0"
          class="mt-1 flex items-center justify-between border-t border-(--color-border-default) px-2.5 pt-2 pb-1 text-body-sm"
        >
          <span class="text-(--color-text-muted)">{{ selectedLabel }}</span>
          <button
            type="button"
            class="cursor-pointer text-body-sm-medium text-(--color-accent-text) hover:underline"
            @click="clearAll"
          >
            {{ t("form.reset") }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
