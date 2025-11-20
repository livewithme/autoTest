<template>
  <div
    class="w-full bg-gray-800/80 backdrop-blur-sm rounded-xl p-5 border border-gray-600"
  >
    <!-- 头部信息 -->
    <div class="flex justify-between items-center mb-4">
      <div class="font-medium text-white">选择剪辑范围</div>
      <div class="font-bold text-white">
        {{ formatTime(startTime) }} - {{ formatTime(endTime) }}
      </div>
    </div>

    <!-- 时间轴 -->
    <div
      class="relative h-14 bg-gray-700 rounded-lg overflow-hidden cursor-pointer"
      ref="timeline"
      @click="handleTimelineClick"
    >
      <!-- 背景缩略图条 -->
      <div class="absolute inset-0 flex items-center overflow-hidden pointer-events-none">
        <template v-if="props.backgroundThumbs && props.backgroundThumbs.length">
          <div class="thumbs-strip w-full h-full flex">
            <div
              v-for="(src, idx) in props.backgroundThumbs"
              :key="idx"
              class="thumb-bg flex-shrink-0 bg-center bg-cover"
              :style="{ width: `${100 / props.backgroundThumbs.length}%`, backgroundImage: `url(${src})`, opacity: 0.6 }"
            ></div>
          </div>
        </template>
      </div>

      <!-- 进度条（稍微淡一点以便看到背景） -->
      <div
        class="absolute h-full bg-blue-500 rounded-lg transition-all duration-100"
        :style="{ width: `${progressPercentage}%`, opacity: props.progressOpacity }"
      ></div>

      <!-- 范围选择器（去掉太明显的白边） -->
      <div
        class="absolute h-full bg-white/20 border border-white/20 rounded-lg flex items-center justify-between px-1"
        :style="{
          left: `${startPercentage}%`,
          width: `${endPercentage - startPercentage}%`,
        }"
        ref="rangeSelector"
        @mousedown="startDrag('range')"
      >
        <div
          class="w-3 h-10 bg-white/60 cursor-col-resize rounded"
          @mousedown.stop="startDrag('start')"
        ></div>
        <div
          class="w-3 h-10 bg-white/60 cursor-col-resize rounded"
          @mousedown.stop="startDrag('end')"
        ></div>
      </div>

      <!-- 当前时间指示器（可隐藏） -->
      <div v-if="props.showCurrent"
        class="absolute top-0 w-1 h-full bg-red-500 z-10"
        :style="{ left: `${progressPercentage}%` }"
      ></div>
    </div>

    <!-- 时间标记 -->
    <div class="flex justify-between mt-2 text-sm text-gray-300">
      <span>00:00</span>
      <span>{{ formatTime(videoDuration / 2) }}</span>
      <span>{{ formatTime(videoDuration) }}</span>
    </div>

    <!-- 时间信息显示 -->
    <div class="grid grid-cols-3 gap-4 mt-4 text-center">
      <div class="bg-gray-700 rounded-lg p-2">
        <div class="text-xs text-gray-400">开始时间</div>
        <div class="font-medium text-white">{{ formatTime(startTime) }}</div>
      </div>
      <div class="bg-gray-700 rounded-lg p-2">
        <div class="text-xs text-gray-400">结束时间</div>
        <div class="font-medium text-white">{{ formatTime(endTime) }}</div>
      </div>
      <div class="bg-gray-700 rounded-lg p-2">
        <div class="text-xs text-gray-400">时长</div>
        <div class="font-medium text-white">
          {{ formatTime(endTime - startTime) }}
        </div>
      </div>
    </div>

    <!-- 控制按钮 -->
    <div class="flex gap-2 mt-4">
      <button
        class="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
        @click="seekToStart"
      >
        <span>⏮️</span>
        <span>跳至开始</span>
      </button>
      <button
        class="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
        @click="playSelectedRange"
      >
        <span>▶️</span>
        <span>播放选中</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed } from "vue";

// 定义组件属性
interface Props {
  videoDuration: number;
  currentTime: number;
  startTime?: number;
  endTime?: number;
  // optional background thumbnails to fill the timeline
  backgroundThumbs?: string[];
  // whether to show current-time indicator (red line)
  showCurrent?: boolean;
  // progress bar opacity (0-1)
  progressOpacity?: number;
}

