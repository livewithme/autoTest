<script setup lang="ts">
import { onMounted } from 'vue';
import img from '../assets/vue.svg'
const props = defineProps<{ msg: string, duration: number }>()
const emit = defineEmits(['callback'])
onMounted(() => {
  if (props.duration)
    setTimeout(() => {
      emit('callback', 2)
    }, props.duration * 1000)
})

</script>

<template>
  <img :src="msg" alt="">
</template>

<style scoped>
img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
