// Figma system icons (src/assets/icons/*.svg). Add a name here when you add a file there.
export const ICON_NAMES = [
  "alert",
  "arrow-down-right",
  "arrow-up-right",
  "bell",
  "calendar",
  "chart",
  "check",
  /** 12px check drawn at its own size (stroke stays 1.75px). */
  "check-sm",
  "chevron-down",
  "chevron-left",
  "chevron-right",
  "chevron-up",
  "dash",
  "download",
  "eye",
  "file",
  "filter",
  "heart",
  "image",
  "info",
  "moon",
  "paperclip",
  "pencil",
  "plus",
  "printer",
  "refresh",
  "search",
  "settings",
  "shield",
  "spinner",
  "sun",
  "ticket",
  "trash",
  "upload",
  "user",
  "x",
] as const;

export type IconName = (typeof ICON_NAMES)[number];

const files = import.meta.glob<string>("@/assets/icons/*.svg", { eager: true, query: "?url", import: "default" });

/** URL of an icon's SVG file. */
export const iconUrl = (name: IconName): string => files[`/src/assets/icons/${name}.svg`];
