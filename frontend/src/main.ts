import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import { router } from "@/app/config/router";
import i18n from "@/app/config/i18n";
import "@/app/styles/main.css";

createApp(App).use(createPinia()).use(i18n).use(router).mount("#app");
