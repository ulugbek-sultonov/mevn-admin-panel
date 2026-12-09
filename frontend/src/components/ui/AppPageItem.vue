<script setup lang="ts">
const { active = false } = defineProps<{ active?: boolean }>();

const CURRENT =
  "aria-[current=page]:cursor-default aria-[current=page]:bg-(--color-bg-inverse) aria-[current=page]:text-(--color-text-on-dark) aria-[current=page]:shadow-none"; // design-ok: attribute variant
</script>

<!-- Pagination page item (34x34) matching Figma node 8:282. Label goes in the default slot. -->
<template>
  <button
    type="button"
    :aria-current="active ? 'page' : undefined"
    :class="[
      'inline-flex h-8.5 min-w-8.5 shrink-0 cursor-pointer items-center justify-center rounded-md px-1 text-body-sm text-(--color-text-secondary) transition duration-100 outline-none hover:bg-(--color-bg-hover) focus-visible:shadow-(--shadow-focus-ring) active:bg-(--color-bg-muted) active:shadow-(--shadow-pressed-soft)',
      'disabled:cursor-default disabled:bg-transparent disabled:text-(--color-text-muted)',
      'aria-expanded:bg-(--color-bg-hover)',
      CURRENT,
    ]"
  >
    <slot />
  </button>
</template>
