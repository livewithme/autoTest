<!-- src/App.vue -->
<template>
  <!-- 最外层用 Tailwind 随便排个版 -->
  <div class="min-h-screen bg-gray-50 text-gray-800">
    <!-- 顶部栏 -->
    <header class="shadow flex items-center justify-between px-6 py-4 bg-white">
      <div class="flex items-center space-x-4">
        <span class="icon-[mdi--home] w-6 h-6 text-blue-500" />
        <span class="font-semibold">{{ $t("hello") }}</span>
      </div>

      <div class="flex items-center space-x-3">
        <!-- 语言切换 -->
        <el-button size="small" @click="toggleLang">
          {{ locale === "zh-CN" ? "English" : "中文" }}
        </el-button>

        <!-- Pinia 里的计数器 -->
        <el-button type="primary" size="small">
          Count: {{ app.version }}
        </el-button>
      </div>
    </header>

    <!-- 路由导航 -->
    <nav class="p-4 space-x-2">
      <router-link to="/" class="el-button el-button--default"
        >Home</router-link
      >
      <router-link to="/about" class="el-button el-button--default"
        >About</router-link
      >
    </nav>

    <!-- 页面主体 -->
    <main class="p-6">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useAppStore } from "@/stores/user";

/* ====== i18n ====== */
const { locale } = useI18n();
function toggleLang() {
  locale.value = locale.value === "zh-CN" ? "en-US" : "zh-CN";
  localStorage.setItem("lang", locale.value);
}

/* ====== Pinia ====== */
const app = useAppStore();
</script>
