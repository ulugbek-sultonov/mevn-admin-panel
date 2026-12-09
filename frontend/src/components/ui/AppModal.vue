<script setup lang="ts">
import { computed, normalizeClass, useTemplateRef, watchPostEffect } from "vue";
import { cn } from "@/utils/cn";

/** Where the dialog box sits: centered card, top (command palette), side/bottom sheet or the whole viewport. */
export type ModalPlacement = "center" | "top" | "left" | "right" | "bottom" | "fullscreen";
/** Open/close motion; `slide` comes in from the placement's edge. Keyframes and timings live in main.css (`.ui-modal`). */
export type ModalAnimation = "fade" | "scale" | "slide-up" | "scale-slide" | "slide";
/** `dim` darkens the page, `blur` also blurs it, `none` leaves it as is (still blocks clicks). */
export type ModalBackdrop = "dim" | "blur" | "none";

export interface AppModalProps {
  placement?: ModalPlacement;
  /** Defaults per placement: center → `scale-slide`, top → `scale`, sides/bottom → `slide`, fullscreen → `slide-up`. */
  animation?: ModalAnimation;
  backdrop?: ModalBackdrop;
  /** `false` opens with `show()`: no backdrop, no focus trap, the page stays usable. */
  modal?: boolean;
  /** Backdrop click and Escape don't close; the dialog shakes instead (e.g. unsaved edits). */
  preventBackdropClose?: boolean;
}

// Class goes through cn() so callers can override placement/width classes.
defineOptions({ inheritAttrs: false });

const {
  placement = "center",
  animation,
  backdrop = "dim",
  modal = true,
  preventBackdropClose = false,
} = defineProps<AppModalProps>();
const open = defineModel<boolean>("open", { default: false });
defineSlots<{ default?(): unknown }>();

const PLACEMENT_CLASSES: Record<ModalPlacement, string> = {
  center: "m-auto w-[calc(100%-2rem)]", // design-ok: 16px viewport gutter
  top: "mx-auto mt-[12dvh] mb-auto w-[calc(100%-2rem)]", // design-ok: command palette offset
  left: "m-0 mr-auto h-dvh max-h-none max-w-full",
  right: "m-0 ml-auto h-dvh max-h-none max-w-full",
  bottom: "m-0 mt-auto w-full max-w-none",
  fullscreen: "m-0 h-dvh max-h-none w-full max-w-none",
};

const DEFAULT_ANIMATION: Record<ModalPlacement, ModalAnimation> = {
  center: "scale-slide",
  top: "scale",
  left: "slide",
  right: "slide",
  bottom: "slide",
  fullscreen: "slide-up",
};

const dialogEl = useTemplateRef<HTMLDialogElement>("dialog");
const motion = computed(() => animation ?? DEFAULT_ANIMATION[placement]);

const baseClasses = computed(() =>
  cn(
    "ui-modal fixed inset-0 z-50 overflow-visible border-0 bg-transparent p-0 text-(--color-text-primary)",
    backdrop === "none" ? "backdrop:bg-transparent" : "backdrop:bg-(--color-bg-overlay)",
    backdrop === "blur" && "backdrop:backdrop-blur-sm",
    PLACEMENT_CLASSES[placement],
  ),
);

// The browser provides the top layer, focus trap (rest of the page is inert), initial focus,
// Escape and focus return on close. Content stays mounted while closed so the exit animation plays.
watchPostEffect(() => {
  const el = dialogEl.value;
  if (!el) return;
  if (open.value && !el.open) {
    if (modal) el.showModal();
    else el.show();
  } else if (!open.value && el.open) {
    el.close();
  }
});

/** "No" feedback for a blocked dismiss. `translate` leaves the open/close `transform` alone. */
function shake(el: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.animate(
    [
      { translate: "0" },
      { translate: "-6px 0" },
      { translate: "6px 0" },
      { translate: "-4px 0" },
      { translate: "4px 0" },
      { translate: "0" },
    ],
    { duration: 320, easing: "ease-in-out" },
  );
}

// Escape (and any other native close): keep `open` in sync.
function onNativeClose(e: Event) {
  if (open.value && e.target === e.currentTarget) open.value = false;
}

function onCancel(e: Event) {
  if (!preventBackdropClose || e.target !== e.currentTarget) return;
  e.preventDefault();
  shake(e.currentTarget as HTMLElement);
}

// Clicks on the ::backdrop target the <dialog> itself; the content fills the dialog box.
function onClick(e: MouseEvent) {
  if (e.target !== e.currentTarget || !modal) return;
  if (preventBackdropClose) shake(e.currentTarget as HTMLElement);
  else open.value = false;
}
</script>

<!-- Low-level native `<dialog>` used by AppDialog. Bind with `v-model:open`. -->
<template>
  <dialog
    ref="dialog"
    v-bind="{ ...$attrs, class: undefined }"
    :data-placement="placement"
    :data-animation="motion"
    :class="cn(baseClasses, normalizeClass($attrs.class))"
    @close="onNativeClose"
    @cancel="onCancel"
    @click="onClick"
  >
    <slot />
  </dialog>
</template>
