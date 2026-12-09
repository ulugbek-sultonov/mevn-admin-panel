<script setup lang="ts">
import { computed } from "vue";
import { cn } from "@/utils/cn";
import type { ToastTone, ToastVariant } from "@/composables/useToast";
import AppCloseButton from "./AppCloseButton.vue";
import AppIcon from "./AppIcon.vue";
import type { IconName } from "./icons";

export interface AppToastProps {
  tone?: ToastTone;
  variant?: ToastVariant;
  title: string;
  description?: string;
  actionLabel?: string;
  /** `false` hides the close button. */
  dismissible?: boolean;
}

const {
  tone = "success",
  variant = "dark",
  title,
  description,
  actionLabel,
  dismissible = true,
} = defineProps<AppToastProps>();
const emit = defineEmits<{ action: []; close: [] }>();
/** Default slot: overlay inside the card (the host puts the countdown bar here). */
defineSlots<{ default?(): unknown }>();

const TONES: Record<ToastTone, { icon: IconName; solid: string; soft: string; stripe: string }> = {
  success: {
    icon: "check",
    solid: "bg-(--color-status-success)",
    soft: "border-(--color-status-success-border) bg-(--color-status-success-soft) text-(--color-status-success-text)",
    stripe: "border-l-(--color-status-success)",
  },
  error: {
    icon: "alert",
    solid: "bg-(--color-status-danger)",
    soft: "border-(--color-border-danger) bg-(--color-status-danger-soft) text-(--color-status-danger-text)",
    stripe: "border-l-(--color-status-danger)",
  },
  warning: {
    icon: "alert",
    solid: "bg-(--color-status-warning)",
    soft: "border-(--color-status-warning-border) bg-(--color-status-warning-soft) text-(--color-status-warning-text)",
    stripe: "border-l-(--color-status-warning)",
  },
  info: {
    icon: "info",
    solid: "bg-(--color-status-info-text)",
    soft: "border-(--color-status-info-border) bg-(--color-status-info-soft) text-(--color-status-info-text)",
    stripe: "border-l-(--color-status-info-border)",
  },
  loading: {
    icon: "spinner",
    solid: "",
    soft: "border-(--color-border-default) bg-(--color-bg-subtle) text-(--color-text-primary)",
    stripe: "border-l-(--color-border-hover)",
  },
};

// `close` overrides AppCloseButton's own text colours; it concatenates classes (no cn merge), hence `!`.
const VARIANTS: Record<ToastVariant, { box: string; desc: string; close: string }> = {
  dark: {
    box: "bg-(--color-bg-inverse) text-(--color-text-on-dark)",
    desc: "text-(--color-text-on-dark-muted)",
    close: "text-(--color-text-on-dark-muted)! hover:text-(--color-text-on-dark)!",
  },
  light: {
    box: "border border-(--color-border-default) bg-(--color-bg-surface) text-(--color-text-primary)",
    desc: "text-(--color-text-secondary)",
    close: "",
  },
  soft: {
    box: "border",
    desc: "opacity-90",
    close: "text-current! opacity-70 hover:text-current! hover:opacity-100",
  },
  accent: {
    // Per-side colours, so the tone stripe (border-l-*) doesn't fight a shorthand border colour.
    box: "border border-l-3 border-y-(--color-border-default) border-r-(--color-border-default) bg-(--color-bg-surface) text-(--color-text-primary)",
    desc: "text-(--color-text-secondary)",
    close: "",
  },
};

const toneStyle = computed(() => TONES[tone]);
const variantStyle = computed(() => VARIANTS[variant]);
// Filled circle badge on neutral cards; on soft cards the tinted box already carries the tone.
const badge = computed(() => variant !== "soft" && tone !== "loading");

const boxClass = computed(() =>
  cn(
    "relative flex w-full max-w-95 items-start gap-3 overflow-hidden rounded-xl p-3.5 shadow-(--shadow-toast)",
    variantStyle.value.box,
    variant === "soft" && toneStyle.value.soft,
    variant === "accent" && toneStyle.value.stripe,
  ),
);
</script>

<!-- Floating toast card (380px). `variant="dark"` matches Figma Toast (node 128:616). -->
<template>
  <div :role="tone === 'error' ? 'alert' : 'status'" :class="boxClass">
    <div
      :class="[
        'flex size-6 shrink-0 items-center justify-center rounded-full',
        badge && ['text-(--color-text-on-dark)', toneStyle.solid],
      ]"
    >
      <AppIcon :name="toneStyle.icon" :size="badge ? 14 : 18" :spin="tone === 'loading'" />
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
      <p class="text-body-semibold">{{ title }}</p>
      <p v-if="description" :class="cn('text-body-sm', variantStyle.desc)">{{ description }}</p>
    </div>

    <button
      v-if="actionLabel"
      type="button"
      :class="
        cn(
          'shrink-0 cursor-pointer pt-0.5 text-body-sm-semibold hover:underline',
          variant === 'soft' ? 'text-current' : 'text-(--color-accent-default)',
        )
      "
      @click="emit('action')"
    >
      {{ actionLabel }}
    </button>

    <AppCloseButton v-if="dismissible" :icon-size="16" :class="['mt-0.5', variantStyle.close]" @click="emit('close')" />

    <slot />
  </div>
</template>
