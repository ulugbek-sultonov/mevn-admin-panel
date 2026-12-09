import type { RouteRecordRaw } from "vue-router";

export const DashboardRoutes: RouteRecordRaw[] = [
  { path: "", name: "Dashboard", component: () => import("./index.vue"), meta: { title: "menu.dashboard" } },
];
