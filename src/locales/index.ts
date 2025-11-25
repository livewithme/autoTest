import { createI18n } from "vue-i18n";
import zh from "./zh-cn.json";
import en from "./en-us.json";
import zhCn from "element-plus/dist/locale/zh-cn.mjs";
import ene from "element-plus/dist/locale/en.mjs";
const messages = {
  "zh-cn": {
    ...zh,
    ...zhCn,
  },
  "en-us": { ...en, ...ene },
};

export default createI18n({
  legacy: false, // 使用 Composition API 模式
  locale: localStorage.getItem("lang") || "zh-cn",
  fallbackLocale: "en-us",
  messages,
});
