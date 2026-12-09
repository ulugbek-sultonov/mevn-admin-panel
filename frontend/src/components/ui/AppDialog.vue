<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { cn } from "@/utils/cn";
import { useMediaQuery } from "@/composables/useMediaQuery";
import AppButton from "./AppButton.vue";
import AppCloseButton from "./AppCloseButton.vue";
import AppIcon from "./AppIcon.vue";
import AppModal, { type ModalAnimation, type ModalBackdrop } from "./AppModal.vue";
import type { IconName } from "./icons";

/**
 * - `default` / `danger` / `alert`: icon + text (confirm, destructive action, single "OK" notice)
 * - `form` / `info`: no icon, content in the default slot (inputs, or read-only details)
 */
export type DialogVariant = "default" | "danger" | "alert" | "form" | "info";
export type DialogSize = "sm" | "md" | "lg" | "fullscreen";
/** `end` right-aligned · `between` cancel left, confirm right · `stretch` equal widths · `stack` full-width column, confirm on top. */
export type DialogFooterAlign = "end" | "between" | "stretch" | "stack";

export interface AppDialogProps {
  variant?: DialogVariant;
  /** sm 440px (icon variants' default) · md 520px (form/info default) · lg 720px · fullscreen. */
  size?: DialogSize;
  title: string;
  description?: string;
  /** Replaces the variant icon; `null` hides it. Form/info dialogs can get one this way too. */
  icon?: IconName | null;
  /** Omit to hide the button (e.g. an alert with only "OK", or a read-only info dialog with only "Close"). */
  confirmLabel?: string;
  cancelLabel?: string;
  /**
   * Bound with `@confirm`. Declared as a prop (not an emit) so its return value is visible:
   * return a promise to show the confirm spinner (and lock cancel) until it settles.
   */
  onConfirm?: () => void | Promise<unknown>;
  confirmLoading?: boolean;
  confirmDisabled?: boolean;
  footerAlign?: DialogFooterAlign;
  /** `false` hides the header close button (Escape/backdrop still close unless `preventBackdropClose`). */
  closable?: boolean;
  /**
   * Long content: `inside` keeps the dialog within the viewport and scrolls its body (header and
   * footer stay put); `outside` lets the whole dialog grow and scrolls it over the backdrop.
   */
  scroll?: "inside" | "outside";
  /** Below 640px open as a bottom sheet instead of a centered card. */
  sheetOnMobile?: boolean;
  animation?: ModalAnimation;
  backdrop?: ModalBackdrop;
  /** Disable closing on backdrop click and Escape (e.g. form dialog with unsaved edits). */
  preventBackdropClose?: boolean;
}

const {
  variant = "default",
  size,
  title,
  description,
  icon,
  confirmLabel,
  cancelLabel,
  onConfirm,
  confirmLoading = false,
  confirmDisabled = false,
  footerAlign = "end",
  closable = true,
  scroll = "inside",
  sheetOnMobile = false,
  animation,
  backdrop,
  preventBackdropClose = false,
} = defineProps<AppDialogProps>();
const open = defineModel<boolean>("open", { default: false });
defineSlots<{ default?(): unknown; footer?(): unknown }>();

const WIDTH_CLASSES: Record<Exclude<DialogSize, "fullscreen">, string> = {
  sm: "max-w-110",
  md: "max-w-130",
  lg: "max-w-180",
};

const ICON_STYLES: Record<DialogVariant, { name?: IconName; className: string }> = {
  default: { name: "check", className: "bg-(--color-accent-soft) text-(--color-accent-default)" },
  danger: { name: "alert", className: "bg-(--color-status-danger-soft) text-(--color-status-danger)" },
  alert: { name: "info", className: "bg-(--color-status-info-soft) text-(--color-status-info-text)" },
  form: { className: "bg-(--color-accent-soft) text-(--color-accent-default)" },
  info: { className: "bg-(--color-status-info-soft) text-(--color-status-info-text)" },
};

const FOOTER_CLASSES: Record<DialogFooterAlign, string> = {
  end: "justify-end",
  between: "justify-between",
  stretch: "*:flex-1",
  stack: "flex-col-reverse items-stretch",
};

const titleId = useId();
const descriptionId = useId();
const busy = ref(false);
const mobile = useMediaQuery("(max-width: 639px)");

