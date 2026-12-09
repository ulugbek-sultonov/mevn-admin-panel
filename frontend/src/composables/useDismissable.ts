import { toValue, watchEffect, type MaybeRefOrGetter } from "vue";

/**
 * Calls `onDismiss` while `active` when the user presses Escape, clicks outside `el`
 * or moves focus outside it (e.g. Tab). Used by popovers such as Select menus.
 */
export function useDismissable(
  el: MaybeRefOrGetter<HTMLElement | null | undefined>,
  active: MaybeRefOrGetter<boolean>,
  onDismiss: (event: Event) => void,
) {
  watchEffect((onCleanup) => {
    if (!toValue(active)) return;

    const isOutside = (target: EventTarget | null) => {
      const node = toValue(el);
      return Boolean(node) && !node!.contains(target as Node);
    };
    const onPointer = (e: MouseEvent) => isOutside(e.target) && onDismiss(e);
    const onFocus = (e: FocusEvent) => isOutside(e.target) && onDismiss(e);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Close only this popover, not an enclosing native <dialog> as well.
      e.preventDefault();
      onDismiss(e);
    };

    document.addEventListener("mousedown", onPointer);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("keydown", onKey);
    onCleanup(() => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("keydown", onKey);
    });
  });
}
