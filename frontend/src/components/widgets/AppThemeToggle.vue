<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { cn } from "@/utils/cn";
import AppIcon from "@/components/ui/AppIcon.vue";
import { useThemeSettings } from "@/composables/useThemeSettings";

const { t } = useI18n();
// Shared state, so a customizer drawer and this toggle stay in sync without props.
const { settings, update } = useThemeSettings();
const dark = computed(() => settings.value.theme === "dark");
</script>

<!--
  Light/dark switch (36px tall, fits the header next to AppIconButton): a knob slides over
  sun / moon marks and its icon spins in on every change.
-->
<template>
  <button
    type="button"
    role="switch"
    :aria-checked="dark"
    :aria-label="t('themeCustomizer.darkMode')"
    :title="t('themeCustomizer.darkMode')"
    class="relative inline-flex h-9 w-16 shrink-0 cursor-pointer items-center rounded-full border border-(--color-border-default) bg-(--color-bg-muted) p-0.75 transition-colors outline-none hover:border-(--color-border-hover) focus-visible:shadow-(--shadow-focus-ring)"
    @click="update({ theme: dark ? 'light' : 'dark' })"
  >
    <AppIcon name="sun" :size="14" class="absolute left-2.5 text-(--color-text-placeholder)" />
    <AppIcon name="moon" :size="14" class="absolute right-2.5 text-(--color-text-placeholder)" />
    <span
      :class="
        cn(
          'relative z-10 flex size-7 items-center justify-center rounded-full bg-(--color-bg-surface) text-(--color-accent-default) shadow-xs transition-transform duration-300 ease-out motion-reduce:transition-none',
          dark && 'translate-x-7',
        )
      "
    >
      <!-- `key` remounts the icon so the spin-in animation replays on each toggle. -->
      <AppIcon :key="settings.theme" :name="dark ? 'moon' : 'sun'" :size="15" class="animate-icon-spin-in" />
    </span>
  </button>
</template>
