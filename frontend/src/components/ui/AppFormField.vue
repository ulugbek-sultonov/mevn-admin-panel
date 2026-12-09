<script setup lang="ts">
import { computed, provide, useId } from "vue";
import { useI18n } from "vue-i18n";
import AppIcon from "./AppIcon.vue";
import { FIELD_CONTROL_KEY, type FieldControlAttrs } from "./fieldStyles";

export interface AppFormFieldProps {
  label: string;
  required?: boolean;
  /** Muted "(optional)" after the label, for forms where most fields are required. */
  optional?: boolean;
  /** `horizontal` puts the label in a fixed column on the left from `sm` up (settings / detail forms). */
  layout?: "vertical" | "horizontal";
  hint?: string;
  errorText?: string;
  disabled?: boolean;
  /** Control id. Generated when omitted. */
  id?: string;
}

const {
  label,
  required = false,
  optional = false,
  layout = "vertical",
  hint,
  errorText,
  disabled = false,
  id,
} = defineProps<AppFormFieldProps>();

defineSlots<{
  /** One control. Kit controls pick the wiring up themselves; bind the slot props onto anything else. */
  default?(props: FieldControlAttrs): unknown;
  /** Right side of the label row: a link ("Forgot password?"), an info tooltip, a counter. */
  "label-extra"?(): unknown;
}>();

const { t } = useI18n();
const autoId = useId();
const labelId = `${autoId}-label`;
const messageId = `${autoId}-message`;
const controlId = computed(() => id ?? `${autoId}-control`);
const hasError = computed(() => Boolean(errorText));
const hasMessage = computed(() => hasError.value || Boolean(hint));
const horizontal = computed(() => layout === "horizontal");

// Attributes the control sets itself win (see useFieldAttrs).
const controlAttrs = computed<FieldControlAttrs>(() => ({
  id: controlId.value,
  "aria-labelledby": labelId,
  "aria-describedby": hasMessage.value ? messageId : undefined,
  "aria-invalid": hasError.value || undefined,
  "aria-required": required || undefined,
}));
provide(FIELD_CONTROL_KEY, controlAttrs);

const messageTone = computed(() => (hasError.value ? "text-(--color-status-danger-text)" : "text-(--color-text-muted)"));
</script>

<!--
  Field wrapper matching Figma Form field (node 121:531): label + required asterisk + control slot
  + hint or error row. Wires the control to the label, hint/error text and invalid state.
-->
<template>
  <div :class="['flex w-full flex-col gap-1.5', horizontal && 'sm:flex-row sm:items-start sm:gap-4']">
    <div :class="['flex items-center justify-between gap-2', horizontal && 'sm:min-h-10 sm:w-40 sm:shrink-0']">
      <label :id="labelId" :for="controlId" class="flex items-center gap-0.5 text-body-sm-medium">
        <span :class="disabled ? 'text-(--color-text-disabled)' : 'text-(--color-text-primary)'">{{ label }}</span>
        <span v-if="required" aria-hidden="true" class="text-(--color-status-danger)">*</span>
        <span v-if="optional && !required" class="ml-1 text-body-sm text-(--color-text-muted)">
          ({{ t("form.optional") }})
        </span>
      </label>
      <div v-if="$slots['label-extra']" class="flex shrink-0 items-center text-body-sm">
        <slot name="label-extra" />
      </div>
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-1.5">
      <slot v-bind="controlAttrs" />
      <div v-if="hasMessage" :id="messageId" class="flex items-start gap-1.5">
        <AppIcon :name="hasError ? 'alert' : 'info'" :size="14" :class="['mt-px', messageTone]" />
        <p :class="['text-caption', messageTone]">{{ hasError ? errorText : hint }}</p>
      </div>
    </div>
  </div>
</template>
