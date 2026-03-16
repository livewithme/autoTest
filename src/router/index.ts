import { createRouter, createWebHashHistory, RouteRecordRaw } from "vue-router";
import FlowListView from "@/views/FlowListView.vue";
import FlowEditorView from "@/views/FlowEditorView.vue";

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
    component: () => import("@/views/MultiAutoTest.vue"),
    meta: { title: "自动化测试" },
  },
  {
    path: "/list",
    name: "列表",
    component: () => import("@/views/Home.vue"),
    meta: { title: "列表" },
  },
  {
    path: "/png",
    name: "PNG",
    component: () => import("@/views/Png.vue"),
    meta: { title: "图片" },
  },
  {
    path: "/video",
    name: "welcome",
    component: () => import("@/views/Video.vue"),
    meta: { title: "视频" },
  },
  {
    path: "/setting",
    name: "设置",
    component: () => import("@/views/About.vue"),
    meta: { title: "设置" },
  },
  {
    path: "/flow",
    name: "FlowList",
    component: FlowListView,
  },
  {
    path: "/editor/:id?",
    name: "FlowEditor",
    component: FlowEditorView,
  },
];

export default createRouter({
  history: createWebHashHistory(), // Electron 推荐 hash 模式
  routes,
});
