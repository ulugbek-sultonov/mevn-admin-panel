<script setup lang="ts">
import { computed } from "vue";
import { iconUrl, type IconName } from "./icons";

/**
 * Renders a Figma system icon using its local SVG as a CSS mask,
 * so it inherits `currentColor` without altering the source SVG.
 */
const { name, size = 16, spin = false } = defineProps<{ name: IconName; size?: number; spin?: boolean }>();

const style = computed(() => {
  const url = `url("${iconUrl(name).replace(/"/g, "%22")}")`;
  return {
    width: `${size}px`,
    height: `${size}px`,
    backgroundColor: "currentColor",
    maskImage: url,
    WebkitMaskImage: url,
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskPosition: "center",
    WebkitMaskPosition: "center",
    maskSize: "contain",
    WebkitMaskSize: "contain",
  };
});
</script>

<template>
  <span aria-hidden="true" :class="['inline-block shrink-0', spin && 'animate-spin']" :style="style" />
</template>
