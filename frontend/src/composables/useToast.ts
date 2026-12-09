import { shallowRef } from "vue";

/** Status tones shared by Toast and Alert. Each component extends it with its own extras. */
export type FeedbackTone = "success" | "error" | "warning" | "info";
/** `loading` shows a spinner and never auto-dismisses; `show()` the same `id` with another tone when done. */
export type ToastTone = FeedbackTone | "loading";
/** `dark` is the Figma toast; `light` a white card; `soft` the tinted Alert look; `accent` a white card with a tone stripe. */
export type ToastVariant = "dark" | "light" | "soft" | "accent";

export interface ToastEntry {
  id: string;
  tone?: ToastTone;
  /** Falls back to the host's `variant`. */
  variant?: ToastVariant;
  title: string;
  description?: string;
  actionLabel?: string;
  /** Runs on the action click; the toast is dismissed afterwards. */
  onAction?: () => void;
  /** Auto-dismiss after this many ms; `Infinity` keeps it. Default: the host's `duration`, `error`/`loading` persist. */
  duration?: number;
  /** `false` hides the close button (and swipe). */
  dismissible?: boolean;
}

/** A toast to show; `id` is generated when left out. Passing an existing `id` updates that toast in place. */
export type ToastInput = Omit<ToastEntry, "id"> & { id?: string };
/** Options for the tone shortcuts (`toast.success(title, options)`). */
export type ToastOptions = Omit<ToastInput, "title" | "tone">;

/**
 * App-wide toast queue, read by `<AppToastHost>`. Module-level so services and stores can toast too.
 * Mutate only through `useToast()`; every change replaces the array.
 */
export const toastQueue = shallowRef<ToastEntry[]>([]);

let nextId = 0;

function show(toast: ToastInput): string {
  const id = toast.id ?? `toast-${++nextId}`;
  const entry: ToastEntry = { ...toast, id };
  const list = toastQueue.value;
  toastQueue.value = list.some((item) => item.id === id)
    ? list.map((item) => (item.id === id ? entry : item))
    : [...list, entry];
  return id;
}

function dismiss(id: string) {
  toastQueue.value = toastQueue.value.filter((item) => item.id !== id);
}

const byTone =
  (tone: ToastTone) =>
  (title: string, options: ToastOptions = {}): string =>
    show({ ...options, title, tone });

const api = {
  /** Adds (or updates, by `id`) a toast and returns its id. */
  show,
  dismiss,
  success: byTone("success"),
  error: byTone("error"),
  warning: byTone("warning"),
  info: byTone("info"),
  loading: byTone("loading"),
};

export type ToastApi = typeof api;

/** `const toast = useToast(); toast.success(t('…'))`. Works outside components; needs `<AppToastHost>` mounted once. */
export function useToast(): ToastApi {
  return api;
}
