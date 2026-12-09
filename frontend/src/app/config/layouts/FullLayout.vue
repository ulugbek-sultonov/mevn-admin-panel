<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import { useAuth } from "@/app/config/store/auth";
import AppSidebar from "@/components/widgets/AppSidebar.vue";
import AppHeader from "./AppHeader.vue";
import { MENU } from "./menu";

const { t } = useI18n();
const route = useRoute();
const auth = useAuth();

const collapsed = ref(false);
const sections = computed(() =>
  MENU.map((s) => ({
    ...s,
    label: t(s.label),
    groups: s.groups.map((g) => ({ label: g.label && t(g.label), items: g.items.map((i) => ({ ...i, label: t(i.label) })) })),
  })),
);
const initials = computed(() => auth.user?.userName.slice(0, 2).toUpperCase());

// A new page starts at the top.
const main = useTemplateRef<HTMLElement>("main");
watch(() => route.path, () => main.value?.scrollTo({ top: 0 }));
</script>

<!-- App frame: dark sidebar, then the page in a rounded surface that scrolls on its own. -->
<!-- ponytail: desktop only, like the design's sidebar; add a mobile drawer when phones need the panel -->
<template>
  <div class="flex h-full w-full overflow-clip bg-(--color-bg-app) text-(--color-text-primary)">
    <AppSidebar v-model:collapsed="collapsed" :sections="sections" :brand="t('app.name')" :user-initials="initials" class="h-full" />

    <div class="flex min-w-0 flex-1 p-2 pl-0">
      <div class="flex min-w-0 flex-1 flex-col overflow-hidden rounded-3xl bg-(--color-bg-surface)">
        <AppHeader />
        <main ref="main" class="relative min-h-0 flex-1 overflow-y-auto">
          <div class="mx-auto flex w-full max-w-7xl flex-col gap-6 p-7">
            <RouterView />
          </div>
        </main>
      </div>
    </div>
  </div>
</template>
