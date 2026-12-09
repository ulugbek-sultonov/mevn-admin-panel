import { readonly, ref, watch } from "vue";

export type ThemeMode = "light" | "dark";
export type AccentPreset = "orange" | "blue" | "violet" | "emerald" | "rose" | "cyan";
export type RadiusPreset = "none" | "sm" | "md" | "lg";
export type FontSizePreset = "sm" | "md" | "lg";

export interface ThemeSettings {
  theme: ThemeMode;
  accent: AccentPreset;
  radius: RadiusPreset;
  fontSize: FontSizePreset;
}

/** Figma defaults: tokens.css already renders these, so they need no attribute. */
export const DEFAULT_THEME: ThemeSettings = {
  theme: "light",
  accent: "orange",
  radius: "md",
  fontSize: "md",
};

/** Keep in sync with the inline script in index.html (applies settings before first paint). */
export const THEME_STORAGE_KEY = "ui-theme";

const KEYS = Object.keys(DEFAULT_THEME) as (keyof ThemeSettings)[];

function readStored(): ThemeSettings {
  try {
    return { ...DEFAULT_THEME, ...JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) ?? "{}") };
  } catch {
    return { ...DEFAULT_THEME };
  }
}

// Module-level state: every caller (ThemeToggle, a customizer drawer) shares one source of truth,
// and the watcher lives as long as the app rather than the first component that used it.
const settings = ref<ThemeSettings>(readStored());

watch(settings, (value) => {
  const dataset = document.documentElement.dataset;
  const changed: Partial<Record<keyof ThemeSettings, string>> = {};
  for (const key of KEYS) {
    if (value[key] === DEFAULT_THEME[key]) {
      delete dataset[key];
    } else {
      dataset[key] = value[key];
      changed[key] = value[key];
    }
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(changed));
  } catch {
    // Storage blocked (private mode): the theme still applies for this session.
  }
});

/**
 * Theme settings persisted in localStorage and applied as `data-*` attributes on `<html>`
 * (`data-theme`, `data-accent`, `data-radius`, `data-font-size`); `themes.css` reacts to them.
 * Only non-default values are written, so the default theme is exactly the Figma tokens.
 */
export function useThemeSettings() {
  return {
    settings: readonly(settings),
    update: (patch: Partial<ThemeSettings>) => {
      settings.value = { ...settings.value, ...patch };
    },
    reset: () => {
      settings.value = { ...DEFAULT_THEME };
    },
  };
}
