import { createApp, reactive, readonly } from "vue";
import "./style.css";
import App from "./App.vue";
import pinia from "./stores/index";
import i18n from "./locales";
import router from "./router";
import ElementPlus from "element-plus";
import VueCropper from "vue-cropper";
import "element-plus/dist/index.css"; // ① 基础样式（已按需可省）
import "vue-cropper/dist/index.css";
// VueFlow 官方样式（节点/连线/背景）
import "@vue-flow/core/dist/style.css";
import "@vue-flow/core/dist/theme-default.css";
import "@vue-flow/controls/dist/style.css"; // Controls 按钮样式

const app = createApp(App);
const eventBus = readonly(reactive({}));
app.provide("eventBus", eventBus);
app.use(ElementPlus); // ③ 挂载 Element Plus
app.use(VueCropper); // 注册图片裁剪组件
app.use(pinia); // ← 挂载 Pinia
app.use(router); // ① 挂载路由
app.use(i18n); // ② 挂载 i18n

app
  .mount("#app")
  .$nextTick(() => postMessage({ payload: "removeLoading" }, "*"));
