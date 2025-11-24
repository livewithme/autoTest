<script setup lang="ts">
import { onMounted, ref } from "vue";
import type { ElectronAPI } from "../../electron/preload";

const $api = (window as any).electronAPI as ElectronAPI;

interface Task {
  id: string;
  name: string;
  size: number;
  status: "waiting" | "running" | "success" | "error";
  output?: string;
}
const tasks = ref<Task[]>([]);
const maxParallel = ref(2);

/* 拉列表 + 定时刷新状态 */
async function load() {
  tasks.value = await $api.task.list();
}
setInterval(load, 800);
onMounted(async () => {
  load();
  maxParallel.value = await $api.task.setMaxParallel(0); // 读当前值
  window.electronAPI.mqtt.connect();
});

/* 文件选择 */
async function addFiles() {
  const { filePaths } = await (window as any).electronAPI.dialog.showOpenDialog(
    {
      properties: ["openFile", "multiSelections"],
      filters: [{ name: "Videos", extensions: ["mov", "mp4", "mkv", "avi"] }],
    }
  );
  if (filePaths?.length) tasks.value = await $api.task.add(filePaths);
}

/* 删除 & 清空 */
async function removeOne(id: string) {
  tasks.value = await $api.task.remove(id);
}
async function removeAll() {
  tasks.value = await $api.task.clear();
}

/* 执行转码 */
async function runTask(id: string) {
  await $api.task.run(id);
}

/* 打开输出目录 */
function openDir(p?: string) {
  if (p) $api.shell.openPath(p);
}

/* 动态改并发 */
async function changeConcurrency() {
  await $api.task.setMaxParallel(maxParallel.value);
}
</script>

<template>
  <div class="absolute bg-white h-full w-full">
    <!-- 表格 -->
    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th
              class="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase"
            >
              文件名
            </th>
            <th
              class="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase"
            >
              大小
            </th>
            <th
              class="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase"
            >
              状态
            </th>
            <th
              class="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase"
            >
              操作
            </th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <tr v-for="t in tasks" :key="t.id">
            <td
              class="px-3 py-3 text-sm text-gray-900 max-w-xs truncate"
              :title="t.name"
            >
              {{ t.name }}
            </td>
            <td class="px-3 py-3 text-sm text-gray-600">
              {{ (t.size / 1024 / 1024).toFixed(2) }} MB
            </td>
            <td class="px-3 py-3 text-sm">
              <span
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                :class="
                  t.status === 'running'
                    ? 'bg-blue-100 text-blue-700'
                    : t.status === 'success'
                    ? 'bg-green-100 text-green-700'
                    : t.status === 'error'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-gray-100 text-gray-700'
                "
              >
                {{ t.status }}
              </span>
            </td>
            <td class="px-3 py-3 text-sm space-x-2">
              <button
                v-if="t.status === 'waiting'"
                class="text-indigo-600 hover:text-indigo-800"
                @click="runTask(t.id)"
              >
                开始
              </button>
              <button
                v-if="t.status === 'success'"
                class="text-gray-600 hover:text-gray-800"
                @click="openDir(t.output)"
              >
                打开目录
              </button>
              <button
                class="text-red-600 hover:text-red-800"
                @click="removeOne(t.id)"
              >
                删除
              </button>
            </td>
          </tr>
          <tr v-if="!tasks.length">
            <td colspan="4" class="px-3 py-8 text-center text-sm text-gray-500">
              暂无任务
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
