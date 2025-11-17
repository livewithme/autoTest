<template>
  <div>
    <component :is="iconComponent" :class="className" v-bind="$attrs" />
    <!-- 调试信息 -->
    <div v-if="!iconComponent" style="color: red">
      图标组件未找到: {{ name }}
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  name: {
    type: String,
    required: true,
  },
  className: {
    type: String,
    default: "size-6",
  },
});

const iconComponent = computed(() => {
  console.log("查找图标:", props.name);

  // 转换图标名称格式
  const iconName = props.name
    .replace(":", "-")
    .replace(/_/g, "-")
    .toLowerCase();

  const componentName = `i-${iconName}`;
  console.log("组件名称:", componentName);

  return componentName;
});
</script>
