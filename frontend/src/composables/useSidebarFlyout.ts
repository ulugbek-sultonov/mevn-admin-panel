import {
  computed,
  onBeforeUnmount,
  onMounted,
  onScopeDispose,
  ref,
  toValue,
  useId,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
  type MaybeRefOrGetter,
} from "vue";
import { useMediaQuery } from "./useMediaQuery";

/** What a function template ref receives. */
export type TemplateRefNode = Element | ComponentPublicInstance | null;

/**
 * Element behind a template ref: a DOM node, a component exposing `el` (e.g. AppNavRailItem,
 * whose root may be a tooltip wrapper) or a component's root element.
 * Resolved lazily, since a component may re-create its element (tooltip on/off).
 */
export function refElement(node: TemplateRefNode | undefined): HTMLElement | null {
  if (!node) return null;
  if (node instanceof HTMLElement) return node;
  const exposed = (node as { el?: unknown }).el;
  if (exposed instanceof HTMLElement) return exposed;
  const root = (node as ComponentPublicInstance).$el;
  return root instanceof HTMLElement ? root : null;
}

// ---------------------------------------------------------------------------------------------
// Sliding indicator (shared active box that glides between Sidebar rail / panel items)
// ---------------------------------------------------------------------------------------------

const SLIDE = "240ms cubic-bezier(0.25, 0.8, 0.5, 1)";
const SLIDE_TRANSITION = `transform ${SLIDE}, width ${SLIDE}, height ${SLIDE}`;

export interface SlidingIndicatorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Position relative to the container itself, not `offsetParent`: items may sit inside
 * positioned wrappers (Tooltip, flyout anchors) where `offsetTop/Left` would always be 0.
 */
function measure(el: HTMLElement, container: HTMLElement | null): SlidingIndicatorRect {
  const r = el.getBoundingClientRect();
  const c = container?.getBoundingClientRect();
  return {
    left: r.left - (c?.left ?? 0) - (container?.clientLeft ?? 0) + (container?.scrollLeft ?? 0),
    top: r.top - (c?.top ?? 0) - (container?.clientTop ?? 0) + (container?.scrollTop ?? 0),
    width: el.offsetWidth,
    height: el.offsetHeight,
  };
}

/**
 * Tracks the active item's position/size inside a `relative` container for a gliding indicator.
 * Put `ref="<containerRef>"` on the container and `:ref="setItemRef(id)"` on each item (setters are cached,
 * so Vue does not re-run them every render). `transition` goes into the indicator's inline style:
 * `none` on first paint and under `prefers-reduced-motion`.
 */
export function useSlidingIndicator(
  containerRef: string,
  activeId: MaybeRefOrGetter<string | null | undefined>,
  layoutSignature: MaybeRefOrGetter<string> = "",
) {
  const container = useTemplateRef<HTMLElement>(containerRef);
  const items = new Map<string, TemplateRefNode>();
  const setters = new Map<string, (node: TemplateRefNode) => void>();
  const indicator = ref<SlidingIndicatorRect | null>(null);
  const canAnimate = ref(false);
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  function setItemRef(id: string) {
    let setter = setters.get(id);
    if (!setter) {
      // Unmount (null) is ignored: in a keyed patch it may arrive after the new node's ref.
      // `update` skips detached elements instead.
      setter = (node) => node && items.set(id, node);
      setters.set(id, setter);
    }
    return setter;
  }

  function update() {
    const id = toValue(activeId);
    const el = id ? refElement(items.get(id)) : null;
    indicator.value = el?.isConnected ? measure(el, container.value) : null;
  }

  watch([() => toValue(activeId), () => toValue(layoutSignature)], update, { flush: "post" });

  let observer: ResizeObserver | undefined;
  let raf = 0;
  onMounted(() => {
    update();
    raf = window.requestAnimationFrame(() => (canAnimate.value = true));
    if (!container.value || typeof ResizeObserver === "undefined") return;
    observer = new ResizeObserver(update);
    observer.observe(container.value);
  });
  onBeforeUnmount(() => {
    window.cancelAnimationFrame(raf);
    observer?.disconnect();
  });

  const transition = computed(() => (canAnimate.value && !reduceMotion.value ? SLIDE_TRANSITION : "none"));
  return { setItemRef, indicator, transition };
}

// ---------------------------------------------------------------------------------------------
// Collapsed sidebar flyout
// ---------------------------------------------------------------------------------------------

