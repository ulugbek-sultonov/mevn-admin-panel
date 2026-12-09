<script setup lang="ts">
import { AppButton } from "@/components/ui";
</script>

<template>
  <div class="flex h-full flex-col items-center justify-center gap-4 bg-(--color-bg-subtle) p-6 text-center">
    <p class="text-heading-kpi text-(--color-text-primary)">404</p>
    <p class="text-body text-(--color-text-muted)">{{ $t("errors.notFoundHint") }}</p>
    <AppButton variant="secondary" leading-icon="chevron-left" href="/">{{ $t("errors.toHome") }}</AppButton>
  </div>
</template>
