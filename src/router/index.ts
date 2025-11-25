import { createRouter, createWebHashHistory, RouteRecordRaw } from "vue-router";

const routes: RouteRecordRaw[] = [
  // {
  //   path: "/",
  //   name: "Home",
  //   component: () => import("@/views/MqttPage.vue"),
  //   meta: { title: "Home" },
  // },
  {
    path: "/",
    name: "自动化测试",
    component: () => import("@/views/AutoTest.vue"),
    meta: { title: "自动化测试" },
  },
  // {
  //   path: "/",
  //   name: "Home",
  //   component: () => import("@/views/Home.vue"),
  //   meta: { title: "Home" },
  // },
  // {
  //   path: "/png",
  //   name: "PNG",
  //   component: () => import("@/views/Png.vue"),
  //   meta: { title: "图片" },
  // },
  // {
  //   path: "/video",
  //   name: "welcome",
  //   component: () => import("@/views/Video.vue"),
  //   meta: { title: "视频" },
  // },
  // {
  //   path: "/about",
  //   name: "设置",
  //   component: () => import("@/views/About.vue"),
  //   meta: { title: "设置" },
  // },
];

export default createRouter({
  history: createWebHashHistory(), // Electron 推荐 hash 模式
  routes,
});
