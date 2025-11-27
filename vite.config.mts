import { defineConfig } from "vite";
import electron from "vite-plugin-electron";
import renderer from "vite-plugin-electron-renderer";
import AutoImport from "unplugin-auto-import/vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import Components from "unplugin-vue-components/vite";
import Icons from "unplugin-icons/vite";
import IconsResolver from "unplugin-icons/resolver";
import { fileURLToPath, URL } from "node:url";
// Element Plus
import ElementPlus from "unplugin-element-plus/vite"; // 仅自动引入样式

export default defineConfig(({ command, mode }) => {
  return {
    define: {
      "import.meta.env.VITE_API_BASE": '"http://10.23.10.196:8217"',
    },
    optimizeDeps: {
      exclude: ['mqtt', 'mqtt-packet', 'bl', 'readable-stream', 'buffer', 'events', 'process', 'stream']
    },
    ssr: {
      external: ['mqtt']
    },
    build: {
      rollupOptions: {
        external: ['mqtt', 'mqtt-packet', 'bl', 'readable-stream', 'buffer', 'events', 'process', 'stream']
      }
    },
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    plugins: [
      vue(),
      AutoImport({
        imports: ["vue", "vue-router", "pinia", "vue-i18n"],
        resolvers: [IconsResolver({ prefix: "i" })],
        dts: "src/types/auto-imports.d.ts", // 生成 TS 声明
      }),

      /* ② 自动注册 src/components 下所有 Vue 组件 */
      Components({
        resolvers: [
          IconsResolver({
            // ← 把 "i-mdi-home" 自动解析成 SVG 组件
            prefix: "i", // 组件名前缀
            extension: "svg",
          }),
        ],
        dts: "src/types/components.d.ts", // 生成 TS 声明
      }),
      Icons({ compiler: "vue3", autoInstall: true }), // ← 让 unplugin-icons 处理 SVG
      ElementPlus({ useSource: true }), // ④ 样式按需
      tailwindcss(),
      electron([
        {
          entry: "electron/main.ts",
        },
        {
          entry: "electron/preload.ts",
          onstart(options) {
            options.reload();
          },
        },
      ]),
      renderer(),
    ],
    server: {
      proxy: {
        "/api": {
          target: "http://10.23.10.196:8217",
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ""),
        },
      },
    },
  };
});
