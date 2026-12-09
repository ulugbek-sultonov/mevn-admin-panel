<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { useAuth } from "@/app/config/store/auth";
import { AuthService } from "@/services/auth.service";
import { errorMessage } from "@/services/api.service";
import { AppAlert, AppButton, AppCard, AppFormField, AppInput, AppLogo } from "@/components/ui";

type Mode = "login" | "forgot";

const auth = useAuth();
const route = useRoute();
const router = useRouter();
const { t } = useI18n();

const mode = ref<Mode>("login");
const form = reactive({ email: "", password: "" });
const loading = ref(false);
const error = ref("");
const sent = ref(false);

const title = computed(() => t(`auth.${mode.value}Title`));

// Public demo (portfolio deploy): the server hands out its demo account; elsewhere it's a 404.
const demo = ref<{ email: string; password: string } | null>(null);
onMounted(() => {
  AuthService.DemoAccount()
    .then(({ data }) => (demo.value = data))
    .catch(() => {});
});

function signInAsDemo() {
  if (!demo.value) return;
  Object.assign(form, demo.value);
  submit();
}

function switchMode(next: Mode) {
  mode.value = next;
  error.value = "";
  sent.value = false;
}

async function submit() {
  loading.value = true;
  error.value = "";
  try {
    if (mode.value === "forgot") {
      await AuthService.ForgotPassword(form.email);
      sent.value = true;
      return;
    }
    await auth.login(form.email, form.password);
    const redirect = route.query.redirect;
    router.replace(typeof redirect === "string" && redirect.startsWith("/") ? redirect : "/");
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
        <h1 class="text-heading-panel text-(--color-text-primary)">{{ title }}</h1>
        <p class="text-body-sm text-(--color-text-muted)">{{ $t(`auth.${mode}Hint`) }}</p>
      </div>

      <p v-if="sent" role="status" class="rounded-lg bg-(--color-status-success-soft) p-3 text-body-sm text-(--color-status-success-text)">
        {{ $t("auth.resetSent", { email: form.email }) }}
      </p>

      <div v-if="demo && mode === 'login' && !sent" class="flex flex-col gap-3">
        <AppAlert tone="info" size="sm" :dismissible="false" :title="$t('auth.demoTitle')" :description="$t('auth.demoHint', demo)" />
        <AppButton variant="secondary" full-width :loading @click="signInAsDemo">{{ $t("auth.demoSignIn") }}</AppButton>
      </div>

      <form v-if="!sent" class="flex flex-col gap-4" @submit.prevent="submit">
        <AppFormField :label="$t('auth.email')" required>
          <AppInput v-model="form.email" name="email" type="email" autocomplete="username" required />
        </AppFormField>
        <AppFormField v-if="mode !== 'forgot'" :label="$t('auth.password')" required>
          <AppInput
            v-model="form.password"
            name="password"
            type="password"
            autocomplete="current-password"
            minlength="6"
            required
          />
          <template v-if="mode === 'login'" #label-extra>
            <button type="button" class="text-body-sm-medium text-(--color-accent-text) hover:underline" @click="switchMode('forgot')">
              {{ $t("auth.forgotLink") }}
            </button>
          </template>
        </AppFormField>

        <p v-if="error" role="alert" class="text-body-sm text-(--color-status-danger-text)">{{ error }}</p>

        <AppButton type="submit" full-width :loading="loading">{{ $t(`auth.${mode}Submit`) }}</AppButton>
      </form>

      <p v-if="mode === 'forgot'" class="text-center text-body-sm text-(--color-text-muted)">
        <button type="button" class="font-medium text-(--color-accent-text) hover:underline" @click="switchMode('login')">
          {{ $t("auth.backToLogin") }}
        </button>
      </p>
    </AppCard>
  </main>
</template>
