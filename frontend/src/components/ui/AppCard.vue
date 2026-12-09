<script setup lang="ts">
import { computed, useAttrs } from "vue";
import { surfaceClickEffectClasses, useClickEffect, type ClickEffect } from "@/composables/useClickEffect";
import RippleLayer from "./RippleLayer.vue";

/** Click / press feedback when the card has an `@click` listener. Defaults to `'ripple'`. */
const { clickEffect = "ripple" } = defineProps<{ clickEffect?: ClickEffect }>();
defineSlots<{ header?(): unknown; default?(): unknown }>();

// Interactive only when the parent listens to click (Vue passes it through $attrs as onClick).
const attrs = useAttrs();
const interactive = computed(() => Boolean(attrs.onClick));
const { ripples, isRipple, onPointerDown, dismissRipple } = useClickEffect(() => clickEffect, () => !interactive.value);

function onKeydown(e: KeyboardEvent) {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  (e.currentTarget as HTMLElement).click();
}
</script>

<!-- Surface card (padding 24px, radius 16px, border-default) matching Figma Card (node 127:845). -->
<template>
  <section
    :role="interactive ? 'button' : undefined"
    :tabindex="interactive ? 0 : undefined"
    :class="[
      'flex flex-col gap-4 rounded-2xl border border-(--color-border-default) bg-(--color-bg-surface) p-6',
      interactive &&
        `cursor-pointer select-none outline-none transition duration-150 hover:border-(--color-border-hover) focus-visible:shadow-(--shadow-focus-ring) ${surfaceClickEffectClasses(clickEffect)}`,
    ]"
    @pointerdown="interactive && onPointerDown($event)"
    @keydown="interactive && onKeydown($event)"
  >
    <RippleLayer v-if="interactive && isRipple" :ripples="ripples" :duration-ms="550" @dismiss="dismissRipple" />
    <div v-if="$slots.header" :class="interactive && 'relative z-10'"><slot name="header" /></div>
    <div v-if="interactive" class="relative z-10"><slot /></div>
    <slot v-else />
  </section>
</template>
