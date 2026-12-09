<script setup lang="ts">
import { computed } from "vue";
import { cn } from "@/utils/cn";
import { surfaceClickEffectClasses, useClickEffect, type ClickEffect } from "@/composables/useClickEffect";
import AppIcon from "./AppIcon.vue";
import RippleLayer from "./RippleLayer.vue";
import type { IconName } from "./icons";

export interface AppIconButtonProps {
  icon: IconName;
  /** Accessible name; defaults to the icon name. Wrap in <AppTooltip> for a visible hint. */
  label?: string;
  size?: 36 | 34;
  disabled?: boolean;
  clickEffect?: ClickEffect;
  /** Spinner instead of the icon; clicks are ignored. */
  loading?: boolean;
  /** Toggle state (filters on, favourite): sets `aria-pressed` and the selected look. */
  pressed?: boolean;
  /** Small dot in the corner, e.g. unread notifications. */
  dot?: boolean;
}

const {
  icon,
  label,
  size = 36,
  disabled = false,
  clickEffect = "inset",
  loading = false,
  pressed,
  dot = false,
} = defineProps<AppIconButtonProps>();
const emit = defineEmits<{ click: [event: MouseEvent] }>();

const isBlocked = computed(() => disabled || loading);
const { ripples, isRipple, onPointerDown, dismissRipple } = useClickEffect(() => clickEffect, isBlocked);

const classes = computed(() =>
  cn(
    "ui-btn relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border transition duration-100 outline-none select-none",
    disabled
      ? "cursor-not-allowed border-(--color-border-default) bg-(--color-bg-disabled) text-(--color-text-disabled)"
      : cn(
          "focus-visible:shadow-(--shadow-focus-ring)",
          pressed
            ? "border-(--color-accent-border) bg-(--color-accent-soft) text-(--color-accent-text)"
            : "border-(--color-border-control) bg-(--color-bg-surface) text-(--color-text-primary)",
          !loading && "hover:border-(--color-border-hover) hover:bg-(--color-bg-hover)",
          !loading && surfaceClickEffectClasses(clickEffect),
        ),
    loading && "cursor-wait",
  ),
);
</script>

<!-- Square icon-only button (36px, 34px in pagination) matching Figma node 123:931. -->
<template>
  <button
    type="button"
    :disabled="disabled"
    :aria-label="label ?? icon"
    :aria-pressed="pressed"
    :aria-busy="loading || undefined"
    data-variant="secondary"
    :style="{ width: `${size}px`, height: `${size}px` }"
    :class="classes"
    @pointerdown="onPointerDown"
    @click="!isBlocked && emit('click', $event)"
  >
    <RippleLayer v-if="isRipple" :ripples="ripples" :duration-ms="460" @dismiss="dismissRipple" />
    <AppIcon :name="loading ? 'spinner' : icon" :size="18" :spin="loading" class="relative z-10" />
    <span
      v-if="dot"
      aria-hidden="true"
      class="absolute top-1.5 right-1.5 z-10 size-2 rounded-full bg-(--color-status-danger) ring-2 ring-(--color-bg-surface)"
    />
  </button>
</template>
