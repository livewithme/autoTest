<!-- TranscodeList.vue -->
<template>
  <section
    class="absolute w-full h-full max-w-6xl mx-auto bg-white rounded-xl shadow-sm"
  >
    <!-- 文件列表 -->
    <div class="overflow-y-auto h-full overflow-x-hidden absolute w-full">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th
              class="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
            >
              文件名
            </th>
            <th
              class="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
            >
              大小
            </th>
            <th
              class="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
            >
              状态
            </th>
            <th
              class="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
            >
              操作
            </th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <tr v-for="(row, idx) in dataList" :key="row.id">
            <td
              class="px-3 py-3 text-sm text-gray-900 truncate max-w-xs"
              :title="row.name"
            >
              {{ row.name }}
            </td>
            <td class="px-3 py-3 text-sm text-gray-600">
              {{ formatSize(row.size) }}
            </td>
            <td class="px-3 py-3 text-sm">
              <span
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                :class="statusTagClass(row.status)"
              >
                {{ statusText(row.status) }}
              </span>
            </td>
            <td class="px-3 py-3 text-sm">
              <button
                type="button"
                class="text-red-600 hover:text-red-800"
                @click="removeOne(idx)"
              >
                <XMarkIcon class="w-5 h-5" />
              </button>
            </td>
          </tr>
          <tr v-if="!dataList.length">
            <td colspan="4" class="px-3 py-8 text-center text-sm text-gray-500">
              暂无文件
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 隐藏 input -->
    <input
      ref="fileInput"
      type="file"
      multiple
      class="hidden"
      @change="onFileChange"
    />
  </section>
</template>

<script setup lang="ts">
import { ref } from "vue";

type Status = 1 | 2 | 3 | 4; // 等待/处理中/成功/失败
interface Row {
  id: string;
  name: string;
  size: number;
  status: Status;
  file: File;
}

const dataList = ref<Row[]>([]);
const fileInput = ref<HTMLInputElement>();
const isOverDrop = ref(false);

/* ---------- 新增 ---------- */
function selectFiles() {
  fileInput.value?.click();
}
function onFileChange(e: Event) {
  const files = (e.target as HTMLInputElement).files;
  if (files) addFiles(Array.from(files));
}
function onDrop(e: DragEvent) {
  isOverDrop.value = false;
  const files = e.dataTransfer?.files;
  if (files) addFiles(Array.from(files));
}
function addFiles(files: File[]) {
  files.forEach((f) => {
    if (dataList.value.some((r) => r.name === f.name && r.size === f.size))
      return;
    dataList.value.push({
      id: `${f.name}-${f.size}-${Date.now()}`,
      name: f.name,
      size: f.size,
      status: 1,
      file: f,
    });
  });
}

/* ---------- 删除 ---------- */
function removeOne(index: number) {
  dataList.value.splice(index, 1);
}
function removeAll() {
  dataList.value = [];
}

/* ---------- 工具 ---------- */
function formatSize(b: number) {
  if (!b) return "0 B";
  const k = 1024;
  const u = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return (b / Math.pow(k, i)).toFixed(1) + " " + u[i];
}
function statusTagClass(s: Status): string {
  return s === 1
    ? "bg-gray-100 text-gray-700"
    : s === 2
    ? "bg-blue-100 text-blue-700"
    : s === 3
    ? "bg-green-100 text-green-700"
    : "bg-red-100 text-red-700";
}
function statusText(s: Status): string {
  return s === 1 ? "等待" : s === 2 ? "处理中" : s === 3 ? "成功" : "失败";
}

/* ---------- 模拟转码 ---------- */
setInterval(() => {
  const next = dataList.value.find((r) => r.status === 1);
  if (!next) return;
  next.status = 2;
  setTimeout(() => {
    next.status = Math.random() > 0.2 ? 3 : 4;
  }, 1200 + Math.random() * 1000);
}, 600);
</script>
