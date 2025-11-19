<template>
  <h1>视频裁剪 Demo</h1>

  <!-- 1. 选文件 -->
  <input type="file" accept="video/*" @change="onFileChange" />

  <!-- 2. 预览区 -->
  <video
    ref="video"
    controls
    :src="videoUrl"
    style="width: 100%; max-width: 600px"
    @loadedmetadata="onMeta"
  ></video>

  <!-- 3. 选片段 -->
  <div v-if="duration > 0" style="margin-top: 12px">
    <label
      >开始：<input type="range" v-model.number="start" :max="end" step="0.1"
    /></label>
    <span>{{ start.toFixed(1) }}s</span>
    <br />
    <label
      >结束：<input
        type="range"
        v-model.number="end"
        :min="start"
        :max="duration"
        step="0.1"
    /></label>
    <span>{{ end.toFixed(1) }}s</span>
    <br />
    <button @click="clip">裁剪并下载（模拟）</button>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

const video = ref<HTMLVideoElement>();
const videoUrl = ref<string>(); // blob URL 用于预览
const duration = ref(0); // 总时长
const start = ref(0); // 选取起点
const end = ref(0); // 选取终点

// 1. 文件选择
function onFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  // 释放旧 URL
  if (videoUrl.value) URL.revokeObjectURL(videoUrl.value);
  videoUrl.value = URL.createObjectURL(file);
}

// 2. 视频元数据加载完
function onMeta() {
  const el = video.value!;
  duration.value = el.duration;
  end.value = el.duration;
}

// 3. 裁剪（前端仅演示：把选中时间段打印并生成一个新 Blob）
function clip() {
  const el = video.value!;
  const selStart = start.value;
  const selEnd = end.value;
  console.log(`裁剪区间：${selStart.toFixed(1)}s → ${selEnd.toFixed(1)}s`);

  // 真实裁剪需要：
  // - 把文件 + 起止时间发到后端用 FFmpeg
  // - 或在前端用 @ffmpeg/ffmpeg  wasm 版本
  // 这里仅模拟：新建一个空 Blob 并下载
  const fakeBlob = new Blob([""], { type: "video/mp4" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(fakeBlob);
  link.download = `clip_${selStart.toFixed(0)}_${selEnd.toFixed(0)}.mp4`;
  link.click();
}
</script>
