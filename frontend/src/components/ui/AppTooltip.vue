<script lang="ts">
type Side = "top" | "bottom" | "left" | "right";
export type TooltipPlacement = Side | `${Side}-start` | `${Side}-end`;
/** `hover` also opens on keyboard focus; `click` toggles and closes on outside click; `manual` follows `v-model:open` only. */
export type TooltipTrigger = "hover" | "focus" | "click" | "manual";
/** `slide` moves in from the trigger side; the poses live in main.css (`.ui-tooltip`). */
export type TooltipAnimation = "fade" | "scale" | "slide" | "none";

export interface AppTooltipProps {
  /** Plain-text content; use the `content` slot for markup. */
  content?: string;
  /** Preferred side; flips to the opposite one when it doesn't fit, and shifts to stay on screen. */
  placement?: TooltipPlacement;
  variant?: "dark" | "light";
  size?: "sm" | "md";
  /** Wrap long content (max 256px) instead of one line. */
  multiline?: boolean;
  arrow?: boolean;
  trigger?: TooltipTrigger;
  animation?: TooltipAnimation;
  /** ms before opening on hover. Skipped while moving between tooltips. */
  openDelay?: number;
  /** ms before closing; `interactive` uses at least 100 so the pointer can reach the bubble. */
  closeDelay?: number;
  /** Bubble takes the pointer (links, buttons inside) and stays open while hovered. */
  interactive?: boolean;
  /** Gap between trigger and bubble in px. Default 6, 10 with an arrow. */
  offset?: number;
  disabled?: boolean;
}

const GUTTER = 8;
const OPPOSITE: Record<Side, Side> = { top: "bottom", bottom: "top", left: "right", right: "left" };
// Shared by every tooltip: opening another one within this window after one closed skips `openDelay` (toolbar scanning).
const SKIP_DELAY_MS = 300;
let lastClosedAt = 0;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Puts the fixed bubble next to the anchor: flip to the roomier side, then shift into the viewport. */
function place(el: HTMLElement, anchor: DOMRect, placement: TooltipPlacement, offset: number) {
  const [preferred, align = "center"] = placement.split("-") as [Side, "start" | "end" | undefined];
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  const room: Record<Side, number> = {
    top: anchor.top,
    bottom: vh - anchor.bottom,
    left: anchor.left,
    right: vw - anchor.right,
  };
  const vertical = preferred === "top" || preferred === "bottom";
  const need = (vertical ? h : w) + offset + GUTTER;
  const side = room[preferred] < need && room[OPPOSITE[preferred]] > room[preferred] ? OPPOSITE[preferred] : preferred;

  let x: number;
  let y: number;
  if (vertical) {
    y = side === "top" ? anchor.top - offset - h : anchor.bottom + offset;
    x = align === "start" ? anchor.left : align === "end" ? anchor.right - w : anchor.left + (anchor.width - w) / 2;
    x = clamp(x, GUTTER, vw - w - GUTTER);
  } else {
    x = side === "left" ? anchor.left - offset - w : anchor.right + offset;
    y = align === "start" ? anchor.top : align === "end" ? anchor.bottom - h : anchor.top + (anchor.height - h) / 2;
    y = clamp(y, GUTTER, vh - h - GUTTER);
  }
  // Arrow sits in the middle of the stretch where bubble and anchor overlap, so it always points at
  // the trigger. 12px keeps it off the rounded corners; whole px keep it crisp.
  const [from, to, start, length] = vertical
    ? [Math.max(anchor.left, x), Math.min(anchor.right, x + w), x, w]
    : [Math.max(anchor.top, y), Math.min(anchor.bottom, y + h), y, h];
  const arrow = clamp((from + to) / 2 - start, 12, length - 12);

  el.style.left = `${Math.round(x)}px`;
  el.style.top = `${Math.round(y)}px`;
  el.style.setProperty("--tt-arrow", `${Math.round(arrow)}px`);
  el.dataset.side = side;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, useId, useTemplateRef, watchEffect, watchPostEffect } from "vue";
import { cn } from "@/utils/cn";

const {
  content,
  placement = "top",
  variant = "dark",
  size = "md",
  multiline = false,
  arrow = false,
  trigger = "hover",
  animation = "fade",
  openDelay = 0,
  closeDelay = 0,
  interactive = false,
  offset,
  disabled = false,
} = defineProps<AppTooltipProps>();
/** Bind for a controlled tooltip (required with `trigger="manual"`). */
const open = defineModel<boolean>("open", { default: false });
const slots = defineSlots<{ default?(): unknown; content?(): unknown }>();

const id = useId();
const anchorEl = useTemplateRef<HTMLSpanElement>("anchor");
const tipEl = useTemplateRef<HTMLSpanElement>("tip");
let timer: number | undefined;

