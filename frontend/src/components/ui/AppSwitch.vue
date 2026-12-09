<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { cn } from "@/utils/cn";
import AppIcon from "./AppIcon.vue";
import { useFieldAttrs } from "./fieldStyles";

export interface AppSwitchProps {
  label?: string;
  /** Secondary line under the label. The `description` slot replaces it. */
  description?: string;
  /** `start` puts the text before the switch (settings rows: add `class="w-full justify-between"`). */
  labelPlacement?: "start" | "end";
  /** Spinner in the thumb while a change is being saved; clicks are ignored. */
  loading?: boolean;
  disabled?: boolean;
}

defineOptions({ inheritAttrs: false });

const { label, description, labelPlacement = "end", loading = false, disabled = false } = defineProps<AppSwitchProps>();

const model = defineModel<boolean>({ default: false });
const slots = defineSlots<{ default?(): unknown; description?(): unknown }>();

const { control, rootClass, rootStyle } = useFieldAttrs();
const inputRef = useTemplateRef<HTMLInputElement>("input");

const hasLabel = computed(() => Boolean(label || slots.default));
const hasDescription = computed(() => Boolean(description || slots.description));

function onClick(e: MouseEvent) {
  // Cancelling the click keeps the checkbox as it was, so no change event and no model update.
  if (loading) e.preventDefault();
}

defineExpose({ focus: () => inputRef.value?.focus(), input: inputRef });
</script>

<!-- 36x20 toggle switch matching Figma Switch (node 121:666). A real checkbox with role="switch". -->
<template>
  <!-- items-start: toggling the description must not move the control; align-top: a baseline would follow the spinner -->
  <label
    :class="
      cn(
        'group relative inline-flex items-start gap-2.5 align-top select-none',
        labelPlacement === 'start' && 'flex-row-reverse',
        disabled ? 'cursor-not-allowed' : loading ? 'cursor-wait' : 'cursor-pointer',
        rootClass,
      )
    "
    :style="rootStyle"
  >
    <input
      ref="input"
      v-model="model"
      type="checkbox"
      role="switch"
      v-bind="control"
      :disabled
      :aria-busy="loading || undefined"
      class="sr-only"
      @click="onClick"
    />
    <span
      aria-hidden="true"
      :class="
        cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-all',
          disabled
            ? 'border border-(--color-border-default) bg-(--color-bg-disabled) group-has-checked:border-0 group-has-checked:bg-(--color-text-disabled)'
            : cn(
                'bg-(--color-border-control) group-has-checked:bg-(--color-accent-default) group-has-focus-visible:shadow-(--shadow-focus-ring)',
                !loading && 'group-hover:bg-(--color-border-hover)',
              ),
        )
      "
    >
      <span
        class="flex size-4 translate-x-0 items-center justify-center rounded-full bg-(--color-bg-surface) shadow-xs transition-transform group-has-checked:translate-x-4"
      >
        <AppIcon v-if="loading" name="spinner" :size="12" spin class="text-(--color-text-muted)" />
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
