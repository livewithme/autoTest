import { createI18n } from "vue-i18n";
import zh from "./zh-CN";
import en from "./en-US";

const messages = {
  "zh-CN": zh,
  "en-US": en,
};

export default createI18n({
  legacy: false, // 使用 Composition API 模式
  locale: localStorage.getItem("lang") || "zh-CN",
  fallbackLocale: "en-US",
  messages,
});