const enabled = computed(() => !disabled && Boolean(content || slots.content));
const isOpen = computed(() => enabled.value && open.value);
const gap = computed(() => offset ?? (arrow ? 10 : 6));
const hover = computed(() => trigger === "hover");
const focus = computed(() => trigger === "hover" || trigger === "focus");

function setOpen(next: boolean) {
  window.clearTimeout(timer);
  if (!next) lastClosedAt = Date.now();
  open.value = next;
}

function schedule(next: boolean) {
  window.clearTimeout(timer);
  if (next && !enabled.value) return;
  const delay = next
    ? Date.now() - lastClosedAt < SKIP_DELAY_MS
      ? 0
      : openDelay
    : interactive
      ? Math.max(closeDelay, 100)
      : closeDelay;
  if (delay === 0) setOpen(next);
  else timer = window.setTimeout(() => setOpen(next), delay);
}

onBeforeUnmount(() => window.clearTimeout(timer));

// Rendered as a manual popover: it sits in the top layer, so `overflow: hidden` parents, z-index and
// open dialogs can't hide it. Position is computed on open and on scroll/resize.
watchPostEffect((onCleanup) => {
  const el = tipEl.value;
  const anchor = anchorEl.value;
  if (!el || !anchor) return;
  if (!isOpen.value) {
    if (el.matches(":popover-open")) el.hidePopover();
    return;
  }
  const update = () => place(el, anchor.getBoundingClientRect(), placement, gap.value);
  // Side guess before showing, so the entry pose (@starting-style) already slides from the right side.
  el.dataset.side = placement.split("-")[0];
  if (!el.matches(":popover-open")) el.showPopover();
  update();
  window.addEventListener("scroll", update, true);
  window.addEventListener("resize", update);
  onCleanup(() => {
    window.removeEventListener("scroll", update, true);
    window.removeEventListener("resize", update);
  });
});

// Vue has no cloneElement: point the trigger element (first child of the slot) at the bubble.
watchPostEffect(() => {
  const child = anchorEl.value?.firstElementChild;
  if (!child || child === tipEl.value) return;
  if (isOpen.value) child.setAttribute("aria-describedby", id);
  else if (child.getAttribute("aria-describedby") === id) child.removeAttribute("aria-describedby");
});

// Escape always closes; a click tooltip also closes on an outside press.
watchEffect((onCleanup) => {
  if (!isOpen.value || trigger === "manual") return;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") setOpen(false);
  };
  const onPress = (e: PointerEvent) => {
    if (!anchorEl.value?.contains(e.target as Node)) setOpen(false);
  };
  document.addEventListener("keydown", onKey);
  if (trigger === "click") document.addEventListener("pointerdown", onPress);
  onCleanup(() => {
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("pointerdown", onPress);
  });
});

function onFocusOut(e: FocusEvent) {
  if (focus.value && !(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) schedule(false);
}

function onClick(e: MouseEvent) {
  if (trigger === "click" && enabled.value && !tipEl.value?.contains(e.target as Node)) setOpen(!isOpen.value);
}

const bubbleClass = computed(() =>
  cn(
    "ui-tooltip fixed inset-auto m-0 overflow-visible rounded-md border-0",
    variant === "dark"
      ? "bg-(--color-bg-inverse) text-(--color-text-on-dark) shadow-(--shadow-toast)"
      : "border border-(--color-border-default) bg-(--color-bg-surface) text-(--color-text-primary) shadow-(--shadow-popover)",
    size === "sm" ? "px-2 py-0.5 text-caption" : "px-2.5 py-1 text-caption font-medium",
    multiline ? "max-w-64 px-3 py-2 whitespace-normal" : "whitespace-nowrap",
    !interactive && "pointer-events-none",
  ),
);
</script>

<!--
  Tooltip around the default slot; content via `content` or the `content` slot.
  The bubble is a DOM child of the wrapper (top layer only changes where it paints), so moving the
  pointer onto an interactive bubble re-enters the wrapper and cancels the close.
-->
<template>
  <span
    ref="anchor"
    class="inline-flex"
    @mouseenter="hover && schedule(true)"
    @mouseleave="hover && schedule(false)"
    @focusin="focus && schedule(true)"
    @focusout="onFocusOut"
    @click="onClick"
  >
    <slot />
    <span
      v-if="enabled"
      :id="id"
      ref="tip"
      role="tooltip"
      popover="manual"
      :data-animation="animation"
      :data-variant="variant"
      :class="bubbleClass"
    >
      <slot name="content">{{ content }}</slot>
      <span v-if="arrow" aria-hidden="true" class="ui-tooltip-arrow" />
    </span>
  </span>
</template>
