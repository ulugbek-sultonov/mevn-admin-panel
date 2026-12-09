import type { RouteRecordRaw } from "vue-router";

export const AuthRoutes: RouteRecordRaw[] = [
  { path: "/auth", name: "Auth", component: () => import("./index.vue"), meta: { public: true, title: "auth.login" } },
  {
    path: "/recovery-account/:token",
    name: "RecoveryAccount",
    component: () => import("./recovery.vue"),
    meta: { public: true, title: "auth.recoveryTitle" },
  },
];
