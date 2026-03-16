<template>
  <div
    class="h-screen bg-gradient-to-br from-gray-50 to-gray-100 overflow-y-auto scrollbar-hide"
  >
    <!-- 顶部导航栏 -->
    <div
      class="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 shadow-lg sticky top-0 z-10"
    >
      <div class="max-w-6xl mx-auto px-6 py-5">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-4">
            <el-button
              type="text"
              @click="goBack"
              :icon="ArrowLeft"
              class="text-white hover:text-blue-100 transition-colors duration-200 text-lg"
            >
              返回
            </el-button>
            <div class="flex items-center space-x-3">
              <div
                class="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm"
              >
                <div
                  class="icon-[material-symbols--settings] w-6 h-6 text-white"
                ></div>
              </div>
              <div>
                <h1 class="text-2xl font-bold text-white">设置中心</h1>
                <p class="text-sm text-blue-100">应用配置和系统信息管理</p>
              </div>
            </div>
          </div>
          <div class="flex items-center space-x-4">
            <div class="bg-white/10 backdrop-blur-sm rounded-lg px-3 py-2">
              <div class="text-sm text-white font-medium">
                v{{ appInfo.version || "-" }}
              </div>
              <div class="text-xs text-blue-100">
                {{ appInfo.isPackaged ? "正式版" : "开发版" }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 主体内容 -->
    <div class="max-w-6xl mx-auto px-6 py-8 pb-12">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <!-- 左侧：应用设置 -->
        <div class="space-y-6">
          <!-- 通用设置 -->
          <div
            class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
          >
            <div
              class="px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200"
            >
              <div class="flex items-center space-x-3">
                <div
                  class="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center"
                >
                  <div
                    class="icon-[material-symbols--settings-outline] w-5 h-5 text-blue-600"
                  ></div>
                </div>
                <h2 class="text-lg font-semibold text-gray-900">通用设置</h2>
              </div>
            </div>
            <div class="p-6">
              <el-form :model="form" label-width="120px" size="large">
                <el-form-item label="界面语言">
                  <el-select
                    v-model="form.lang"
                    placeholder="选择语言"
                    class="w-full"
                  >
                    <el-option label="🇨🇳 简体中文" value="zh-CN" />
                    <el-option label="🇺🇸 English" value="en" />
                  </el-select>
                </el-form-item>

                <el-form-item label="主题模式">
                  <el-switch
                    v-model="form.dark"
                    inline-prompt
                    active-text="🌙 深色"
                    inactive-text="☀️ 浅色"
                    @change="toggleDark"
                    class="ml-2"
                  />
                </el-form-item>

                <el-form-item label="开机自启">
                  <el-switch
                    v-model="form.autoStart"
                    active-text="启用"
                    inactive-text="禁用"
                  />
                </el-form-item>

                <el-form-item label="托盘最小化">
                  <el-switch
                    v-model="form.tray"
                    active-text="启用"
                    inactive-text="禁用"
                  />
                </el-form-item>
              </el-form>
            </div>
          </div>

          <!-- 系统信息 -->
          <div
            class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
          >
            <div
              class="px-6 py-4 bg-gradient-to-r from-green-50 to-emerald-50 border-b border-gray-200"
            >
              <div class="flex items-center space-x-3">
                <div
                  class="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center"
                >
                  <div
                    class="icon-[material-symbols--info-outline] w-5 h-5 text-green-600"
                  ></div>
                </div>
                <h2 class="text-lg font-semibold text-gray-900">系统信息</h2>
              </div>
            </div>
            <div class="p-6">
              <div class="grid grid-cols-2 gap-4">
                <div class="space-y-3">
                  <div>
                    <div class="text-sm font-medium text-gray-500">
                      应用版本
                    </div>
                    <div class="text-lg font-semibold text-gray-900">
                      {{ appInfo.version || "-" }}
                    </div>
                  </div>
                  <div>
                    <div class="text-sm font-medium text-gray-500">
                      Electron
                    </div>
                    <div class="text-sm text-gray-700">
                      {{ appInfo.electron || "-" }}
                    </div>
                  </div>
                </div>
                <div class="space-y-3">
                  <div>
                    <div class="text-sm font-medium text-gray-500">
                      运行平台
                    </div>
                    <div class="text-sm text-gray-700">
                      {{ appInfo.platform || "-" }} / {{ appInfo.arch || "-" }}
                    </div>
                  </div>
                  <div>
                    <div class="text-sm font-medium text-gray-500">
                      打包模式
                    </div>
                    <div class="text-sm text-gray-700">
                      <el-tag
                        :type="appInfo.isPackaged ? 'success' : 'info'"
                        size="small"
                      >
                        {{ appInfo.isPackaged ? "生产环境" : "开发环境" }}
                      </el-tag>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧：更新和关于 -->
        <div class="space-y-6">
          <!-- 软件更新 -->
          <div
            class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
          >
            <div
              class="px-6 py-4 bg-gradient-to-r from-purple-50 to-pink-50 border-b border-gray-200"
            >
              <div class="flex items-center space-x-3">
                <div
                  class="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center"
                >
                  <div
                    class="icon-[material-symbols--system-update] w-5 h-5 text-purple-600"
                  ></div>
                </div>
                <h2 class="text-lg font-semibold text-gray-900">软件更新</h2>
              </div>
            </div>
            <div class="p-6">
              <div class="space-y-4">
                <div
                  class="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <div class="text-sm font-medium text-gray-900">
                      当前版本
                    </div>
                    <div class="text-xs text-gray-500">
                      v{{ appInfo.version || "-" }}
                    </div>
                  </div>
                  <div class="text-right">
                    <div class="text-sm font-medium text-gray-900">
                      {{
                        updateState.status === "checking"
                          ? "检查中..."
                          : updateState.status === "available"
                            ? "有更新"
                            : updateState.status === "downloaded"
                              ? "已下载"
                              : "最新版"
                      }}
                    </div>
                    <div class="text-xs text-gray-500">
                      {{
                        updateState.status === "downloading"
                          ? `下载中 ${Math.round(updateState.progress * 100)}%`
                          : ""
                      }}
                    </div>
                  </div>
                </div>

                <div class="flex flex-wrap gap-3">
                  <el-button
                    type="primary"
                    :loading="updateState.status === 'checking'"
                    @click="checkUpdate"
                    :icon="
                      updateState.status === 'checking'
                        ? undefined
                        : 'RefreshRight'
                    "
                  >
                    {{
                      updateState.status === "checking"
                        ? "检查中..."
                        : "检查更新"
                    }}
                  </el-button>
                  <el-button
                    v-if="updateState.status === 'available'"
                    type="success"
                    @click="downloadUpdate"
                    icon="Download"
                  >
                    下载更新
                  </el-button>
                  <el-button
                    v-if="updateState.status === 'downloaded'"
                    type="warning"
                    @click="installUpdate"
                    icon="Refresh"
                  >
                    重启安装
                  </el-button>
                </div>

                <div class="text-xs text-gray-500 bg-blue-50 p-3 rounded-lg">
                  <div class="flex items-start space-x-2">
                    <div
                      class="icon-[material-symbols--info-outline] w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0"
                    ></div>
                    <div>
                      {{
                        updateState.message ||
                        "点击「检查更新」以获取最新版本信息"
                      }}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 关于我们 -->
          <div
            class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
          >
            <div
              class="px-6 py-4 bg-gradient-to-r from-orange-50 to-red-50 border-b border-gray-200"
            >
              <div class="flex items-center space-x-3">
                <div
                  class="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center"
                >
                  <div
                    class="icon-[material-symbols--help-outline] w-5 h-5 text-orange-600"
                  ></div>
                </div>
                <h2 class="text-lg font-semibold text-gray-900">关于我们</h2>
              </div>
            </div>
            <div class="p-6">
              <div class="space-y-4">
                <div class="text-center">
                  <div
                    class="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl mx-auto flex items-center justify-center mb-3"
                  >
                    <div
                      class="icon-[material-symbols--apps] w-8 h-8 text-white"
                    ></div>
                  </div>
                  <h3 class="text-xl font-bold text-gray-900">AutoTest</h3>
                  <p class="text-sm text-gray-500 mt-1">多功能工具箱应用</p>
                </div>

                <div class="flex justify-center space-x-4">
                  <el-button
                    type="primary"
                    text
                    @click="openGithub"
                    icon="Link"
                  >
                    GitHub
                  </el-button>
                  <el-button
                    type="info"
                    text
                    @click="openLogs"
                    icon="FolderOpened"
                  >
                    日志目录
                  </el-button>
                </div>

                <div
                  class="text-xs text-gray-400 text-center pt-4 border-t border-gray-100"
                >
                  © 2025 AutoTest. All rights reserved.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, watch, onMounted } from "vue";
