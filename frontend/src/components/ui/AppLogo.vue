<script setup lang="ts">
/** Geometric brand emblem; follows the accent colour (Figma: bound to action/primary). */
const { size = 40, alt = "Admin Panel" } = defineProps<{ size?: number; alt?: string }>();
</script>

<template>
  <svg
    :width="Math.max(24, size)"
    :height="Math.max(24, size)"
    viewBox="0 0 40 40"
    fill="none"
    role="img"
    :aria-label="alt"
    class="block shrink-0 select-none"
  >
    <rect width="40" height="40" rx="10" class="fill-(--color-accent-default)" />
    <rect x="10" y="10" width="9" height="9" rx="2.5" class="fill-(--color-text-on-accent)" />
    <rect x="21" y="10" width="9" height="9" rx="2.5" class="fill-(--color-text-on-accent)" fill-opacity="0.65" />
    <rect x="10" y="21" width="9" height="9" rx="2.5" class="fill-(--color-text-on-accent)" fill-opacity="0.65" />
    <rect x="21" y="21" width="9" height="9" rx="2.5" class="fill-(--color-text-on-accent)" />
  </svg>
</template>
