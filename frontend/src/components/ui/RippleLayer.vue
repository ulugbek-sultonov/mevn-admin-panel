<script setup lang="ts">
import type { RippleEntry } from "@/composables/useClickEffect";

/** Animated pointer-origin ripples inside any `relative overflow-hidden` container. */
const { durationMs = 500 } = defineProps<{ ripples: RippleEntry[]; durationMs?: number }>();
defineEmits<{ dismiss: [key: number] }>();
</script>

<template>
  <span
    v-for="rip in ripples"
    :key="rip.key"
    aria-hidden="true"
    :style="{ left: `${rip.x}px`, top: `${rip.y}px`, width: `${rip.size}px`, height: `${rip.size}px`, animationDuration: `${durationMs}ms` }"
    class="pointer-events-none absolute rounded-full bg-current animate-[button-ripple_500ms_cubic-bezier(0.25,0.8,0.5,1)_forwards]"
    @animationend="$emit('dismiss', rip.key)"
  />
</template>
