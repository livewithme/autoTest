import { defineConfig } from "vite";
import electron from "vite-plugin-electron";
import renderer from "vite-plugin-electron-renderer";
import AutoImport from "unplugin-auto-import/vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import Icons from "unplugin-icons/vite";
import IconsResolver from "unplugin-icons/resolver";
import Components from "unplugin-vue-components/vite";
import UnoCSS from "unocss/vite";
import { fileURLToPath, URL } from "node:url";
console.log("🔌 icons plugin:", Icons); // 应该打印函数
console.log("🔌 auto-import plugin:", AutoImport); // 应该打印函数
// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  console.log("command======>", command); // serve
  console.log("mode======>", mode); // development or productive
  console.log("process======>", process.env);
  // 环境变量配置
  return {
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    plugins: [
      UnoCSS(),
      Icons({
        autoInstall: true,
        compiler: "vue3",
      }),
      // Auto-register Vue components (including icon components from unplugin-icons)
      Components({
        resolvers: [
          IconsResolver({ prefix: "i", enabledCollections: ["heroicons"] }),
        ],
      }),
      AutoImport({
        resolvers: [
          IconsResolver({ prefix: false, enabledCollections: ["heroicons"] }),
        ],
        dts: true, // 生成 types/auto-imports.d.ts
      }),
      vue(),
      tailwindcss(),
      electron([
        {
          // Main-Process entry file of the Electron App.
          entry: "electron/main.ts",
        },
        {
          entry: "electron/preload.ts",
          onstart(options) {
            // Notify the Renderer-Process to reload the page when the Preload-Scripts build is complete,
            // instead of restarting the entire Electron App.
            options.reload();
          },
        },
      ]),
      renderer(),
    ],
  };
});
