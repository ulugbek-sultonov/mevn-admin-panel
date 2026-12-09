<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { useAuth } from "@/app/config/store/auth";
import { useConfirm } from "@/composables/useConfirm";
import { AppBadge, AppIconButton, AppTooltip } from "@/components/ui";
import AppThemeToggle from "@/components/widgets/AppThemeToggle.vue";
import AppLanguageSwitcher from "@/components/widgets/AppLanguageSwitcher.vue";

const route = useRoute();
const router = useRouter();
const auth = useAuth();
const { confirm } = useConfirm();
const { t } = useI18n();

async function logout() {
  if (!(await confirm({ title: t("auth.logoutConfirm"), confirmLabel: t("auth.logout") }))) return;
  await auth.logout();
  router.replace({ name: "Auth" });
}
</script>

<!-- Top bar: app name / page title on the left; theme, language and logout on the right. -->
<template>
  <header class="flex h-18 shrink-0 items-center justify-between gap-4 border-b border-(--color-border-default) px-7">
    <div class="flex min-w-0 items-center gap-2 text-body">
      <span class="text-(--color-text-muted)">{{ $t("app.name") }}</span>
      <template v-if="route.meta.title">
        <span class="text-(--color-text-placeholder)">/</span>
        <span class="truncate text-body-medium text-(--color-text-primary)">{{ $t(route.meta.title) }}</span>
      </template>
    </div>

    <div class="flex items-center gap-2.5">
      <span v-if="auth.user" class="hidden items-center gap-2 text-body-sm text-(--color-text-muted) sm:flex">
        {{ auth.user.userName }}
        <AppBadge tone="info">{{ $t(`roles.${auth.user.role}`) }}</AppBadge>
      </span>
      <AppThemeToggle />
      <AppLanguageSwitcher />
      <AppTooltip :content="$t('auth.logout')" placement="bottom">
        <AppIconButton icon="arrow-up-right" :label="$t('auth.logout')" @click="logout" />
      </AppTooltip>
    </div>
  </header>
</template>
