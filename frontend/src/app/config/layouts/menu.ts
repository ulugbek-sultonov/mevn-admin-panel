import type { SidebarSection } from "@/components/widgets/sidebar";

/** Sidebar sections. Labels are i18n keys; FullLayout translates them. A new module adds its item here. */
export const MENU: SidebarSection[] = [
  {
    id: "main",
    label: "menu.main",
    icon: "chart",
    groups: [
      {
        items: [
          { id: "dashboard", label: "menu.dashboard", to: { name: "Dashboard" } },
          { id: "products", label: "menu.products", to: { name: "Products" } },
          { id: "categories", label: "menu.categories", to: { name: "Categories" } },
          { id: "images", label: "menu.images", to: { name: "Images" } },
        ],
      },
    ],
  },
];
