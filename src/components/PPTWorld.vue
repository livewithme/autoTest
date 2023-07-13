<script setup lang="ts">
import { onMounted } from 'vue';
const props = defineProps<{ msg: string, duration: number }>()

const emit = defineEmits(['callback'])
onMounted(() => {
  if (props.duration)
    setTimeout(() => {
      emit('callback', 0)
    }, props.duration * 1000)
})
</script>

<template>
  <iframe :src="msg" frameborder="0"></iframe>
</template>

<style scoped>
.read-the-docs {
  color: #888;
}

iframe {
  width: 100%;
  height: 100%;
}
</style>
