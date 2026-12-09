<script setup lang="ts">
import { useAuth } from "@/app/config/store/auth";
import { AppCard } from "@/components/ui";

const auth = useAuth();
</script>

<!-- ponytail: statistics cards come with the products/categories/images modules -->
<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-1">
      <h1 class="text-heading-page text-(--color-text-primary)">{{ $t("menu.dashboard") }}</h1>
      <p class="text-body text-(--color-text-muted)">{{ $t("dashboard.welcome", { name: auth.user?.userName ?? "" }) }}</p>
    </div>
    <AppCard>
      <p class="text-body text-(--color-text-secondary)">{{ $t("dashboard.empty") }}</p>
    </AppCard>
  </div>
</template>
