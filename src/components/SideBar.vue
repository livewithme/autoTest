<template>
  <div :class="$props.class" class="flex flex-col center">
    <div class="icon-[mdi--home-outline]"></div>
    <div v-for="menu in menus">
      <router-link :to="menu.path">
        <Icon :name="menu.meta.icon" />
        <div>{{ menu.meta.title }}</div>
      </router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { useRouter } from "vue-router";
import { useAppStore } from "@/stores/user";
defineProps<{
  class?: HTMLAttributes["class"];
}>();
const appStore = useAppStore();
const menus = useRouter().options.routes; // 去掉根重定向壳
console.log(menus);
</script>