import { ElMessage } from "element-plus";
import { useDark, useToggle } from "@vueuse/core";
import { ArrowLeft } from "@element-plus/icons-vue";
import { useRouter } from "vue-router";
const router = useRouter();
const isDark = useDark();
const toggleDark = useToggle(isDark);

const form = reactive({
  lang: localStorage.getItem("lang") || "zh-CN",
  dark: isDark.value,
  autoStart: false,
  tray: true,
});

const appInfo = reactive({
  version: "",
  electron: "",
  platform: "",
  arch: "",
  isPackaged: false,
});

const updateState = reactive({
  status: "idle" as
    | "idle"
    | "checking"
    | "available"
    | "not-available"
    | "downloading"
    | "downloaded"
    | "error",
  message: "",
  progress: 0,
  info: null as any,
});

/* 语言切换 */
watch(
  () => form.lang,
  (val) => {
    localStorage.setItem("lang", val);
    location.reload(); // 简单粗暴，实际可动态切换 i18n
  },
);

const goBack = () => {
  router.back();
};

async function loadAppInfo() {
  try {
    const info = await window.electronAPI.app.getInfo();
    Object.assign(appInfo, info);
  } catch (error) {
    console.warn("获取应用信息失败", error);
  }
}

async function checkUpdate() {
  updateState.status = "checking";
  updateState.message = "正在检查更新...";

  try {
    const res = await window.electronAPI.autoUpdater.checkForUpdates();
    if (!res?.success) {
      throw new Error(res?.error || "检查更新失败");
    }

    // 如果 update-available 事件没有触发（例如：未配置 autoUpdater），给出反馈
    if (res.result?.updateInfo) {
      updateState.status = "available";
      updateState.message = `检测到新版本：${res.result.updateInfo.version}`;
      updateState.info = res.result.updateInfo;
    } else {
      updateState.status = "not-available";
      updateState.message = "当前已是最新版";
    }
  } catch (error: any) {
    const msg = error?.message || "检查更新失败";
    updateState.status = "error";
    updateState.message = msg.includes("not configured")
      ? "当前构建未启用自动更新（请配置 electron-updater）"
      : msg;
    ElMessage.error(updateState.message);
  }
}

