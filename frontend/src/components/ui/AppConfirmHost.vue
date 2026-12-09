<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { confirmState, settleConfirm } from "@/composables/useConfirm";
import AppDialog from "./AppDialog.vue";

const { t } = useI18n();

const dialog = computed(() => {
  const state = confirmState.value;
  if (!state) return null;
  const { cancelLabel, confirmLabel, ...rest } = state.options;
  const alert = rest.variant === "alert";
  return {
    ...rest,
    open: state.open,
    confirmLabel: confirmLabel ?? t(alert ? "dialog.ok" : "dialog.confirm"),
    cancelLabel: cancelLabel === false ? undefined : (cancelLabel ?? (alert ? undefined : t("dialog.cancel"))),
  };
});

// Any close (cancel button, X, Escape, backdrop) resolves `false`; settleConfirm ignores an already settled one.
function onOpen(value: boolean) {
  if (!value) settleConfirm(false);
}
</script>

<!--
  Renders the dialog for `useConfirm().confirm()`. Mount once in App.vue. Stays mounted after
  closing so the exit animation plays.
-->
<template>
  <AppDialog v-if="dialog" v-bind="dialog" @update:open="onOpen" @confirm="settleConfirm(true)" />
</template>
