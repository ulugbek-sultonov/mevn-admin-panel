import { createI18n } from "vue-i18n";
import uz from "./locales/uz";
import ru from "./locales/ru";
import en from "./locales/en";

export const LOCALES = ["uz", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];

const saved = localStorage.getItem("lang") as Locale | null;

const i18n = createI18n({
  legacy: false,
  locale: saved && LOCALES.includes(saved) ? saved : "uz",
  fallbackLocale: "uz",
  messages: { uz, ru, en },
});

export function setLocale(locale: Locale) {
  i18n.global.locale.value = locale;
  localStorage.setItem("lang", locale);
  document.documentElement.lang = locale;
}

export default i18n;