async function downloadUpdate() {
  updateState.status = "downloading";
  updateState.message = "正在下载更新...";

  try {
    const res = await window.electronAPI.autoUpdater.downloadUpdate();
    if (!res?.success) {
      throw new Error(res?.error || "下载更新失败");
    }
    updateState.status = "downloaded";
    updateState.message = "更新已下载，重启应用以完成安装";
  } catch (error: any) {
    const msg = error?.message || "下载更新失败";
    updateState.status = "error";
    updateState.message = msg.includes("not configured")
      ? "当前构建未启用自动更新（请配置 electron-updater）"
      : msg;
    ElMessage.error(updateState.message);
  }
}

async function installUpdate() {
  try {
    await window.electronAPI.autoUpdater.installAndQuit();
  } catch (error: any) {
    updateState.status = "error";
    updateState.message = error?.message || "重启安装失败";
    ElMessage.error(updateState.message);
  }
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

onMounted(() => {
  loadAppInfo();

  window.electronAPI.autoUpdater.onUpdateAvailable((info) => {
    updateState.status = "available";
    updateState.message = `检测到新版本：${info?.version ?? "?"}`;
    updateState.info = info;
  });

  window.electronAPI.autoUpdater.onUpdateNotAvailable(() => {
    updateState.status = "not-available";
    updateState.message = "当前已是最新版";
  });

  window.electronAPI.autoUpdater.onDownloadProgress((progress) => {
    updateState.status = "downloading";
    updateState.progress = progress?.percent ?? 0;
  });

  window.electronAPI.autoUpdater.onUpdateDownloaded(() => {
    updateState.status = "downloaded";
    updateState.message = "更新已下载，重启应用以完成安装";
  });

  window.electronAPI.autoUpdater.onError((err) => {
    updateState.status = "error";
    updateState.message = err?.message || "更新发生错误";
  });
});
</script>

<style scoped>
/* 隐藏滚动条但保持滚动功能 */
.scrollbar-hide {
  -ms-overflow-style: none; /* IE and Edge */
  scrollbar-width: none; /* Firefox */
}

.scrollbar-hide::-webkit-scrollbar {
  display: none; /* Chrome, Safari and Opera */
}

/* 自定义滚动条样式（可选，如果以后想显示的话） */
.scrollbar-hide:hover::-webkit-scrollbar {
  display: block;
  width: 6px;
}

.scrollbar-hide:hover::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 3px;
}

.scrollbar-hide:hover::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 3px;
}

.scrollbar-hide:hover::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.3);
}
</style>
