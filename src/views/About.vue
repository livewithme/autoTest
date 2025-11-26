<template>
  <div
    class="scrollbar-none absolute w-full bg-gray-50 h-full overflow-y-auto overflow-x-hidden flex flex-col p-4"
  >
    <!-- 网格：宽屏 2 列，≤992px 折成 1 列 -->
    <el-row type="flex" justify="center" class="w-full">
      <!-- 左侧：通用设置 -->
      <el-col :xs="24" :md="12" :lg="10" :xl="8">
        <el-card shadow="never" header="通用设置">
          <el-form :model="form" label-width="100px">
            <el-form-item label="语言">
              <el-select v-model="form.lang">
                <el-option label="简体中文" value="zh-CN" />
                <el-option label="English" value="en" />
              </el-select>
            </el-form-item>

            <el-form-item label="主题">
              <el-switch
                v-model="form.dark"
                inline-prompt
                active-text="深色"
                inactive-text="浅色"
                @change="toggleDark"
              />
            </el-form-item>

            <el-form-item label="开机自启">
              <el-switch v-model="form.autoStart" />
            </el-form-item>

            <el-form-item label="最小化到托盘">
              <el-switch v-model="form.tray" />
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
    <!-- 网格：宽屏 2 列，≤992px 折成 1 列 -->
    <el-row type="flex" justify="center" class="w-full mt-6">
      <el-col :xs="24" :md="12" :lg="10" :xl="8">
        <el-card shadow="never" header="关于" class="mt-4 md:mt-0">
          <el-descriptions :column="1" border>
            <el-descriptions-item label="应用名称"
              >EzipTools</el-descriptions-item
            >
            <el-descriptions-item label="版本号">v1.0.0</el-descriptions-item>
            <el-descriptions-item label="构建时间"
              >2025-06-25</el-descriptions-item
            >
            <el-descriptions-item label="Electron"
              >v32.0.0</el-descriptions-item
            >
          </el-descriptions>

          <div class="mt-4 flex gap-3">
            <el-button type="primary" text @click="checkUpdate"
              >检查更新</el-button
            >
            <el-button type="info" text @click="openGithub">GitHub</el-button>
            <el-button type="warning" text @click="openLogs"
              >日志目录</el-button
            >
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { reactive, watch } from "vue";
import { ElMessage } from "element-plus";
import { useDark, useToggle } from "@vueuse/core";

const isDark = useDark();
const toggleDark = useToggle(isDark);

const form = reactive({
  lang: localStorage.getItem("lang") || "zh-CN",
  dark: isDark.value,
  autoStart: false,
  tray: true,
});

/* 语言切换 */
watch(
  () => form.lang,
  (val) => {
    localStorage.setItem("lang", val);
    location.reload(); // 简单粗暴，实际可动态切换 i18n
  }
);

/* 检查更新 */
function checkUpdate() {
  ElMessage.info("已是最新版本");
}

/* 打开外部链接 */
function openGithub() {
  ElMessage.info("暂未开发");
  // window.api?.openExternal("https://github.com/yourname/ezipTools");
}

// 修改这个函数来打开日志目录
async function openLogs() {
  try {
    // 获取日志目录路径
    const logsPath = await window.electronAPI.logger.getLogPath();
    // 使用系统默认方式打开目录
    window.electronAPI.shell.openPath(logsPath);
  } catch (error) {
    console.error("打开日志目录失败:", error);
    ElMessage.error("打开日志目录失败");
  }
}
</script>
