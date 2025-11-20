import { defineStore } from "pinia";
export const useAppStore = defineStore("app", () => {
  // state
  const version = ref("1.0.0");
  const collapsed = ref(false);

  // 如需 computed 可写:
  // const doubleVersion = computed(() => version.value + '-' + version.value)

  return { version, collapsed };
});
