<!-- src/App.vue -->
<template>
  <!-- 最外层用 Tailwind 随便排个版 -->
  <div
    class="h-screen bg-gray-50 text-gray-800 overflow-hidden flex flex-row relative"
  >
    <!-- <SideBar class="w-20 h-full bg-red shadow-lg bg-white" /> -->
    <!-- 页面主体 -->
    <main class="flex-1 relative">
      <router-view />
    </main>

    <Dock class="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-99">
      <router-link to="/">
        <DockIcon>
          <span class="icon-[mdi--home-outline] size-full" />
        </DockIcon>
      </router-link>
      <DockSeparator />
      <router-link to="/png">
        <DockIcon>
          <span class="icon-[teenyicons--png-solid] size-full" />
        </DockIcon>
      </router-link>
      <router-link to="/video">
        <DockIcon>
          <span
            class="icon-[material-symbols--video-library-rounded] size-full"
          />
        </DockIcon>
      </router-link>
      <router-link to="/about">
        <DockIcon>
          <span class="icon-[material-symbols--settings] size-full" />
        </DockIcon>
      </router-link>
    </Dock>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useAppStore } from "@/stores/user";
import SideBar from "@/components/SideBar.vue";

/* ====== i18n ====== */
const { locale } = useI18n();
function toggleLang() {
  locale.value = locale.value === "zh-CN" ? "en-US" : "zh-CN";
  localStorage.setItem("lang", locale.value);
}

/* ====== Pinia ====== */
const app = useAppStore();
</script>
