<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { cn } from "@/utils/cn";
import { LOCALES, setLocale, type Locale } from "@/app/config/i18n";
import { useSlidingIndicator } from "@/composables/useSidebarFlyout";

const { locale } = useI18n();

// Short codes + endonyms, same in every UI language, so they are not translated.
const LABELS: Record<Locale, { label: string; name: string }> = {
  uz: { label: "O‘z", name: "O‘zbekcha" },
  ru: { label: "Ru", name: "Русский" },
  en: { label: "En", name: "English" },
};

const { setItemRef, indicator, transition } = useSlidingIndicator("container", () => locale.value);
</script>

<!-- Segmented language toggle with a gliding active pill (port of react-ui-kit LanguageSwitcher, light variant). -->
<template>
  <div
    ref="container"
    role="group"
    :aria-label="$t('a11y.language')"
    class="relative inline-flex items-center gap-0.5 rounded-md border border-(--color-border-default) bg-(--color-bg-muted) p-0.5"
  >
    <span
      v-if="indicator"
      aria-hidden="true"
      :style="{
        width: `${indicator.width}px`,
        height: `${indicator.height}px`,
        transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
        transition,
      }"
      class="pointer-events-none absolute top-0 left-0 z-0 rounded-md bg-(--color-bg-surface) shadow-xs"
    />
    <button
      v-for="value in LOCALES"
      :key="value"
      :ref="setItemRef(value)"
      type="button"
      :lang="value"
      :title="LABELS[value].name"
      :aria-pressed="locale === value"
      :class="
        cn(
          'relative z-10 h-6.5 cursor-pointer rounded-md px-2 text-caption-medium transition-colors duration-200 select-none',
          locale === value
            ? 'text-(--color-text-primary)'
            : 'text-(--color-text-muted) hover:text-(--color-text-primary)',
        )
      "
      @click="locale !== value && setLocale(value)"
    >
      {{ LABELS[value].label }}
    </button>
  </div>
</template>
