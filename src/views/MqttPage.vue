<template>
  <div class="container"></div>
</template>
<script lang="ts" setup>
import { onMounted } from "vue";

onMounted(() => {
  const result = window.electronAPI.mqtt.connect();
  console.log(result);
});
</script>
