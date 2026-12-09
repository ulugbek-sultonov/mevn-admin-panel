<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { AuthService } from "@/services/auth.service";
import { errorMessage } from "@/services/api.service";
import { AppButton, AppCard, AppFormField, AppInput, AppLogo } from "@/components/ui";

const route = useRoute();
const router = useRouter();
const { t } = useI18n();

const form = reactive({ password: "", confirm: "" });
const loading = ref(false);
const error = ref("");

async function submit() {
  if (form.password !== form.confirm) {
    error.value = t("auth.passwordMismatch");
    return;
  }
  loading.value = true;
  error.value = "";
  try {
    await AuthService.RecoveryAccount({ token: route.params.token as string, password: form.password });
    router.replace({ name: "Auth" });
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="flex h-full items-center justify-center overflow-y-auto bg-(--color-bg-subtle) p-4">
    <AppCard class="w-full max-w-100">
      <div class="flex flex-col items-center gap-3 text-center">
        <AppLogo :size="44" />
        <h1 class="text-heading-panel text-(--color-text-primary)">{{ $t("auth.recoveryTitle") }}</h1>
        <p class="text-body-sm text-(--color-text-muted)">{{ $t("auth.recoveryHint") }}</p>
      </div>
      <form class="flex flex-col gap-4" @submit.prevent="submit">
        <AppFormField :label="$t('auth.newPassword')" required>
          <AppInput v-model="form.password" type="password" autocomplete="new-password" minlength="6" required />
        </AppFormField>
        <AppFormField :label="$t('auth.confirmPassword')" required>
          <AppInput v-model="form.confirm" type="password" autocomplete="new-password" minlength="6" required />
        </AppFormField>
        <p v-if="error" role="alert" class="text-body-sm text-(--color-status-danger-text)">{{ error }}</p>
        <AppButton type="submit" full-width :loading="loading">{{ $t("auth.recoverySubmit") }}</AppButton>
      </form>
    </AppCard>
  </main>
</template>
