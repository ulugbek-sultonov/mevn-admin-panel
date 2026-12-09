import { computed, ref, toValue, useId, useTemplateRef, type MaybeRefOrGetter } from "vue";
import { useDismissable } from "./useDismissable";

/**
 * Open/close state, outside-click/Escape/Tab dismissal and keyboard opening for select-like fields.
 * Put `ref="rootRef"` on the wrapper (trigger + popup), `ref="comboRef"` and `comboboxProps` on the trigger.
 * The refs are read with useTemplateRef here, so the component does not declare them.
 */
export function useSelectPopup(disabled: MaybeRefOrGetter<boolean>) {
  const isOpen = ref(false);
  const rootRef = useTemplateRef<HTMLElement>("rootRef");
  const comboRef = useTemplateRef<HTMLElement>("comboRef");
  const listboxId = `${useId()}-listbox`;
  const open = computed(() => isOpen.value && !toValue(disabled));

  useDismissable(rootRef, open, (e) => {
    isOpen.value = false;
    if (e instanceof KeyboardEvent) comboRef.value?.focus();
  });

  function close() {
    isOpen.value = false;
    comboRef.value?.focus();
  }

  const comboboxProps = computed(() => {
    const isDisabled = toValue(disabled);
    return {
      role: "combobox",
      "aria-expanded": open.value,
      "aria-haspopup": "listbox" as const,
      "aria-controls": open.value ? listboxId : undefined,
      "aria-disabled": isDisabled || undefined,
      tabindex: isDisabled ? -1 : 0,
      onClick: () => {
        if (!isDisabled) isOpen.value = !isOpen.value;
      },
      onKeydown: (e: KeyboardEvent) => {
        if (!isDisabled && !open.value && ["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) {
          e.preventDefault();
          isOpen.value = true;
        }
      },
    };
  });

  return { open, close, listboxId, comboboxProps };
}
