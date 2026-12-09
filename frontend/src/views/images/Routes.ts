import type { RouteRecordRaw } from "vue-router";

export const ImagesRoutes: RouteRecordRaw[] = [
  { path: "images", name: "Images", component: () => import("./index.vue"), meta: { title: "menu.images" } },
];
