import { createApp, reactive, readonly } from "vue";
import "./style.css";
import App from "./App.vue";
import pinia from "./stores/index";
import i18n from "./locales";
import router from "./router";
import "element-plus/dist/index.css"; // ① 基础样式（已按需可省）
const app = createApp(App);
const eventBus = readonly(reactive({}));
app.provide("eventBus", eventBus);
app.use(pinia); // ← 挂载 Pinia
app.use(router); // ① 挂载路由
app.use(i18n); // ② 挂载 i18n

app
  .mount("#app")
  .$nextTick(() => postMessage({ payload: "removeLoading" }, "*"));
