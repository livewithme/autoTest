<script setup lang="ts">
import { ref, onMounted, inject } from 'vue'

const props = defineProps<{ msg: string, duration: number }>()
const video = ref()
const test2Parent = inject<() => void>('test2Parent')
const emit = defineEmits(['callback'])
const handleBack = () => {
  try {
    if (props.duration)
      emit('callback', 1)
    else video.value.play()
  } catch (error) {
    console.log(error)
  }
  test2Parent?.()
}
onMounted(() => {
  setTimeout(() => {
    try {
      console.log(video.value)
      video.value.play();
    } catch (error) {
      console.log(error)
    }
  }, 3000)
})
</script>

<template>
  <video ref="video" :src="msg" @ended="handleBack" controls autoplay></video>
</template>

<style scoped>
video {
  width: 100%;
  height: 100%;
  object-fit: fill;
}
</style>
