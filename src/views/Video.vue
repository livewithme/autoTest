<template>
  <div class="video-thumbnail-generator">
    <input type="file" accept="video/*" @change="onFileChange" />
    <video ref="video" :src="url" controls width="600"></video>

    <!-- 自定义进度条 -->
    <div class="scrubber" @mousemove="onScrub" @mouseleave="hideThumb">
      <div class="progress-bar">
        <canvas ref="canvas" width="800" height="6"></canvas>
      </div>
      <div class="thumb" :style="{ left: scrubLeft + 'px' }" v-show="showThumb">
        <img :src="currentThumb" v-if="currentThumb" />
        <div class="time-display">{{ currentTime }}</div>
      </div>
    </div>

    <div v-if="loading" class="loading">生成缩略图中...</div>
    <div v-else-if="thumbs.length > 0" class="thumbnails-preview">
      <h3>生成的缩略图 ({{ thumbs.length }} 张)</h3>
      <div class="thumbnails-grid">
        <div v-for="(thumb, index) in thumbs" :key="index" class="thumb-item">
          <img :src="thumb" />
          <span>{{ index + 1 }}s</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";

// FFmpeg 实例和配置
const ffmpeg = new FFmpeg();
const coreURL = new URL("@ffmpeg/core/ffmpeg-core.js", import.meta.url).href;
const wasmURL = new URL("@ffmpeg/core/ffmpeg-core.wasm", import.meta.url).href;
console.log("FFmpeg coreURL:", coreURL);
console.log("FFmpeg wasmURL:", wasmURL);
// Refs
const video = ref<HTMLVideoElement>();
const canvas = ref<HTMLCanvasElement>();
const url = ref("");
const thumbs = ref<string[]>([]);
const currentThumb = ref("");
const scrubLeft = ref(0);
const showThumb = ref(false);
const currentTime = ref("0:00");
const loading = ref(false);
const videoDuration = ref(0);

// 初始化 FFmpeg
onMounted(async () => {
  try {
    await ffmpeg.load({
      coreURL,
      wasmURL,
    });
    console.log("✅ FFmpeg 加载完成");
  } catch (error) {
    console.error("❌ FFmpeg 加载失败:", error);
  }
});

// 文件选择处理
async function onFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;

  // 重置状态
  thumbs.value = [];
  loading.value = true;
  url.value = URL.createObjectURL(file);

  // 等待视频元数据加载
  if (video.value) {
    video.value.onloadedmetadata = async () => {
      videoDuration.value = video.value?.duration || 0;
      await generateThumbnails(file);
    };
  }
}

// 生成缩略图
async function generateThumbnails(file: File) {
  if (!ffmpeg.loaded) {
    console.error("FFmpeg 未加载");
    return;
  }

  try {
    // 1. 写入视频
    await ffmpeg.writeFile("input.mp4", await fetchFile(file));

    // 2. 计算要抽的帧数（每秒 1 帧，最多 10 秒）
    const totalSeconds = Math.min(Math.floor(videoDuration.value), 10);
    console.log(`单帧输出 ${totalSeconds} 张缩略图`);

    // 3. 单帧输出（去掉 tile，一张图一帧）
    await ffmpeg.exec([
      "-i",
      "input.mp4",
      "-t",
      totalSeconds.toString(), // 只处理前 N 秒
      "-vf",
      "fps=1,scale=160:90", // 每秒 1 帧，单张保存
      "-f",
      "image2",
      "thumb%02d.jpg", // 生成 thumb01.jpg, thumb02.jpg ...
    ]);

    // 4. 读取单帧文件
    const files = await ffmpeg.listDir("/");
    const jpgFiles = files
      .filter((f: any) => f.name.startsWith("thumb") && f.name.endsWith(".jpg"))
      .sort((a: any, b: any) => a.name.localeCompare(b.name));

    thumbs.value = []; // 清空旧图
    for (const f of jpgFiles) {
      const data = await ffmpeg.readFile(f.name);
      const blob = new Blob([data], { type: "image/jpeg" });
      thumbs.value.push(URL.createObjectURL(blob));
      await ffmpeg.deleteFile(f.name); // 立即清理，省内存
    }

    console.log(`✅ 单帧完成，共 ${thumbs.value.length} 张`);
    drawProgressBar(); // 重新画刻度
  } catch (error) {
    console.error("单帧输出失败:", error);
  } finally {
    loading.value = false;
  }
}

// 绘制进度条
function drawProgressBar() {
  if (!canvas.value) return;

  const ctx = canvas.value.getContext("2d");
  if (!ctx) return;

  const width = canvas.value.width;
  const height = canvas.value.height;

  // 清除画布
  ctx.clearRect(0, 0, width, height);

  // 绘制背景
  ctx.fillStyle = "#444";
  ctx.fillRect(0, 0, width, height);

  // 绘制进度条
  ctx.fillStyle = "#007bff";
  ctx.fillRect(0, 0, width, height);

  // 绘制缩略图位置标记
  if (thumbs.value.length > 0) {
    const segmentWidth = width / thumbs.value.length;
    ctx.fillStyle = "#fff";

    for (let i = 0; i < thumbs.value.length; i++) {
      const x = i * segmentWidth;
      ctx.fillRect(x, 0, 2, height);
    }
  }
}

// 鼠标悬停预览
function onScrub(e: MouseEvent) {
  if (!canvas.value || thumbs.value.length === 0) return;

  const rect = canvas.value.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const percent = Math.max(0, Math.min(1, x / rect.width));

  // 计算对应的缩略图索引
  const index = Math.floor(percent * thumbs.value.length);
  if (index >= 0 && index < thumbs.value.length) {
    currentThumb.value = thumbs.value[index];
    scrubLeft.value = x - 80; // 居中显示
    currentTime.value = `${index + 1}:00`;
    showThumb.value = true;
  }
}

// 隐藏缩略图预览
function hideThumb() {
  showThumb.value = false;
}
</script>

<style scoped>
.video-thumbnail-generator {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

input[type="file"] {
  margin-bottom: 20px;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

video {
  display: block;
  margin-bottom: 20px;
  border-radius: 8px;
}

.scrubber {
  position: relative;
  width: 800px;
  height: 60px;
  margin-bottom: 20px;
}

.progress-bar {
  position: absolute;
  top: 27px;
  left: 0;
  right: 0;
  height: 6px;
  background: #eee;
  border-radius: 3px;
  overflow: hidden;
}

.thumb {
  position: absolute;
  top: -110px;
  width: 160px;
  height: 90px;
  pointer-events: none;
  z-index: 10;
  background: white;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.thumb img {
  width: 100%;
  height: 100%;
  border-radius: 4px 4px 0 0;
}

.time-display {
  padding: 4px;
  text-align: center;
  font-size: 12px;
  color: #333;
  background: #f5f5f5;
  border-radius: 0 0 4px 4px;
}

.loading {
  padding: 20px;
  text-align: center;
  color: #666;
}

.thumbnails-preview {
  margin-top: 30px;
}

.thumbnails-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 10px;
  margin-top: 10px;
}

.thumb-item {
  text-align: center;
}

.thumb-item img {
  width: 160px;
  height: 90px;
  border-radius: 4px;
  border: 2px solid #ddd;
}

.thumb-item span {
  display: block;
  margin-top: 5px;
  font-size: 12px;
  color: #666;
}
</style>
