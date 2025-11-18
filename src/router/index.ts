import { createRouter, createWebHashHistory, RouteRecordRaw } from "vue-router";

const routes: RouteRecordRaw[] = [
  { path: "/", name: "Home", component: () => import("@/views/Home.vue") },
  {
    path: "/png",
    name: "Demo",
    component: () => import("@/views/Png.vue"),
  },
  {
    path: "/video",
    name: "welcome",
    component: () => import("@/views/welcome.vue"),
  },
  {
    path: "/about",
    name: "About",
    component: () => import("@/views/About.vue"),
  },
];

export default createRouter({
  history: createWebHashHistory(), // Electron 推荐 hash 模式
  routes,
});
