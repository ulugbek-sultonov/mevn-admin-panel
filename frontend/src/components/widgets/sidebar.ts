import type { RouteLocationRaw } from "vue-router";
import type { IconName } from "@/components/ui/icons";

export interface SidebarNavItem {
  id: string;
  label: string;
  count?: number | string;
  /** Router target, rendered as <RouterLink>. The active item follows the current route. */
  to?: RouteLocationRaw;
}

export interface SidebarNavGroup {
  label?: string;
  items: SidebarNavItem[];
}

export interface SidebarSection {
  id: string;
  label: string;
  icon: IconName;
  groups: SidebarNavGroup[];
}

// Dark-panel focus ring: an inset accent outline (the soft `--shadow-focus-ring` is lost on the dark background).
export const NAV_FOCUS_RING =
  "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-accent-default)";
