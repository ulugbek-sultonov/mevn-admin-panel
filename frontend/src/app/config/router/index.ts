import { createRouter, createWebHistory } from "vue-router";
import i18n from "@/app/config/i18n";
import { useAuth } from "@/app/config/store/auth";
import { AuthRoutes } from "@/views/auth/Routes";
import MainRoutes from "./MainRoutes";

declare module "vue-router" {
  interface RouteMeta {
    /** Opens without a session (login, password recovery, 404). */
    public?: boolean;
    /** i18n key of the page title. */
    title?: string;
  }
}

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    ...AuthRoutes,
    MainRoutes,
    { path: "/:pathMatch(.*)*", component: () => import("@/views/Error.vue"), meta: { public: true, title: "errors.notFound" } },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuth();
  await auth.restore();
  if (to.meta.public) return to.name === "Auth" && auth.isAuth ? "/" : true;
  return auth.isAuth || { name: "Auth", query: { redirect: to.fullPath } };
});

router.afterEach((to) => {
  const appName = i18n.global.t("app.name");
  document.title = to.meta.title ? `${i18n.global.t(to.meta.title)} | ${appName}` : appName;
});
