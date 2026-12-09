<script setup lang="ts">
import { computed } from "vue";
import { cn } from "@/utils/cn";
import { useClickEffect, type ClickEffect } from "@/composables/useClickEffect";
import AppIcon from "./AppIcon.vue";
import RippleLayer from "./RippleLayer.vue";
import type { IconName } from "./icons";

export type ButtonVariant = "primary" | "dark" | "secondary" | "danger";
export type ButtonSize = "md" | "sm";

export interface AppButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  /** Press feedback. Defaults to `'inset'`. */
  clickEffect?: ClickEffect;
  /** Stretch to the container width. */
  fullWidth?: boolean;
  /** Renders a link (`<a>`) that looks like the button. Disabled/loading links drop `href`. */
  href?: string;
  target?: string;
}

const {
  variant = "primary",
  size = "md",
  leadingIcon,
  trailingIcon,
  loading = false,
  disabled = false,
  type = "button",
  clickEffect = "inset",
  fullWidth = false,
  href,
  target,
} = defineProps<AppButtonProps>();

const emit = defineEmits<{ click: [event: MouseEvent] }>();
const slots = defineSlots<{ default?(): unknown }>();

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "h-10 px-(--space-14) gap-(--space-8) text-body-medium",
  sm: "h-8.5 px-(--space-12) gap-(--space-6) text-body-sm-medium",
};
const ICON_ONLY_CLASSES: Record<ButtonSize, string> = { md: "w-10 px-0", sm: "w-8.5 px-0" };
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-(--color-accent-default) text-(--color-text-on-accent) focus-visible:shadow-(--shadow-focus-ring)",
  dark: "bg-(--color-bg-inverse) text-(--color-text-on-dark) focus-visible:shadow-(--shadow-focus-ring)",
  secondary:
    "bg-(--color-bg-surface) text-(--color-text-primary) border border-(--color-border-control) focus-visible:shadow-(--shadow-focus-ring)",
  danger: "bg-(--color-status-danger) text-(--color-text-on-accent) focus-visible:shadow-(--shadow-focus-ring-danger)",
};
// Applied only while the button is usable, so disabled/loading need no overrides (works for <a> too).
const HOVER_CLASSES: Record<ButtonVariant, string> = {
  primary: "hover:bg-(--color-accent-hover)",
  dark: "hover:bg-(--color-bg-inverse-hover)",
  secondary: "hover:bg-(--color-bg-hover) hover:border-(--color-border-hover)",
  danger: "hover:bg-(--color-status-danger-hover)",
};
const INSET_CLASSES: Record<ButtonVariant, string> = {
  primary: "active:bg-(--color-accent-hover) active:shadow-(--shadow-pressed-strong)",
  dark: "active:bg-(--color-bg-inverse) active:shadow-(--shadow-pressed-dark)",
  secondary: "active:bg-(--color-bg-hover) active:border-(--color-border-hover) active:shadow-(--shadow-pressed)",
  danger: "active:bg-(--color-status-danger-hover) active:shadow-(--shadow-pressed-strong)",
};

const isBlocked = computed(() => disabled || loading);
const iconOnly = computed(() => !slots.default);
const lead = computed<IconName | undefined>(() => (loading ? "spinner" : leadingIcon));
const { ripples, isRipple, onPointerDown, dismissRipple } = useClickEffect(() => clickEffect, isBlocked);

const classes = computed(() =>
  cn(
    "ui-btn inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg transition duration-100 outline-none select-none",
    SIZE_CLASSES[size],
    iconOnly.value && ICON_ONLY_CLASSES[size],
    VARIANT_CLASSES[variant],
    !isBlocked.value && HOVER_CLASSES[variant],
    !isBlocked.value && (isRipple.value ? "relative overflow-hidden" : INSET_CLASSES[variant]),
    disabled && "cursor-not-allowed border-(--color-border-default) bg-(--color-bg-disabled) text-(--color-text-disabled)",
    loading && "cursor-wait",
    fullWidth && "w-full",
  ),
);

function onClick(e: MouseEvent) {
  if (isBlocked.value) return e.preventDefault();
  emit("click", e);
}
</script>

<!--
  Action button matching Figma Button (node 8:167): primary, dark, secondary, danger in md (40px)
  and sm (34px). No default slot = square icon-only button; pass `aria-label` then.
  ponytail: no `tooltip` prop as in the React kit — wrap the button in <AppTooltip>.
-->
<template>
  <component
    :is="href !== undefined ? 'a' : 'button'"
    :type="href === undefined ? type : undefined"
    :disabled="href === undefined ? disabled : undefined"
    :href="href !== undefined && !isBlocked ? href : undefined"
    :target="href !== undefined ? target : undefined"
    :rel="target === '_blank' ? 'noopener noreferrer' : undefined"
    :aria-disabled="href !== undefined && isBlocked ? true : undefined"
    :aria-busy="loading || undefined"
    :data-variant="variant"
    :class="classes"
    @pointerdown="onPointerDown"
    @click="onClick"
  >
    <RippleLayer v-if="isRipple" :ripples="ripples" @dismiss="dismissRipple" />
    <AppIcon v-if="lead" :name="lead" :size="16" :spin="loading" class="relative z-10" />
    <span v-if="!iconOnly" class="relative z-10"><slot /></span>
    <AppIcon v-if="!loading && trailingIcon" :name="trailingIcon" :size="16" class="relative z-10" />
  </component>
</template>
