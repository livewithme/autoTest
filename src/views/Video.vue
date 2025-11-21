<template>
  <div class="absolute w-full h-full overflow-hidden">
    <!-- 右上角按钮组 -->
    <div class="fixed top-4 right-6 z-[999] cursor-pointer flex flex-row gap-2">
      <InteractiveHoverButton
        :class="currentFile ? 'opacity-100' : 'opacity-0'"
        @click="close"
        text="取消"
      />
      <InteractiveHoverButton
        :class="currentFile ? 'opacity-100' : 'opacity-0'"
        text="加入处理队列"
        @click="cropToQueue"
      />
      <InteractiveHoverButton
        v-if="false"
        :class="currentFile ? 'opacity-100' : 'opacity-0'"
        @click="cropAndDownload"
      />
    </div>

    <!-- 上传区域 -->
    <FileUpload
      v-if="!currentFile"
      class="relative w-full h-full rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800"
      upload-text="视频文件上传"
      description-text="拖拽或点击上传视频文件"
      @onChange="onFileChange"
    >
      <FileUploadGrid class="absolute w-full h-full" />
    </FileUpload>

    <!-- 视频与后续内容 -->
    <div
      v-if="currentFile"
      class="absolute w-full h-full z-50 overflow-x-hidden overflow-y-auto p-2 top-0 left-0"
    >
      <!-- 视频播放器 -->
      <div v-if="url" class="mb-20">
        <video
          ref="video"
          :src="url"
          controls
          class="h-100 block mx-auto mb-4 rounded-lg shadow-md"
          @loadedmetadata="handleVideoLoaded"
          @timeupdate="handleTimeUpdate"
        ></video>

        <!-- 时间控制组件 -->
        <TimeBox
          :video-duration="videoDuration"
          :current-time="currentTime"
          :start-time="startTime"
          :end-time="endTime"
          :backgroundThumbs="thumbs"
          :progress-opacity="0.25"
          :show-current="false"
          @update:start-time="handleStartTimeUpdate"
          @update:end-time="handleEndTimeUpdate"
          @seek="handleSeek"
          @play-range="handlePlayRange"
        />
      </div>

      <!-- 预览进度条 -->
      <div v-if="false && thumbs.length" class="mb-6">
        <h3 class="mb-3 text-base text-gray-800 dark:text-gray-200">
          视频预览
        </h3>
        <div
          class="relative w-full h-[60px] cursor-pointer"
          @mousemove="onScrub"
          @mouseleave="hideThumb"
        >
          <div
            class="absolute top-[27px] left-0 right-0 h-[6px] bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden"
          >
            <canvas ref="canvas" :width="canvasWidth" height="6"></canvas>
          </div>

          <!-- 悬停缩略图 -->
          <div
            class="absolute -top-[100px] w-40 pointer-events-none z-10 bg-white dark:bg-gray-800 rounded-md shadow-lg -translate-x-1/2"
            :style="{ left: scrubLeft + 'px' }"
            v-show="showThumb"
          >
            <img
              :src="currentThumb"
              v-if="currentThumb"
              class="w-full h-[90px] rounded-t-md object-cover"
            />
            <div
              class="py-1 text-center text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-900 rounded-b-md"
            >
              {{ formatTime(scrubTime) }}
            </div>
          </div>
        </div>
      </div>

      <!-- 加载状态 -->
      <!-- <div
        v-if="loading"
        class="flex items-center justify-center py-10 text-gray-500"
      >
        <div
          class="w-5 h-5 border-2 border-gray-200 border-t-blue-500 rounded-full animate-spin mr-3"
        ></div>
        <span>生成缩略图中... {{ Math.round(progress * 100) }}%</span>
      </div> -->

      <!-- 错误提示 -->
      <!-- <div
        v-if="error"
        class="mt-4 px-3 py-2 text-center text-sm text-red-700 bg-red-100 border border-red-200 rounded"
      >
        {{ error }}
      </div> -->
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from "vue";
import TimeBox from "@/components/TimeBox.vue";
import { ElMessageBox, ElMessage, ElLoading } from "element-plus";
import { ElementLoading } from "element-plus/es/components/loading/src/directive.mjs";

