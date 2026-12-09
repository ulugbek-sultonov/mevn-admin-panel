<script setup lang="ts">
import { computed, normalizeClass, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { cn } from "@/utils/cn";
import type { FeedbackTone } from "@/composables/useToast";
import AppCloseButton from "./AppCloseButton.vue";
import AppIcon from "./AppIcon.vue";
import type { IconName } from "./icons";

export type AlertTone = FeedbackTone | "neutral";
/** `soft` is the Figma alert (tint + 3px stripe); `outline` a white box with a tone border; `solid` filled; `accent` a white card with a stripe. */
export type AlertVariant = "soft" | "outline" | "solid" | "accent";
/**
 * How the alert appears/disappears. The height always opens/collapses so the content below slides;
 * `collapse` does only that, the others also fade, scale or slide toward a side.
 */
export type AlertMotion = "collapse" | "fade" | "scale" | "left" | "right" | "top" | "bottom";

export interface AppAlertProps {
  tone?: AlertTone;
  variant?: AlertVariant;
  size?: "sm" | "md";
  title: string;
  description?: string;
  /** `null` hides the icon; a name replaces the tone icon. */
  icon?: IconName | null;
  /** Link-style action on the right (emits `action`). */
  actionLabel?: string;
  dismissible?: boolean;
  animation?: AlertMotion;
  /** Play the enter animation on mount too. */
  appear?: boolean;
  /** Auto-dismiss after this many ms (paused on hover), with a countdown bar. */
  duration?: number;
  /** Full-width page banner: square corners, no side borders. */
  banner?: boolean;
}

// Attributes and class belong on the alert box, not the collapsing grid wrapper.
defineOptions({ inheritAttrs: false });

const {
  tone = "success",
  variant = "soft",
  size = "md",
  title,
  description,
  icon,
  actionLabel,
  dismissible = true,
  animation = "collapse",
  appear = false,
  duration,
  banner = false,
} = defineProps<AppAlertProps>();
/** Visibility. Without `v-model:open` the alert hides itself when dismissed. */
const open = defineModel<boolean>("open", { default: true });
const emit = defineEmits<{ dismiss: []; action: [] }>();
/** `default`: extra body content under the description (lists, links); `actions`: buttons row under the text. */
defineSlots<{ default?(): unknown; actions?(): unknown }>();

const TONES: Record<
  AlertTone,
  { icon: IconName; soft: string; stripe: string; border: string; solid: string; text: string; bar: string }
> = {
  success: {
    icon: "check",
    soft: "bg-(--color-status-success-soft) text-(--color-status-success-text)",
    stripe: "border-l-(--color-status-success-border)",
    border: "border-(--color-status-success-border)",
    solid: "bg-(--color-status-success) text-(--color-text-on-dark)",
    text: "text-(--color-status-success-text)",
    bar: "bg-(--color-status-success)",
  },
  warning: {
    icon: "alert",
    soft: "bg-(--color-status-warning-soft) text-(--color-status-warning-text)",
    stripe: "border-l-(--color-status-warning-border)",
    border: "border-(--color-status-warning-border)",
    // Yellow is too light for white text.
    solid: "bg-(--color-status-warning) text-(--color-text-primary)",
    text: "text-(--color-status-warning-text)",
    bar: "bg-(--color-status-warning)",
  },
  error: {
    icon: "alert",
    soft: "bg-(--color-status-danger-soft) text-(--color-status-danger-text)",
    stripe: "border-l-(--color-border-danger)",
    border: "border-(--color-border-danger)",
    solid: "bg-(--color-status-danger) text-(--color-text-on-dark)",
    text: "text-(--color-status-danger-text)",
    bar: "bg-(--color-status-danger)",
  },
  info: {
    icon: "info",
    soft: "bg-(--color-status-info-soft) text-(--color-status-info-text)",
    stripe: "border-l-(--color-status-info-border)",
    border: "border-(--color-status-info-border)",
    solid: "bg-(--color-status-info-border) text-(--color-text-on-dark)",
    text: "text-(--color-status-info-text)",
    bar: "bg-(--color-status-info-border)",
  },
  neutral: {
    icon: "info",
    soft: "bg-(--color-status-neutral-soft) text-(--color-status-neutral-text)",
    stripe: "border-l-(--color-border-hover)",
    border: "border-(--color-border-hover)",
    solid: "bg-(--color-bg-inverse) text-(--color-text-on-dark)",
    text: "text-(--color-text-secondary)",
    bar: "bg-(--color-text-muted)",
  },
};

/** Hidden pose per motion; the rows collapse in every case. */
const HIDDEN: Record<AlertMotion, string> = {
  collapse: "",
  fade: "opacity-0",
  scale: "opacity-0 scale-95",
  left: "opacity-0 -translate-x-full",
  right: "opacity-0 translate-x-full",
  top: "opacity-0 -translate-y-full",
  bottom: "opacity-0 translate-y-full",
};

const EXIT_MS = 400;

type Phase = "from" | "in" | "out" | "gone";

const { t } = useI18n();
const rootEl = useTemplateRef<HTMLDivElement>("root");
const hovered = ref(false);
const phase = ref<Phase>(open.value ? (appear ? "from" : "in") : "gone");
let frame = 0;
let timer = 0;

watch(open, (visible) => (phase.value = visible ? "from" : "out"));

function runPhase() {
  cancelAnimationFrame(frame);
  window.clearTimeout(timer);
  if (phase.value === "from") {
    // Commit the hidden pose (forced style calc), then switch to `in` on the next frame so it transitions.
    rootEl.value?.getBoundingClientRect();
    frame = requestAnimationFrame(() => (phase.value = "in"));
  } else if (phase.value === "out") {
    timer = window.setTimeout(() => (phase.value = "gone"), EXIT_MS);
  }
}

watch(phase, runPhase, { flush: "post" });
onMounted(runPhase);
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  window.clearTimeout(timer);
});

