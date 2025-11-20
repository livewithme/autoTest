<template>
  <div class="absolute w-full h-full overflow-hidden">
    <div class="fixed top-4 right-6 z-999 cursor-pointer flex flex-row gap-2">
      <InteractiveHoverButton
        :class="currentFile ? 'opacity-100' : 'opacity-0'"
        @click="close"
        text="取消"
      />

      <InteractiveHoverButton
        :class="currentFile ? 'opacity-100' : 'opacity-0'"
        text="加入处理队列"
        @click="addToQueue"
      />
    </div>
    <FileUpload
      v-if="!currentFile"
      class="relative w-full h-full rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800"
      upload-text="视频文件上传"
      description-text="拖拽或点击上传视频文件"
      @onChange="onFileChange"
    >
      <FileUploadGrid class="absolute w-full h-full" />
    </FileUpload>

    <div
      v-if="currentFile"
      class="absolute w-full h-full z-99 overflow-x-hidden overflow-y-auto p-2 top-0 left-0"
    >
      <!-- 视频播放器 -->
      <div v-if="url" class="video-section">
        <video
          ref="video"
          :src="url"
          controls
          class="h-100"
          @loadedmetadata="handleVideoLoaded"
          @timeupdate="handleTimeUpdate"
        ></video>

        <!-- 时间控制组件 -->
        <TimeBox
          :video-duration="videoDuration"
          :current-time="currentTime"
          :start-time="startTime"
          :end-time="endTime"
          @update:start-time="handleStartTimeUpdate"
          @update:end-time="handleEndTimeUpdate"
          @seek="handleSeek"
          @play-range="handlePlayRange"
        />
      </div>

      <!-- 预览进度条 -->
      <div v-if="thumbs.length > 0" class="scrubber-section">
        <h3>视频预览</h3>
        <div class="scrubber" @mousemove="onScrub" @mouseleave="hideThumb">
          <div class="progress-bar">
            <canvas ref="canvas" :width="canvasWidth" height="6"></canvas>
          </div>
          <div
            class="thumb-preview"
            :style="{ left: scrubLeft + 'px' }"
            v-show="showThumb"
          >
            <img :src="currentThumb" v-if="currentThumb" />
            <div class="time-display">{{ formatTime(scrubTime) }}</div>
          </div>
        </div>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="loading-section">
        <div class="loading-spinner"></div>
        <span>生成缩略图中... {{ Math.round(progress * 100) }}%</span>
      </div>

      <!-- 缩略图展示 -->
      <div v-if="thumbs.length > 0 && !loading" class="thumbnails-section">
        <div class="section-header">
          <h3>生成的缩略图 ({{ thumbs.length }} 张)</h3>
          <button @click="downloadAllThumbs" class="download-btn">
            下载全部
          </button>
        </div>
        <div class="thumbnails-grid">
          <div
            v-for="(thumb, index) in thumbs"
            :key="index"
            class="thumb-item"
            @click="handleThumbClick(index)"
          >
            <img :src="thumb" />
            <span>{{ formatTime(index + 1) }}</span>
          </div>
        </div>
      </div>

      <!-- 错误提示 -->
      <div v-if="error" class="error-section">
        <div class="error-message">{{ error }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from "vue";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";
import TimeBox from "@/components/TimeBox.vue";
import { ElMessageBox } from "element-plus";

// 常量定义
const MAX_THUMBNAILS = 10;
const THUMBNAIL_WIDTH = 160;
const THUMBNAIL_HEIGHT = 90;
const CANVAS_WIDTH = 800;

// FFmpeg 配置
const ffmpeg = new FFmpeg();
const coreURL = new URL("@ffmpeg/core/ffmpeg-core.js", import.meta.url).href;
const wasmURL = new URL("@ffmpeg/core/ffmpeg-core.wasm", import.meta.url).href;

// DOM 引用
const video = ref<HTMLVideoElement>();
const canvas = ref<HTMLCanvasElement>();

// 响应式数据
const url = ref("");
const selectedFile = ref<File | null>(null);
const thumbs = ref<string[]>([]);
const currentThumb = ref("");
const scrubLeft = ref(0);
const scrubTime = ref(0);
const showThumb = ref(false);
const loading = ref(false);
const progress = ref(0);
const error = ref("");
const currentFile = ref<File | null>(null);

// 视频相关状态
const videoDuration = ref(0);
const currentTime = ref(0);
const startTime = ref(0);
const endTime = ref(0);

// 计算属性
const canvasWidth = computed(() => CANVAS_WIDTH);
const totalSeconds = computed(() =>
  Math.min(Math.floor(videoDuration.value), MAX_THUMBNAILS)
);

// 工具函数
const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

// 初始化 FFmpeg
const initFFmpeg = async () => {
  try {
    await ffmpeg.load({
      coreURL,
      wasmURL,
    });
    console.log("✅ FFmpeg 加载完成");
  } catch (err) {
    console.error("❌ FFmpeg 加载失败:", err);
    error.value = "FFmpeg 初始化失败，请刷新页面重试";
  }
};
const close = () => {
  currentFile.value = null;
};
// 文件选择处理
const onFileChange = async (files: any) => {
  console.log("onFiles", files);
  const file = files?.[0];
  if (!file) return;
  currentFile.value = file;
  // 清理之前的状态
  cleanup();

  selectedFile.value = file;
  url.value = URL.createObjectURL(file);
  error.value = "";
};

// 视频元数据加载
const handleVideoLoaded = () => {
  if (!video.value) return;

  videoDuration.value = video.value.duration;
  endTime.value = video.value.duration;

  // 开始生成缩略图
  if (selectedFile.value) {
    generateThumbnails(selectedFile.value);
  }
};

// 生成缩略图
const generateThumbnails = async (file: File) => {
  if (!ffmpeg.loaded) {
    error.value = "FFmpeg 未加载完成";
    return;
  }

  loading.value = true;
  progress.value = 0;

  try {
    // 写入视频文件
    await ffmpeg.writeFile("input.mp4", await fetchFile(file));
    progress.value = 0.2;

    // 生成缩略图
    await ffmpeg.exec([
      "-i",
      "input.mp4",
      "-t",
      totalSeconds.value.toString(),
      "-vf",
      `fps=1,scale=${THUMBNAIL_WIDTH}:${THUMBNAIL_HEIGHT}`,
      "-f",
      "image2",
      "thumb%02d.jpg",
    ]);
    progress.value = 0.8;

    // 读取生成的缩略图
    const files = await ffmpeg.listDir("/");
    const jpgFiles = files
      .filter((f: any) => f.name.startsWith("thumb") && f.name.endsWith(".jpg"))
      .sort((a: any, b: any) => a.name.localeCompare(b.name));

    const newThumbs: string[] = [];
    for (const f of jpgFiles) {
      const data = await ffmpeg.readFile(f.name);
      const blob = new Blob([data], { type: "image/jpeg" });
      newThumbs.push(URL.createObjectURL(blob));
      await ffmpeg.deleteFile(f.name);
    }

    thumbs.value = newThumbs;
    drawProgressBar();
  } catch (err) {
    console.error("生成缩略图失败:", err);
    error.value = "生成缩略图失败，请尝试其他视频文件";
  } finally {
    loading.value = false;
    progress.value = 1;

    // 清理输入文件
    try {
      await ffmpeg.deleteFile("input.mp4");
    } catch (e) {
      // 忽略清理错误
    }
  }
};

// 绘制进度条
const drawProgressBar = () => {
  if (!canvas.value) return;

  const ctx = canvas.value.getContext("2d");
  if (!ctx) return;

  const width = canvas.value.width;
  const height = canvas.value.height;

  ctx.clearRect(0, 0, width, height);

  // 绘制背景
  ctx.fillStyle = "#e9ecef";
  ctx.fillRect(0, 0, width, height);

  // 绘制进度条
  ctx.fillStyle = "#007bff";
  ctx.fillRect(0, 0, width, height);

  // 绘制刻度
  if (thumbs.value.length > 0) {
    const segmentWidth = width / thumbs.value.length;
    ctx.fillStyle = "#fff";

    for (let i = 0; i < thumbs.value.length; i++) {
      const x = i * segmentWidth;
      ctx.fillRect(x, 0, 1, height);
    }
  }
};

// 鼠标悬停预览
const onScrub = (e: MouseEvent) => {
  if (!canvas.value || thumbs.value.length === 0) return;

  const rect = canvas.value.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const percent = Math.max(0, Math.min(1, x / rect.width));

  const index = Math.floor(percent * thumbs.value.length);
  if (index >= 0 && index < thumbs.value.length) {
    currentThumb.value = thumbs.value[index];
    scrubLeft.value = x - THUMBNAIL_WIDTH / 2;
    scrubTime.value = index + 1;
    showThumb.value = true;
  }
};

const hideThumb = () => {
  showThumb.value = false;
};

// 缩略图点击处理
const handleThumbClick = (index: number) => {
  if (video.value) {
    video.value.currentTime = index + 1;
    video.value.play();
  }
};

// 下载所有缩略图
const downloadAllThumbs = async () => {
  for (let i = 0; i < thumbs.value.length; i++) {
    const link = document.createElement("a");
    link.href = thumbs.value[i];
    link.download = `thumbnail-${formatTime(i + 1).replace(":", "-")}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // 添加延迟避免浏览器限制
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
};

// 清理资源
const cleanup = () => {
  // 释放之前的 URL
  if (url.value) {
    URL.revokeObjectURL(url.value);
  }
  thumbs.value.forEach((thumb) => URL.revokeObjectURL(thumb));

  thumbs.value = [];
  currentThumb.value = "";
  showThumb.value = false;
  loading.value = false;
  progress.value = 0;
  error.value = "";
};

// TimeBox 相关方法
const handleStartTimeUpdate = (time: number) => {
  startTime.value = time;
};

const handleEndTimeUpdate = (time: number) => {
  endTime.value = time;
};

const handleSeek = (time: number) => {
  if (video.value) {
    video.value.currentTime = time;
  }
};

const handlePlayRange = (start: number, end: number) => {
  if (!video.value) return;

  video.value.currentTime = start;
  video.value.play();

  const checkEndTime = () => {
    if (video.value && video.value.currentTime >= end) {
      video.value.pause();
      video.value.removeEventListener("timeupdate", checkEndTime);
    }
  };

  video.value.addEventListener("timeupdate", checkEndTime);
};

const handleTimeUpdate = () => {
  if (video.value) {
    currentTime.value = video.value.currentTime;
  }
};

// 生命周期
onMounted(() => {
  initFFmpeg();
});

onUnmounted(() => {
  cleanup();
});

const addToQueue = async () => {
  if (!selectedFile.value) return;
  // 1. 让用户输入任务名
  const { value: name } = await ElMessageBox.prompt(
    "请输入任务名称",
    "加入处理队列",
    { confirmButtonText: "确认", cancelButtonText: "取消" }
  ).catch(() => ({ value: "" }));
  if (!name?.trim()) return;
};
</script>

<style scoped>
.video-thumbnail-generator {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

.upload-section {
  margin-bottom: 24px;
  text-align: center;
}

.file-input-label {
  display: inline-block;
  padding: 12px 24px;
  background: #007bff;
  color: white;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.file-input-label:hover {
  background: #0056b3;
}

.file-input-label input {
  display: none;
}

.file-info {
  margin-top: 8px;
  font-size: 14px;
  color: #666;
}

.video-section {
  margin-bottom: 24px;
}

video {
  display: block;
  margin: 0 auto 16px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.scrubber-section {
  margin-bottom: 24px;
}

.scrubber-section h3 {
  margin-bottom: 12px;
  font-size: 16px;
  color: #333;
}

.scrubber {
  position: relative;
  width: 100%;
  height: 60px;
  cursor: pointer;
}

.progress-bar {
  position: absolute;
  top: 27px;
  left: 0;
  right: 0;
  height: 6px;
  background: #e9ecef;
  border-radius: 3px;
  overflow: hidden;
}

.thumb-preview {
  position: absolute;
  top: -100px;
  width: 160px;
  pointer-events: none;
  z-index: 10;
  background: white;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transform: translateX(-50%);
}

.thumb-preview img {
  width: 100%;
  height: 90px;
  border-radius: 6px 6px 0 0;
}

.time-display {
  padding: 6px;
  text-align: center;
  font-size: 12px;
  font-weight: 500;
  color: #333;
  background: #f8f9fa;
  border-radius: 0 0 6px 6px;
}

.loading-section {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: #666;
}

.loading-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid #e9ecef;
  border-top: 2px solid #007bff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-right: 12px;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.thumbnails-section {
  margin-top: 32px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-header h3 {
  margin: 0;
  font-size: 18px;
  color: #333;
}

.download-btn {
  padding: 8px 16px;
  background: #28a745;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.2s;
}

.download-btn:hover {
  background: #218838;
}

.thumbnails-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 16px;
}

.thumb-item {
  text-align: center;
  cursor: pointer;
  transition: transform 0.2s;
}

.thumb-item:hover {
  transform: translateY(-2px);
}

.thumb-item img {
  width: 160px;
  height: 90px;
  border-radius: 6px;
  border: 2px solid #e9ecef;
  object-fit: cover;
  transition: border-color 0.2s;
}

.thumb-item:hover img {
  border-color: #007bff;
}

.thumb-item span {
  display: block;
  margin-top: 6px;
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.error-section {
  margin-top: 16px;
  padding: 12px;
  background: #f8d7da;
  color: #721c24;
  border: 1px solid #f5c6cb;
  border-radius: 4px;
  text-align: center;
}

@media (max-width: 768px) {
  .video-thumbnail-generator {
    padding: 16px;
  }

  video {
    width: 100%;
    max-width: 100%;
  }

  .scrubber {
    height: 50px;
  }

  .thumb-preview {
    top: -90px;
    width: 140px;
  }

  .thumb-preview img {
    height: 78px;
  }

  .thumbnails-grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 12px;
  }

  .thumb-item img {
    width: 140px;
    height: 78px;
  }
}
</style>
