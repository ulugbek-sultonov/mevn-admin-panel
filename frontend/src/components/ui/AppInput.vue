<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import { cn } from "@/utils/cn";
import AppCloseButton from "./AppCloseButton.vue";
import AppIcon from "./AppIcon.vue";
import type { IconName } from "./icons";
import { FIELD_SIZE_CLASSES, fieldShellClasses, isAriaInvalid, useFieldAttrs, type FieldSize } from "./fieldStyles";

export interface AppInputProps {
  size?: FieldSize;
  type?: string;
  leadingIcon?: IconName;
  /** Fixed text before the value, e.g. `+998` or `UZS`. The `prefix` slot replaces it. */
  prefix?: string;
  /** Fixed text after the value, e.g. `kg` or `%`. The `suffix` slot replaces it. */
  suffix?: string;
  clearable?: boolean;
  /** Spinner at the end, e.g. while a search or a check runs. The input stays editable. */
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
  readonly?: boolean;
}

defineOptions({ inheritAttrs: false });

const {
  size = "md",
  type = "text",
  leadingIcon,
  prefix,
  suffix,
  clearable = true,
  loading = false,
  error = false,
  disabled = false,
  readonly = false,
} = defineProps<AppInputProps>();

// `type="number"` makes Vue's v-model hand back a number.
const model = defineModel<string | number | null>({ default: "" });
const emit = defineEmits<{ clear: [] }>();
defineSlots<{ prefix?(): unknown; suffix?(): unknown }>();

const { t } = useI18n();
const { control, rootClass, rootStyle } = useFieldAttrs();
const inputRef = useTemplateRef<HTMLInputElement>("input");
const revealed = ref(false);

const isError = computed(() => error || isAriaInvalid(control.value["aria-invalid"]));
const isPassword = computed(() => type === "password");
const showClear = computed(
  () => clearable && !disabled && !readonly && !isPassword.value && String(model.value ?? "").length > 0,
);
const mutedTone = computed(() => (disabled ? "text-(--color-text-disabled)" : "text-(--color-text-muted)"));

const rootClasses = computed(() =>
  cn(
    "flex w-full items-center gap-(--space-8) border border-solid transition-shadow",
    FIELD_SIZE_CLASSES[size],
    fieldShellClasses({ disabled, error: isError.value, readOnly: readonly }),
    rootClass.value,
  ),
);

function focus() {
  inputRef.value?.focus();
}

function clear() {
  model.value = "";
  focus();
  emit("clear");
}

defineExpose({ focus, input: inputRef });
</script>

<!--
  Single-line text input matching Figma Input field (node 120:532). `type="password"` adds a
  show/hide button. `class`/`style` go on the shell; other attrs (name, placeholder, autocomplete,
  listeners…) on the native <input>.
-->
<template>
  <div :class="rootClasses" :style="rootStyle" @click="!disabled && focus()">
    <AppIcon v-if="leadingIcon" :name="leadingIcon" :size="16" :class="mutedTone" />
    <span v-if="prefix || $slots.prefix" :class="['shrink-0', mutedTone]">
      <slot name="prefix">{{ prefix }}</slot>
    </span>

    <input
      ref="input"
      v-model="model"
      v-bind="control"
      :type="isPassword && revealed ? 'text' : type"
      :disabled
      :readonly
      :aria-invalid="isError || undefined"
      :aria-busy="loading || undefined"
      :class="[
        'min-w-0 flex-1 bg-transparent outline-none placeholder:text-(--color-text-placeholder)',
        disabled ? 'cursor-not-allowed text-(--color-text-disabled)' : 'text-(--color-text-primary)',
      ]"
    />

    <AppIcon v-if="loading" name="spinner" :size="16" spin class="text-(--color-text-muted)" />

    <AppCloseButton v-if="showClear" :label="t('a11y.clear')" class="hover:bg-(--color-bg-muted)" @click.stop="clear" />

    <span v-if="suffix || $slots.suffix" :class="['shrink-0', mutedTone]">
      <slot name="suffix">{{ suffix }}</slot>
    </span>

    <button
      v-if="isPassword && !disabled"
      type="button"
      :aria-label="t(revealed ? 'a11y.hidePassword' : 'a11y.showPassword')"
      :aria-pressed="revealed"
      class="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-(--color-text-muted) transition-colors outline-none hover:bg-(--color-bg-muted) hover:text-(--color-text-primary) focus-visible:shadow-(--shadow-focus-ring) aria-pressed:text-(--color-accent-text)"
      @click.stop="revealed = !revealed"
    >
      <AppIcon name="eye" :size="16" />
    </button>
  </div>
</template>