// 定义组件事件
interface Emits {
  (e: "update:startTime", value: number): void;
  (e: "update:endTime", value: number): void;
  (e: "seek", time: number): void;
  (e: "play-range", start: number, end: number): void;
}

// 接收属性
const props = withDefaults(defineProps<Props>(), {
  startTime: 0,
  endTime: 0,
  backgroundThumbs: () => [],
  showCurrent: true,
  progressOpacity: 0.35,
});

// 定义事件
const emit = defineEmits<Emits>();

// 模板引用
const timeline = ref<HTMLDivElement | null>(null);

// 响应式数据
const isDragging = ref<boolean>(false);
const dragTarget = ref<string | null>(null);
const internalStartTime = ref<number>(props.startTime);
const internalEndTime = ref<number>(props.endTime);

// 计算属性
const startPercentage = computed(() => {
  return (internalStartTime.value / props.videoDuration) * 100;
});

const endPercentage = computed(() => {
  return (internalEndTime.value / props.videoDuration) * 100;
});

const progressPercentage = computed(() => {
  return (props.currentTime / props.videoDuration) * 100;
});

// 格式化时间显示
const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
};

// 时间轴点击处理
const handleTimelineClick = (event: MouseEvent): void => {
  if (timeline.value) {
    const rect = timeline.value.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const percentage = clickX / rect.width;
    const time = percentage * props.videoDuration;

    emit("seek", time);
  }
};

// 开始拖动
const startDrag = (target: string): void => {
  isDragging.value = true;
  dragTarget.value = target;
};

// 跳转到开始时间
const seekToStart = (): void => {
  emit("seek", internalStartTime.value);
};

// 播放选中范围
const playSelectedRange = (): void => {
  emit("play-range", internalStartTime.value, internalEndTime.value);
};

// 鼠标移动处理
const handleMouseMove = (event: MouseEvent): void => {
  if (!isDragging.value || !timeline.value) return;

  const rect = timeline.value.getBoundingClientRect();
  let x = event.clientX - rect.left;

  // 限制在时间轴范围内
  x = Math.max(0, Math.min(x, rect.width));

  const percentage = x / rect.width;
  const time = percentage * props.videoDuration;

  if (dragTarget.value === "start") {
    // 限制开始时间不能超过结束时间，且最小间隔为0.5秒
    internalStartTime.value = Math.min(time, internalEndTime.value - 0.5);
    emit("update:startTime", internalStartTime.value);
  } else if (dragTarget.value === "end") {
    // 限制结束时间不能小于开始时间，且最小间隔为0.5秒
    internalEndTime.value = Math.max(time, internalStartTime.value + 0.5);
    emit("update:endTime", internalEndTime.value);
  } else if (dragTarget.value === "range") {
    // 移动整个范围
    const rangeWidth =
      ((internalEndTime.value - internalStartTime.value) /
        props.videoDuration) *
      rect.width;
    const centerX = x - rangeWidth / 2;

    const startPercentage = Math.max(
      0,
      Math.min(centerX / rect.width, 1 - rangeWidth / rect.width)
    );
    const endPercentage = startPercentage + rangeWidth / rect.width;

    internalStartTime.value = startPercentage * props.videoDuration;
    internalEndTime.value = endPercentage * props.videoDuration;

    emit("update:startTime", internalStartTime.value);
    emit("update:endTime", internalEndTime.value);
  }
};

// 鼠标释放处理
const handleMouseUp = (): void => {
  isDragging.value = false;
  dragTarget.value = null;
};

// 监听属性变化
watch(
  () => props.startTime,
  (newValue) => {
    internalStartTime.value = newValue;
  }
);

watch(
  () => props.endTime,
  (newValue) => {
    internalEndTime.value = newValue;
  }
);

// 组件挂载和卸载
onMounted(() => {
  document.addEventListener("mousemove", handleMouseMove);
  document.addEventListener("mouseup", handleMouseUp);

  // 如果没有设置结束时间，默认设置为视频总时长
  if (internalEndTime.value === 0 && props.videoDuration > 0) {
    internalEndTime.value = props.videoDuration;
    emit("update:endTime", internalEndTime.value);
  }
});

onUnmounted(() => {
  document.removeEventListener("mousemove", handleMouseMove);
  document.removeEventListener("mouseup", handleMouseUp);
});
</script>
