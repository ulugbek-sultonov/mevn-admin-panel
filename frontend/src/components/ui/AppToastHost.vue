<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, useTemplateRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { toastQueue, useToast, type ToastEntry, type ToastTone, type ToastVariant } from "@/composables/useToast";
import AppToast from "./AppToast.vue";

export type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";
/**
 * Enter/exit motion. A side (`left`, `right`, `top`, `bottom`) is the screen edge the toast comes
 * from or leaves to; `auto` picks the nearest edge (the side for corners, top/bottom for centered).
 */
export type ToastMotion = "auto" | "fade" | "scale" | "left" | "right" | "top" | "bottom";

export interface AppToastHostProps {
  position?: ToastPosition;
  /** Visible at once; the rest wait hidden (their timers keep running). */
  max?: number;
  /** `newest` sits at the screen edge and pushes older ones away; `oldest` keeps order and queues the overflow. */
  order?: "newest" | "oldest";
  /** Default auto-dismiss in ms; `error`/`loading` toasts persist unless they set their own. */
  duration?: number;
  enter?: ToastMotion;
  exit?: ToastMotion;
  /** Fallback for entries without their own `variant`. */
  variant?: ToastVariant;
  showProgress?: boolean;
  pauseOnHover?: boolean;
  /** Drag sideways to dismiss. */
  swipe?: boolean;
  gap?: number;
}

const {
  position = "bottom-right",
  max = 3,
  order = "newest",
  duration = 5000,
  enter = "auto",
  exit = "auto",
  variant,
  showProgress = false,
  pauseOnHover = true,
  swipe = true,
  gap = 10,
} = defineProps<AppToastHostProps>();

interface Pose {
  y: number;
  hidden: boolean;
}

interface Rendered extends ToastEntry {
  /** Last pose before it started leaving: it exits from where it stood while the others close the gap. */
  leaving?: Pose;
}

const INSET = 24;
const SWIPE_THRESHOLD = 80;
const ENTER_MS = 400;
const EXIT_MS = 220;
const EASE_OUT = "cubic-bezier(0.21, 1.02, 0.73, 1)";
const HIDDEN_POSE: Pose = { y: 0, hidden: true };

const POSITION_CLASSES: Record<ToastPosition, string> = {
  "top-left": "top-6 left-6",
  "top-center": "top-6 left-1/2 -translate-x-1/2",
  "top-right": "top-6 right-6",
  "bottom-left": "bottom-6 left-6",
  "bottom-center": "bottom-6 left-1/2 -translate-x-1/2",
  "bottom-right": "bottom-6 right-6",
};
// Countdown bar colour: the tone's solid badge colour (AppToast `TONES[tone].solid`).
const TONE_BAR: Record<ToastTone, string> = {
  success: "bg-(--color-status-success)",
  error: "bg-(--color-status-danger)",
  warning: "bg-(--color-status-warning)",
  info: "bg-(--color-status-info-text)",
  loading: "",
};
const SECTION_CLASS = "fixed z-50 w-95 max-w-[calc(100vw-32px)]"; // design-ok: 16px viewport gutter

/** Hidden pose of a motion: where the toast comes from / goes to. */
function motionPose(motion: ToastMotion) {
  const side = position.endsWith("left") ? "left" : position.endsWith("right") ? "right" : null;
  const resolved = motion === "auto" ? (side ?? (position.startsWith("top") ? "top" : "bottom")) : motion;
  const off = `calc(100% + ${INSET}px)`;
  switch (resolved) {
    case "left":
      return { dx: `calc(-100% - ${INSET}px)`, dy: "0px", scale: 1, opacity: 1 };
    case "right":
      return { dx: off, dy: "0px", scale: 1, opacity: 1 };
    case "top":
      return { dx: "0px", dy: `calc(-100% - ${INSET}px)`, scale: 1, opacity: 0 };
    case "bottom":
      return { dx: "0px", dy: off, scale: 1, opacity: 0 };
    case "scale":
      return { dx: "0px", dy: "0px", scale: 0.9, opacity: 0 };
    default:
      return { dx: "0px", dy: "0px", scale: 1, opacity: 0 };
  }
}

const { t } = useI18n();
const { dismiss } = useToast();

