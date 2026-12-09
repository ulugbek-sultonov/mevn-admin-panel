import type { RouteRecordRaw } from "vue-router";

export const ProductsRoutes: RouteRecordRaw[] = [
  { path: "products", name: "Products", component: () => import("./index.vue"), meta: { title: "menu.products" } },
  { path: "products/new", name: "ProductCreate", component: () => import("./edit.vue"), meta: { title: "products.add", permission: "products.write" } },
  { path: "products/:id", name: "ProductEdit", component: () => import("./edit.vue"), meta: { title: "products.editTitle", permission: "products.write" } },
];
