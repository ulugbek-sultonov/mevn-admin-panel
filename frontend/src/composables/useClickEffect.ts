import { computed, ref, toValue, type MaybeRefOrGetter } from "vue";

/**
 * Press feedback: `inset` (pressed-in shadow, default for buttons) or `ripple` (ink from the pointer).
 * ponytail: was 7 patterns in the design; add more only when the design asks for one.
 */
export type ClickEffect = "inset" | "ripple";

export interface RippleEntry {
  key: number;
  x: number;
  y: number;
  size: number;
}

/** Tracks pointer-origin ripples. Pairs with `<RippleLayer />`. */
export function useClickEffect(effect: MaybeRefOrGetter<ClickEffect>, disabled: MaybeRefOrGetter<boolean> = false) {
  const ripples = ref<RippleEntry[]>([]);
  const isRipple = computed(() => toValue(effect) === "ripple");

  function onPointerDown(e: PointerEvent) {
    if (toValue(disabled) || !isRipple.value) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const key = Date.now() + Math.random();
    ripples.value = [...ripples.value.slice(-3), { key, x: e.clientX - rect.left - size / 2, y: e.clientY - rect.top - size / 2, size }];
  }

  function dismissRipple(key: number) {
    ripples.value = ripples.value.filter((r) => r.key !== key);
  }

  return { ripples, isRipple, onPointerDown, dismissRipple };
}

/** Pressed-state classes for light surface controls (Card, IconButton). */
export function surfaceClickEffectClasses(effect: ClickEffect): string {
  return effect === "ripple"
    ? "relative overflow-hidden"
    : "active:bg-(--color-bg-hover) active:border-(--color-border-hover) active:shadow-(--shadow-pressed)";
}