const listEl = useTemplateRef<HTMLOListElement>("list");
// Controlled by the queue: a removed toast stays here only for its exit animation.
const rendered = shallowRef<Rendered[]>([...toastQueue.value]);
const heights = reactive<Record<string, number>>({});
const entered = reactive<Record<string, boolean>>({});
const dragX = reactive<Record<string, number>>({});
// Exit side chosen by a swipe, read once the toast leaves the queue.
const swipedTo = reactive<Record<string, ToastMotion>>({});
const draggingId = ref<string | null>(null);
const hovered = ref(false);
// Pointer start; `draggingId` mirrors "past the 6px threshold" for render.
let drag: { id: string; x0: number; active: boolean } | null = null;
const exitTimers = new Map<string, number>();

const top = computed(() => position.startsWith("top"));

/** Every toast is absolutely positioned and moved with `transform`, so adding and removing animate with CSS transitions. */
const layout = computed(() => {
  const live = rendered.value.filter((item) => !item.leaving);
  if (order === "newest") live.reverse();
  const map = new Map<string, Pose>();
  let offset = 0;
  live.forEach((item, index) => {
    map.set(item.id, { y: (top.value ? 1 : -1) * offset, hidden: index >= max });
    offset += (heights[item.id] ?? 0) + gap;
  });
  const extent = live.slice(0, max).reduce((sum, item) => sum + (heights[item.id] ?? 0) + gap, 0) - gap;
  return { map, extent: Math.max(0, extent) };
});

const observed = new WeakSet<Element>();
const resizeObserver = new ResizeObserver((entries) => {
  for (const entry of entries) {
    const el = entry.target as HTMLElement;
    const id = el.dataset.id;
    if (id && rendered.value.some((item) => item.id === id)) heights[id] = el.offsetHeight;
  }
});

/** Commit the hidden pose (forced style calc), then flip to the resting pose on the next frame so it transitions. */
function playEnter(ids: string[]) {
  const list = listEl.value;
  if (!list) return;
  for (const li of Array.from(list.children)) {
    if (observed.has(li)) continue;
    observed.add(li);
    resizeObserver.observe(li);
  }
  list.getBoundingClientRect();
  requestAnimationFrame(() => ids.forEach((id) => (entered[id] = true)));
}

function remove(id: string) {
  window.clearTimeout(exitTimers.get(id));
  exitTimers.delete(id);
  const li = listEl.value?.querySelector(`[data-id="${CSS.escape(id)}"]`);
  if (li) resizeObserver.unobserve(li);
  rendered.value = rendered.value.filter((item) => item.id !== id);
  delete heights[id];
  delete entered[id];
  delete dragX[id];
  delete swipedTo[id];
}

// New ids appear, missing ones start leaving from their current pose.
watch(toastQueue, (toasts) => {
  const current = layout.value.map;
  const byId = new Map(toasts.map((item) => [item.id, item]));
  const known = new Set(rendered.value.map((item) => item.id));
  const added = toasts.filter((item) => !known.has(item.id));
  rendered.value = [
    ...rendered.value.map((item): Rendered => {
      const next = byId.get(item.id);
      if (next) {
        // Shown again while leaving: cancel the pending removal.
        window.clearTimeout(exitTimers.get(item.id));
        exitTimers.delete(item.id);
        return next;
      }
      if (item.leaving) return item;
      exitTimers.set(item.id, window.setTimeout(() => remove(item.id), EXIT_MS));
      return { ...item, leaving: current.get(item.id) ?? HIDDEN_POSE };
    }),
    ...added,
  ];
  if (added.length) nextTick(() => playEnter(added.map((item) => item.id)));
});

onMounted(() => playEnter(rendered.value.map((item) => item.id)));
onBeforeUnmount(() => {
  exitTimers.forEach((timer) => window.clearTimeout(timer));
  resizeObserver.disconnect();
});

function poseOf(item: Rendered): Pose {
  return item.leaving ?? layout.value.map.get(item.id) ?? HIDDEN_POSE;
}

function itemStyle(item: Rendered) {
  const pose = poseOf(item);
  const leaving = Boolean(item.leaving);
  const motion = !entered[item.id] ? motionPose(enter) : leaving ? motionPose(swipedTo[item.id] ?? exit) : null;
  const x = dragX[item.id] ?? 0;
  return {
    transform: `translate(${motion ? motion.dx : `${x}px`}, calc(${pose.y}px + ${motion ? motion.dy : "0px"})) scale(${motion ? motion.scale : 1})`,
    opacity: pose.hidden ? 0 : motion ? motion.opacity : 1 - Math.min(Math.abs(x) / 250, 0.6),
    transformOrigin: top.value ? "top center" : "bottom center",
    transition:
      draggingId.value === item.id
        ? "none"
        : leaving
          ? `transform ${EXIT_MS}ms ease-in, opacity ${EXIT_MS}ms ease-in`
          : `transform ${ENTER_MS}ms ${EASE_OUT}, opacity ${ENTER_MS}ms ${EASE_OUT}`,
    pointerEvents: pose.hidden || leaving ? ("none" as const) : undefined,
    zIndex: pose.hidden ? 0 : 100,
  };
}

