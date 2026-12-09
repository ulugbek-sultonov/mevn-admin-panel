<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { cn } from "@/utils/cn";
import { fieldShellClasses, isAriaInvalid, useFieldAttrs } from "./fieldStyles";

export interface AppTextareaProps {
  showCounter?: boolean;
  /** Named like the native attribute so `maxlength="200"` also drives the counter. */
  maxlength?: number;
  error?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  /** Grow with the content instead of scrolling (CSS `field-sizing: content`). */
  autoResize?: boolean;
  /** Height cap in text lines for `autoResize`; scrolls after that. */
  maxRows?: number;
  /** User resize handle. Defaults to `vertical`, `none` with `autoResize`. */
  resize?: "none" | "vertical";
}

defineOptions({ inheritAttrs: false });

const {
  showCounter = true,
  maxlength = 500,
  error = false,
  disabled = false,
  readonly = false,
  autoResize = false,
  maxRows,
  resize,
} = defineProps<AppTextareaProps>();

const model = defineModel<string | null>({ default: "" });

const { control, rootClass, rootStyle } = useFieldAttrs();
const textareaRef = useTemplateRef<HTMLTextAreaElement>("textarea");

const length = computed(() => (model.value ?? "").length);
const isError = computed(() => error || isAriaInvalid(control.value["aria-invalid"]));
const resizeMode = computed(() => resize ?? (autoResize ? "none" : "vertical"));

/** Counter turns warning from 90% of `maxlength` and danger at the limit. */
const counterTone = computed(() => {
  if (length.value >= maxlength) return "text-(--color-status-danger-text)";
  if (length.value >= maxlength * 0.9) return "text-(--color-status-warning-text)";
  return "text-(--color-text-muted)";
});

const rootClasses = computed(() =>
  cn(
    "flex w-full flex-col gap-(--space-4) rounded-lg border border-solid px-(--space-12) py-(--space-10) transition-shadow",
    !autoResize && "min-h-26",
    fieldShellClasses({ disabled, error: isError.value, readOnly: readonly }),
    rootClass.value,
  ),
);

defineExpose({ focus: () => textareaRef.value?.focus(), textarea: textareaRef });
</script>

<!-- Multi-line textarea matching Figma Textarea (node 120:801), default height 104px with optional character counter. -->
<template>
  <div :class="rootClasses" :style="rootStyle">
    <!-- ponytail: native field-sizing; browsers without it keep the fixed height. -->
    <textarea
      ref="textarea"
      v-model="model"
      v-bind="control"
      :disabled
      :readonly
      :maxlength
      :aria-invalid="isError || undefined"
      :style="autoResize && maxRows ? { maxHeight: `${maxRows}lh` } : undefined"
      :class="[
        'w-full flex-1 bg-transparent text-body outline-none placeholder:text-(--color-text-placeholder)',
        autoResize ? 'field-sizing-content' : 'min-h-15',
        resizeMode === 'none' ? 'resize-none' : 'resize-y',
        disabled ? 'cursor-not-allowed text-(--color-text-disabled)' : 'text-(--color-text-primary)',
      ]"
    />
    <span v-if="showCounter" :class="['w-full text-right text-caption transition-colors', counterTone]">
      {{ length }} / {{ maxlength }}
    </span>
  </div>
</template>
