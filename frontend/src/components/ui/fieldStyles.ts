import { computed, inject, normalizeClass, provide, useAttrs, type ComputedRef, type InjectionKey, type StyleValue } from "vue";

export type FieldSize = "md" | "sm";

export const FIELD_SIZE_CLASSES: Record<FieldSize, string> = {
  md: "h-10 px-(--space-12) rounded-lg text-body",
  sm: "h-8 px-(--space-10) rounded-md text-body-sm",
};

/** Shared border/background classes for text-like field shells (AppInput, AppTextarea, AppSelect). */
export function fieldShellClasses({
  disabled,
  error,
  open = false,
  readOnly = false,
}: {
  disabled?: boolean;
  error?: boolean;
  open?: boolean;
  readOnly?: boolean;
}): string {
  if (disabled) return "cursor-not-allowed border-(--color-border-default) bg-(--color-bg-disabled)";
  // Read-only text stays selectable and focusable, so it keeps the focus ring but drops the hover.
  if (readOnly)
    return "border-(--color-border-default) bg-(--color-bg-subtle) focus-within:border-(--color-border-focus) focus-within:shadow-(--shadow-focus-ring)";
  if (error)
    return "border-(--color-border-danger) bg-(--color-bg-surface) focus-within:shadow-(--shadow-focus-ring-danger)";
  if (open) return "border-(--color-border-focus) bg-(--color-bg-surface) shadow-(--shadow-focus-ring)";
  return "border-(--color-border-control) bg-(--color-bg-surface) hover:border-(--color-border-hover) focus-within:border-(--color-border-focus) focus-within:shadow-(--shadow-focus-ring)";
}

export function isAriaInvalid(value: unknown): boolean {
  return value === true || value === "true";
}

/** A11y attributes AppFormField hands to its control: id, label, hint/error, invalid, required. */
export interface FieldControlAttrs {
  id?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-required"?: boolean;
}

export const FIELD_CONTROL_KEY: InjectionKey<ComputedRef<FieldControlAttrs> | null> = Symbol("AppFormField");

/**
 * Splits a form control's fallthrough attrs: `class`/`style` go on the root (class normalized so
 * `cn` can merge it), everything else on the focusable element, filled in with AppFormField's
 * wiring where the control did not set the attribute itself. Use with `inheritAttrs: false`.
 */
export function useFieldAttrs() {
  const field = inject(FIELD_CONTROL_KEY, null);
  // Controls nested inside this one (the checkbox in a multi-select option) must not take the field's id.
  provide(FIELD_CONTROL_KEY, null);
  const attrs = useAttrs();

  const control = computed(() => {
    const { class: _class, style: _style, ...rest } = attrs;
    const merged: Record<string, unknown> = rest;
    for (const [key, value] of Object.entries(field?.value ?? {})) merged[key] ??= value;
    return merged;
  });
  const rootClass = computed(() => normalizeClass(attrs.class));
  const rootStyle = computed(() => attrs.style as StyleValue);

  return { control, rootClass, rootStyle };
}
