<script setup lang="ts">
import { ICONS, type IconName } from "./icons";

/** A system icon (see icons.ts). Draws in `currentColor`, so text color classes tint it. */
const { name, size = 16, spin = false } = defineProps<{ name: IconName; size?: number; spin?: boolean }>();
</script>

<template>
  <component
    :is="ICONS[name]"
    :size
    :stroke-width="1.75"
    :absolute-stroke-width="name === 'check-sm'"
    aria-hidden="true"
    :class="['shrink-0', spin && 'animate-spin']"
  />
</template>
