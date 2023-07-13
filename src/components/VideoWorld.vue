<script setup lang="ts">
import { ref, onMounted } from 'vue'

const props = defineProps<{ msg: string, duration: number }>()
const video = ref()
const emit = defineEmits(['callback'])
const handleBack = () => {
  if (props.duration)
    emit('callback', 1)
  else video.value.play()
}
onMounted(() => {
  setTimeout(() => {
    console.log(video.value)
    video.value.play();
  }, 3000)
})
</script>

<template>
  <video ref="video" :src="msg" @click="handleBack" @ended="handleBack" controls></video>
</template>

<style scoped>
video {
  width: 100%;
  height: 100%;
  object-fit: fill;
}
</style>
