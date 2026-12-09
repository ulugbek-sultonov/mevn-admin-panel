<script setup lang="ts">
import { computed, onMounted, onUpdated, useTemplateRef } from "vue";
import { cn } from "@/utils/cn";
import AppIcon from "./AppIcon.vue";
import { isAriaInvalid, useFieldAttrs } from "./fieldStyles";

export interface AppCheckboxProps {
  indeterminate?: boolean;
  label?: string;
  /** Secondary line under the label. The `description` slot replaces it. */
  description?: string;
  disabled?: boolean;
}

defineOptions({ inheritAttrs: false });

const { indeterminate = false, label, description, disabled = false } = defineProps<AppCheckboxProps>();

// A boolean, or an array of checked `value`s when several checkboxes share one v-model (native v-model handles both).
const model = defineModel<boolean | unknown[]>({ default: false });
const slots = defineSlots<{ default?(): unknown; description?(): unknown }>();

const { control, rootClass, rootStyle } = useFieldAttrs();
const inputRef = useTemplateRef<HTMLInputElement>("input");

// `indeterminate` is a DOM property only, and a click clears it, so re-apply after every render.
const syncIndeterminate = () => {
  if (inputRef.value) inputRef.value.indeterminate = indeterminate;
};
onMounted(syncIndeterminate);
onUpdated(syncIndeterminate);

const invalid = computed(() => isAriaInvalid(control.value["aria-invalid"]));
const hasLabel = computed(() => Boolean(label || slots.default));
const hasDescription = computed(() => Boolean(description || slots.description));

const boxClasses = computed(() =>
  cn(
    "flex size-4.5 shrink-0 items-center justify-center rounded-[5px] border transition-all", // design-ok: Figma 5px radius
    (hasLabel.value || hasDescription.value) && "mt-px", // centres the 18px box on the first 20px text line
    disabled
      ? "border-(--color-border-default) bg-(--color-bg-disabled) group-has-checked:border-transparent group-has-checked:bg-(--color-text-disabled)"
      : cn(
          "bg-(--color-bg-surface) group-has-checked:border-transparent group-has-checked:bg-(--color-accent-default)",
          invalid.value
            ? "border-(--color-border-danger) group-has-focus-visible:shadow-(--shadow-focus-ring-danger)"
            : "border-(--color-border-control) group-hover:border-(--color-border-hover) group-has-focus-visible:shadow-(--shadow-focus-ring)",
        ),
    indeterminate &&
      (disabled ? "border-transparent bg-(--color-text-disabled)" : "border-transparent bg-(--color-accent-default)"),
  ),
);

defineExpose({ focus: () => inputRef.value?.focus(), input: inputRef });
</script>

<!--
  18x18 checkbox matching Figma Checkbox (node 121:592) with Off / On / Indeterminate states.
  A real <input type="checkbox"> (attrs such as name, value, aria-invalid land on it); the box is
  styled from the input's own :checked state. Label via `label` or the default slot.
-->
<template>
  <!-- items-start: toggling the description must not move the control; align-top: a baseline would follow the icon -->
  <label
    :class="
      cn(
        'group relative inline-flex items-start gap-2.5 align-top select-none',
        disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        rootClass,
      )
    "
    :style="rootStyle"
  >
    <input ref="input" v-model="model" type="checkbox" v-bind="control" :disabled class="sr-only" />
    <span aria-hidden="true" :class="boxClasses">
      <span v-if="indeterminate" class="h-0.5 w-2.5 rounded-xs bg-(--color-text-on-accent)" />
      <!-- Wrapper toggles visibility: AppIcon's own `inline-block` would fight a `hidden` class on it. -->
      <span v-else class="hidden group-has-checked:flex">
        <AppIcon name="check" :size="14" class="text-(--color-text-on-accent)" />
      </span>
    </span>
    <span v-if="hasLabel || hasDescription" class="flex min-w-0 flex-col gap-0.5">
      <span v-if="hasLabel" :class="['text-body', disabled ? 'text-(--color-text-disabled)' : 'text-(--color-text-primary)']">
        <slot>{{ label }}</slot>
      </span>
      <span
        v-if="hasDescription"
        :class="['text-caption', disabled ? 'text-(--color-text-disabled)' : 'text-(--color-text-muted)']"
      >
        <slot name="description">{{ description }}</slot>
      </span>
    </span>
  </label>
</template>
