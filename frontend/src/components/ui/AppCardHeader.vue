<script setup lang="ts">
/** Card header matching Figma Card header (node 127:831). Put a button or badge in the `action` slot. */
defineProps<{ title: string; subtitle?: string }>();
</script>

<template>
  <div class="flex w-full items-start justify-between gap-4">
    <div class="flex min-w-0 flex-col gap-0.5">
      <h3 class="text-heading-card text-(--color-text-primary)">{{ title }}</h3>
      <p v-if="subtitle" class="text-body-sm text-(--color-text-muted)">{{ subtitle }}</p>
    </div>
    <slot name="action" />
  </div>
</template>
