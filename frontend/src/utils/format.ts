import i18n from "@/app/config/i18n";

// Uzbek is written like Russian here: 09.12.2026, 14:05 and 1 234 567,5. Chromium's ICU has no
// full Uzbek patterns (it prints "2026 M12 9"), so uz borrows the ru-RU formats.
const INTL_LOCALE: Record<string, string> = { uz: "ru-RU", ru: "ru-RU", en: "en-GB" };
const intlLocale = () => INTL_LOCALE[i18n.global.locale.value] ?? "ru-RU";

/** "09.12.2026, 14:05" in the current UI language. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat(intlLocale(), { dateStyle: "short", timeStyle: "short" }).format(new Date(iso));
}

/** "1 234 567,5" (uz, ru) or "1,234,567.5" (en). No currency: the shop's currency isn't fixed yet. */
export function formatNumber(value: number | null | undefined): string {
  return value == null ? "" : new Intl.NumberFormat(intlLocale(), { maximumFractionDigits: 2 }).format(value);
}