// 常量定义
const THUMBNAIL_WIDTH = 160;
const CANVAS_WIDTH = 800;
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

// 工具函数
const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const close = () => {
  currentFile.value = null;
  startTime.value = 0;
  endTime.value = 0;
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
const handleVideoLoaded = async () => {
  if (!video.value) return;

  videoDuration.value = video.value.duration;
  endTime.value = video.value.duration;

  // 开始生成缩略图（通过主进程的 ffmpeg）并填充到 timebox 背景
  if (selectedFile.value) {
    const loading = ElLoading.service({
      fullscreen: true,
      text: "正在生成缩略图...",
    });
    progress.value = 0;
    try {
      const paths: string[] = await window.electronAPI.ffmpeg.extractKeyframes(
        selectedFile.value.path
      );
      const newThumbs: string[] = [];
      for (let i = 0; i < paths.length; i++) {
        const p = paths[i];
        try {
          const ab = await window.electronAPI.readFile(p);
          const blob = new Blob([new Uint8Array(ab)], { type: "image/png" });
          newThumbs.push(URL.createObjectURL(blob));
        } catch (e) {
          console.error("read thumb failed", e);
        }
        progress.value = (i + 1) / Math.max(1, paths.length);
      }
      thumbs.value = newThumbs;
      // 画进度条（canvas）
      drawProgressBar();
    } catch (e: any) {
      console.error("extractKeyframes failed", e);
      error.value = e?.message || String(e);
    } finally {
      loading.close();
      progress.value = 1;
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
  // initFFmpeg();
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
/* 裁剪并直接下载 */
const cropToQueue = async () => {
  if (!selectedFile.value) return;
  // 先让用户输入任务名称
  const { value: taskName } = await ElMessageBox.prompt(
    "请输入任务名称",
    "加入处理队列",
    {
      confirmButtonText: "确认",
      cancelButtonText: "取消",
      inputPlaceholder: "名称",
    }
  ).catch(() => ({ value: "" }));

  if (!taskName || !taskName.trim()) {
    ElMessage.warning("名称不能为空");
    return;
  }
  const inputPath = selectedFile.value.path;
  const ss = startTime.value;
  const duration = Math.max(0.1, endTime.value - ss);
  const loading = ElLoading.service({
    text: "处理中...",
  });
  const outPath: string = await window.electronAPI.ffmpeg.crop(
    inputPath,
    ss,
    duration
  );
  // 读取并触发下载
  const ab = await window.electronAPI.readFile(outPath);
  const buffer = new Uint8Array(ab);
  const filePath = await window.electronAPI.writeFile({
    name: taskName,
    buffer: buffer,
    ext: "mp4",
  });
  const taskId = await window.electronAPI.task.add([filePath]);
  console.log(taskId);
  ElMessage.success("任务添加成功");
  loading.close();
};
/* 裁剪并直接下载 */
const cropAndDownload = async () => {
  if (!selectedFile.value) return;
  const inputPath = selectedFile.value.path;
  const ss = startTime.value;
  const duration = Math.max(0.1, endTime.value - ss);
  const loading = ElLoading.service({
    text: "正在处理中...",
  });
  try {
    const outPath: string = await window.electronAPI.ffmpeg.crop(
      inputPath,
      ss,
      duration
    );
    // 读取并触发下载
    const ab = await window.electronAPI.readFile(outPath);
    const blob = new Blob([new Uint8Array(ab)], {
      type: selectedFile.value.type || "video/mp4",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const ext = (selectedFile.value.name.split(".").pop() || "mp4").replace(
      /[^a-zA-Z0-9]/g,
      ""
    );
    a.href = url;
    a.download = `${selectedFile.value.name.replace(
      /\.[^.]+$/,
      ""
    )}_cut.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e: any) {
    console.error("裁剪失败", e);
    error.value = e?.message || String(e) || "裁剪失败";
  } finally {
    loading.close();
  }
};
</script>
