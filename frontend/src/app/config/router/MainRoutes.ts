import type { RouteRecordRaw } from "vue-router";
import { DashboardRoutes } from "@/views/dashboard/Routes";

/** Pages inside the sidebar layout. A new module adds its `Routes.ts` here and its item to `menu.ts`. */
const MainRoutes: RouteRecordRaw = {
  path: "/",
  component: () => import("@/app/config/layouts/FullLayout.vue"),
  children: [...DashboardRoutes],
};

export default MainRoutes;
