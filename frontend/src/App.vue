<script setup lang="ts">
import { RouterView } from "vue-router";
import AppToastHost from "@/components/ui/AppToastHost.vue";
import AppConfirmHost from "@/components/ui/AppConfirmHost.vue";
</script>

<template>
  <RouterView />
  <AppToastHost />
  <AppConfirmHost />
</template>
