<script setup lang="ts">
import { ref, onMounted } from 'vue';
import VideoWorld from './components/VideoWorld.vue';
import ImageWorld from './components/ImageWorld.vue';
import UrlWorld from './components/UrlWorld.vue';
import logo from "./assets/logo.svg"
const target = ref<any>()
const loading = ref(true)
const duration = ref(24)
const callback = (n: number) => {
  console.log("=======>", n)
  target.value = list.value[n];
}
onMounted(() => {
  setTimeout(() => {
    target.value = list.value[2];
    loading.value = false;
  }, 3000)

})

const list = ref([{
  link: 'https://prod-streaming-video-msn-com.akamaized.net/a8c412fa-f696-4ff2-9c76-e8ed9cdffe0f/604a87fc-e7bc-463e-8d56-cde7e661d690.mp4',
  type: 0
}, {
  link: 'https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcgc.img',
  type: 1
}, {
  link: 'http://10.37.127.38:10315/',
  type: 2
}])
</script>

<template>
  <div class="content">
    <img v-if="loading" class="logo" :src="logo" />
    <VideoWorld v-if="target && target.type === 0" :msg="target.link" :duration="duration" @callback="callback" />
    <ImageWorld v-if="target && target.type === 1" :msg="target.link" :duration="duration" @callback="callback" />
    <UrlWorld v-if="target && target.type === 2" :msg="target.link" :duration="duration" @callback="callback" />
  </div>
</template>

<style scoped>
.content {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.logo {
  height: 6em;
  will-change: filter;
  transition: filter 300ms;
  font-size: 80px;
  position: absolute;
  width: 100%;
  height: 100%;
  left: 0;
  top: 0;
  object-fit: cover;
}

.logo:hover {
  filter: drop-shadow(0 0 2em #646cffaa);
}

.logo.vue:hover {
  filter: drop-shadow(0 0 2em #42b883aa);
}
</style>