function dismiss() {
  emit("dismiss");
  open.value = false;
}

function onCountdownEnd(e: AnimationEvent) {
  if (e.target === e.currentTarget) dismiss();
}

const toneStyle = computed(() => TONES[tone]);
const shown = computed(() => phase.value === "in");
const sm = computed(() => size === "sm");
const iconName = computed(() => (icon === null ? undefined : (icon ?? toneStyle.value.icon)));
const neutralBox = computed(() => variant === "outline" || variant === "accent");

const rootClass = computed(() =>
  cn(
    "grid motion-reduce:transition-none!",
    shown.value ? "grid-rows-[1fr]" : "grid-rows-[0fr]", // design-ok: height animation
    phase.value === "gone" && "hidden",
    // Collapse after the content has left; open the room before it comes in.
    shown.value
      ? "transition-all duration-300 ease-out"
      : cn("transition-all duration-200 ease-in", animation !== "collapse" && "delay-200"),
  ),
);

const boxClass = computed(() =>
  cn(
    "relative flex w-full items-start gap-3 overflow-hidden rounded-xl border-solid transition motion-reduce:transition-none!",
    shown.value ? "delay-100 duration-300 ease-out" : cn("duration-200 ease-in", HIDDEN[animation]),
    sm.value ? "px-3 py-2" : "px-4 py-3",
    variant === "soft" && cn("border-l-3", toneStyle.value.soft, toneStyle.value.stripe),
    variant === "outline" && cn("border bg-(--color-bg-surface) text-(--color-text-primary)", toneStyle.value.border),
    variant === "solid" && toneStyle.value.solid,
    variant === "accent" &&
      cn(
        "border border-l-3 border-y-(--color-border-default) border-r-(--color-border-default) bg-(--color-bg-surface) text-(--color-text-primary)",
        toneStyle.value.stripe,
      ),
    banner && "rounded-none border-x-0 border-t-0",
  ),
);
</script>

<!--
  Inline alert banner matching Figma Alert (node 128:667) in `variant="soft"`.
  Show/hide animates the height with `grid-template-rows: 0fr ↔ 1fr`, so whatever sits below
  slides along; once hidden it is `display: none` (no stray flex gap) but stays mounted.
-->
<template>
  <div ref="root" :aria-hidden="!shown || undefined" :inert="!shown" :class="rootClass">
    <div class="min-h-0 overflow-hidden">
      <div
        v-bind="{ ...$attrs, class: undefined }"
        :role="tone === 'error' || tone === 'warning' ? 'alert' : 'status'"
        :class="cn(boxClass, normalizeClass($attrs.class))"
        @mouseenter="hovered = true"
        @mouseleave="hovered = false"
      >
        <AppIcon
          v-if="iconName"
          :name="iconName"
          :size="sm ? 16 : 18"
          :class="[sm ? 'mt-0.5' : 'mt-px', neutralBox && toneStyle.text]"
        />

        <div :class="['flex min-w-0 flex-1 flex-col', sm ? 'gap-0' : 'gap-0.5']">
          <p :class="sm ? 'text-body-sm-semibold' : 'text-body-semibold'">{{ title }}</p>
          <p v-if="description" :class="['text-body-sm', neutralBox && 'text-(--color-text-secondary)']">
            {{ description }}
          </p>
          <div v-if="$slots.default" class="mt-1 text-body-sm"><slot /></div>
          <div v-if="$slots.actions" class="mt-2.5 flex flex-wrap gap-2"><slot name="actions" /></div>
        </div>

        <button
          v-if="actionLabel"
          type="button"
          :class="[
            'shrink-0 cursor-pointer text-body-sm-semibold hover:underline',
            !sm && 'mt-px',
            neutralBox && toneStyle.text,
          ]"
          @click="emit('action')"
        >
          {{ actionLabel }}
        </button>

        <!-- AppCloseButton concatenates classes (no cn merge), so its text-colour overrides need `!`. -->
        <AppCloseButton
          v-if="dismissible"
          :icon-size="16"
          :label="t('a11y.dismiss')"
          :class="['mt-px', !neutralBox && 'text-current! opacity-80 hover:text-current! hover:opacity-100']"
          @click="dismiss"
        />

        <!-- Same countdown as the toast: a CSS animation whose end dismisses and hover pauses. -->
        <span
          v-if="duration !== undefined && shown"
          :class="[
            'pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left',
            variant === 'solid' ? 'bg-current opacity-50' : toneStyle.bar,
          ]"
          :style="{
            animation: `toast-countdown ${duration}ms linear forwards`,
            animationPlayState: hovered ? 'paused' : 'running',
          }"
          @animationend="onCountdownEnd"
        />
      </div>
    </div>
  </div>
</template>
