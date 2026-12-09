import type { RouteRecordRaw } from "vue-router";

export const CategoriesRoutes: RouteRecordRaw[] = [
  { path: "categories", name: "Categories", component: () => import("./index.vue"), meta: { title: "menu.categories" } },
];
