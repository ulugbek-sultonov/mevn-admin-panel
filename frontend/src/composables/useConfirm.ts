import { shallowRef } from "vue";
import type { DialogFooterAlign, DialogVariant } from "@/components/ui/AppDialog.vue";
import type { IconName } from "@/components/ui/icons";

export interface ConfirmOptions {
  title: string;
  description?: string;
  /** `alert` = single "OK" notice: no cancel button unless `cancelLabel` is given. */
  variant?: DialogVariant;
  /** Replaces the variant icon; `null` hides it. */
  icon?: IconName | null;
  /** Defaults to the translated "Confirm" ("OK" for `alert`). */
  confirmLabel?: string;
  /** Defaults to the translated "Cancel"; `false` hides the button. */
  cancelLabel?: string | false;
  footerAlign?: DialogFooterAlign;
}

export interface ConfirmState {
  options: ConfirmOptions;
  open: boolean;
  resolve?: (ok: boolean) => void;
}

/**
 * The pending confirm, read by `<AppConfirmHost>`. Kept after closing (open: false) so the exit
 * animation has something to animate.
 */
export const confirmState = shallowRef<ConfirmState | null>(null);

/** Resolves the pending confirm and closes the dialog. Called by `<AppConfirmHost>`. */
export function settleConfirm(ok: boolean) {
  const state = confirmState.value;
  if (!state?.open) return;
  state.resolve?.(ok);
  confirmState.value = { options: state.options, open: false };
}

function confirm(options: ConfirmOptions): Promise<boolean> {
  // A new confirm replaces a pending one; the old caller gets `false` instead of a promise that never settles.
  settleConfirm(false);
  return new Promise<boolean>((resolve) => {
    confirmState.value = { options, open: true, resolve };
  });
}

/**
 * Imperative confirm: `if (await confirm({ title, variant: 'danger' })) …`.
 * Works outside components; needs `<AppConfirmHost>` mounted once.
 */
export function useConfirm() {
  return { confirm };
}