/** Auto-dismiss delay, or `null` when the toast persists. */
function countdownMs(item: Rendered): number | null {
  const ms = item.duration ?? (item.tone === "error" || item.tone === "loading" ? Infinity : duration);
  return Number.isFinite(ms) ? ms : null;
}

function dismissItem(id: string, side?: ToastMotion) {
  if (side) swipedTo[id] = side;
  dismiss(id);
}

function onAction(item: Rendered) {
  item.onAction?.();
  dismissItem(item.id);
}

function onCountdownEnd(e: AnimationEvent, id: string) {
  if (e.target === e.currentTarget) dismissItem(id);
}

function onPointerDown(item: Rendered, e: PointerEvent) {
  if (swipe && item.dismissible !== false && e.button === 0) drag = { id: item.id, x0: e.clientX, active: false };
}

function onPointerMove(e: PointerEvent) {
  if (!drag) return;
  const delta = e.clientX - drag.x0;
  // Capture only once it's a real drag, so plain clicks still reach the buttons.
  if (!drag.active && Math.abs(delta) > 6) {
    drag.active = true;
    draggingId.value = drag.id;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  if (drag.active) dragX[drag.id] = delta;
}

function onPointerUp() {
  const d = drag;
  drag = null;
  if (!d?.active) return;
  draggingId.value = null;
  const x = dragX[d.id] ?? 0;
  if (Math.abs(x) > SWIPE_THRESHOLD) dismissItem(d.id, x > 0 ? "right" : "left");
  else dragX[d.id] = 0;
}

function onPointerCancel() {
  if (drag) dragX[drag.id] = 0;
  drag = null;
  draggingId.value = null;
}

function onFocusOut(e: FocusEvent) {
  if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) hovered.value = false;
}
</script>

<!--
  Toast stack pinned to a screen corner/edge; renders `useToast()`'s queue. Mount once in App.vue.
  Always mounted, even when empty: unmounting under the cursor would leave `hovered` stuck on.
-->
<template>
  <section
    :aria-label="t('toast.region')"
    :style="{ height: `${layout.extent}px` }"
    :class="[SECTION_CLASS, POSITION_CLASSES[position]]"
    @mouseenter="hovered = true"
    @mouseleave="hovered = false"
    @focusin="hovered = true"
    @focusout="onFocusOut"
  >
    <ol ref="list" aria-live="polite">
      <li
        v-for="item in rendered"
        :key="item.id"
        :data-id="item.id"
        :aria-hidden="poseOf(item).hidden || undefined"
        :style="itemStyle(item)"
        :class="['absolute inset-x-0 touch-pan-y motion-reduce:transition-none!', top ? 'top-0' : 'bottom-0']"
        @pointerdown="onPointerDown(item, $event)"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerCancel"
      >
        <AppToast
          :tone="item.tone"
          :variant="item.variant ?? variant"
          :title="item.title"
          :description="item.description"
          :action-label="item.actionLabel"
          :dismissible="item.dismissible !== false"
          :class="draggingId === item.id && 'select-none'"
          @action="onAction(item)"
          @close="dismissItem(item.id)"
        >
          <!-- The countdown is a CSS animation: hover pauses it for free, its end dismisses the toast. -->
          <span
            v-if="countdownMs(item) !== null && !item.leaving"
            :key="`${item.tone}-${countdownMs(item)}`"
            :class="[
              'pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left',
              TONE_BAR[item.tone ?? 'success'],
              !showProgress && 'opacity-0',
            ]"
            :style="{
              animation: `toast-countdown ${countdownMs(item)}ms linear forwards`,
              animationPlayState: (pauseOnHover && hovered) || draggingId === item.id ? 'paused' : 'running',
            }"
            @animationend="onCountdownEnd($event, item.id)"
          />
        </AppToast>
      </li>
    </ol>
  </section>
</template>