const iconStyle = computed(() => ICON_STYLES[variant]);
const iconName = computed(() => (icon === null ? undefined : (icon ?? iconStyle.value.name)));
const resolvedSize = computed<DialogSize>(() => size ?? (variant === "form" || variant === "info" ? "md" : "sm"));
const isFullscreen = computed(() => resolvedSize.value === "fullscreen");
const isSheet = computed(() => sheetOnMobile && mobile.value && !isFullscreen.value);
const widthClass = computed(() =>
  isFullscreen.value || isSheet.value ? undefined : WIDTH_CLASSES[resolvedSize.value as Exclude<DialogSize, "fullscreen">],
);
const scrollOutside = computed(() => scroll === "outside" && !isFullscreen.value && !isSheet.value);
const confirmVariant = computed(() => (variant === "danger" || variant === "form" ? "danger" : "primary"));

const modalClass = computed(() =>
  cn(
    widthClass.value,
    // The <dialog> becomes the scroll box over the backdrop; clicks on its padding close like the backdrop.
    scrollOutside.value && "m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto px-4 py-8",
  ),
);
const cardClass = computed(() =>
  cn(
    "flex w-full flex-col overflow-hidden bg-(--color-bg-surface) shadow-(--shadow-modal)",
    isFullscreen.value ? "h-full" : isSheet.value ? "rounded-t-2xl" : "rounded-2xl",
    // Same 16px viewport gutter AppModal leaves around a centered dialog.
    !isFullscreen.value && !scrollOutside.value && "max-h-[calc(100dvh-2rem)]", // design-ok
    scrollOutside.value && cn(widthClass.value, "mx-auto"),
  ),
);
const footerClass = computed(() =>
  cn(
    "flex shrink-0 items-center gap-2 px-6 pt-4 pb-5",
    FOOTER_CLASSES[footerAlign],
    footerAlign === "stack" && "*:w-full",
    isFullscreen.value && "border-t border-(--color-border-default)",
  ),
);

function close() {
  open.value = false;
}

function handleConfirm() {
  const result = onConfirm?.();
  if (result instanceof Promise) {
    busy.value = true;
    result.finally(() => (busy.value = false));
  }
}
</script>

<!-- Modal dialog matching Figma Dialog (node 128:559) on top of AppModal (native `<dialog>`). Bind with `v-model:open`. -->
<template>
  <AppModal
    v-model:open="open"
    :placement="isFullscreen ? 'fullscreen' : isSheet ? 'bottom' : 'center'"
    :animation="isSheet ? 'slide' : animation"
    :backdrop="backdrop"
    :prevent-backdrop-close="preventBackdropClose || busy"
    :aria-labelledby="titleId"
    :aria-describedby="description ? descriptionId : undefined"
    :class="modalClass"
  >
    <div :class="cardClass">
      <div :class="cn('flex shrink-0 items-start gap-3 px-6 py-5', isFullscreen && 'border-b border-(--color-border-default)')">
        <div
          v-if="iconName"
          :class="cn('flex size-10 shrink-0 items-center justify-center rounded-full', iconStyle.className)"
        >
          <AppIcon :name="iconName" :size="20" />
        </div>

        <div class="flex min-w-0 flex-1 flex-col gap-1.5">
          <h3 :id="titleId" class="text-heading-panel text-(--color-text-primary)">{{ title }}</h3>
          <p v-if="description" :id="descriptionId" class="text-body text-(--color-text-secondary)">
            {{ description }}
          </p>
        </div>

        <!-- AppCloseButton concatenates classes (no cn merge), so overrides of its own size/radius need `!`. -->
        <AppCloseButton
          v-if="closable"
          :icon-size="18"
          class="size-9! rounded-lg! hover:bg-(--color-bg-hover)"
          @click="close"
        />
      </div>

      <div
        v-if="$slots.default"
        :class="[
          'flex min-h-0 w-full flex-col gap-4 overflow-y-auto px-6',
          isFullscreen ? 'flex-1 py-5' : 'py-1',
        ]"
      >
        <slot />
      </div>

      <div v-if="$slots.footer || cancelLabel || confirmLabel" :class="footerClass">
        <slot name="footer">
          <AppButton v-if="cancelLabel" variant="secondary" :disabled="busy" @click="close">{{ cancelLabel }}</AppButton>
          <AppButton
            v-if="confirmLabel"
            :variant="confirmVariant"
            :loading="confirmLoading || busy"
            :disabled="confirmDisabled"
            @click="handleConfirm"
          >
            {{ confirmLabel }}
          </AppButton>
        </slot>
      </div>
    </div>
  </AppModal>
</template>