/** Gap between the flyout and the sidebar's top / bottom edge. */
const EDGE_GAP = 8;

/**
 * The collapsed Sidebar's flyout: which section is open, hover-intent timers, Escape and outside
 * click, placement next to its rail item, and handing focus back to that item on close.
 * Put `ref="asideEl"` / `ref="flyoutEl"` on the aside and the flyout, and wire the handlers onto the aside, the rail,
 * each rail item and the flyout.
 */
export function useSidebarFlyout(collapsed: MaybeRefOrGetter<boolean>) {
  const openId = ref<string | null>(null);
  const top = ref(0);
  const asideEl = useTemplateRef<HTMLElement>("asideEl");
  const flyoutEl = useTemplateRef<HTMLElement>("flyoutEl");
  const railEls = new Map<string, TemplateRefNode>();
  const flyoutId = useId();
  let timer: number | undefined;

  /** Section whose flyout is open; always null while expanded. */
  const sectionId = computed(() => (toValue(collapsed) ? openId.value : null));

  const clearTimer = () => {
    window.clearTimeout(timer);
    timer = undefined;
  };

  const schedule = (id: string | null, delayMs: number) => {
    clearTimer();
    timer = window.setTimeout(() => {
      timer = undefined;
      openId.value = id;
    }, delayMs);
  };

  // Collapse toggled (by the button or by the parent): drop a pending or open flyout,
  // so collapsing again later never pops up a stale one.
  watch(
    () => toValue(collapsed),
    () => {
      clearTimer();
      openId.value = null;
    },
    { flush: "sync" },
  );
  onScopeDispose(clearTimer);

  // Focus inside the flyout would fall to <body> when it unmounts: hand it back to its rail item.
  function close() {
    const id = sectionId.value;
    if (id && flyoutEl.value?.contains(document.activeElement)) {
      refElement(railEls.get(id))?.focus();
    }
    openId.value = null;
  }

  // Align with the rail item, kept inside the sidebar; placed again if the flyout's height
  // changes while it is open (its groups or items change).
  watch(
    sectionId,
    (id, _old, onCleanup) => {
      const aside = asideEl.value;
      const flyout = flyoutEl.value;
      const item = id ? refElement(railEls.get(id)) : null;
      if (!aside || !flyout || !item) return;

      const place = () => {
        const offset = item.getBoundingClientRect().top - aside.getBoundingClientRect().top;
        const maxTop = aside.clientHeight - flyout.offsetHeight - EDGE_GAP;
        top.value = Math.max(EDGE_GAP, Math.min(offset, maxTop));
      };
      place();

      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(place);
      observer.observe(flyout);
      onCleanup(() => observer.disconnect());
    },
    { flush: "post" },
  );

  // Escape or a click outside the sidebar closes the flyout.
  watch(sectionId, (id, _old, onCleanup) => {
    if (!id) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!asideEl.value?.contains(e.target as Node)) openId.value = null;
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    onCleanup(() => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    });
  });

  return {
    sectionId,
    flyoutId,
    /** Flyout `top` in px, relative to the aside. */
    top,
    close,
    /** Rail item click: open, never toggle (hover has usually opened it already). */
    open(id: string) {
      clearTimer();
      if (toValue(collapsed)) openId.value = id;
    },
    setRailRef(id: string, node: TemplateRefNode) {
      if (node) railEls.set(id, node);
    },
    /** `@mouseleave` on the aside. */
    onAsideLeave() {
      if (toValue(collapsed)) schedule(null, 140);
    },
    /** `@mouseover` on the rail: pointer on the rail but off every section icon (logo, settings, gaps). */
    onRailOver(e: MouseEvent) {
      if (!sectionId.value) return;
      const onSection = [...railEls.values()].some((node) => refElement(node)?.contains(e.target as Node));
      if (!onSection) schedule(null, 140);
    },
    /** `@mouseenter` on a section rail item. */
    onRailItemEnter(id: string) {
      if (toValue(collapsed)) schedule(id, sectionId.value ? 130 : 60);
    },
    /** `v-bind` onto a section rail item. */
    railItemAria(id: string) {
      return {
        "aria-expanded": toValue(collapsed) ? sectionId.value === id : undefined,
        "aria-controls": sectionId.value === id ? flyoutId : undefined,
      };
    },
    /** `@mouseenter` on the flyout: cancels a pending close. */
    onFlyoutEnter: clearTimer,
  };
}
