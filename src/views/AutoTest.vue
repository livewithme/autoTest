<template>
  <div class="flex flex-col h-screen bg-gray-50 p-4">
    <div
      class="flex justify-between items-center mb-4 pb-2 border-b border-gray-200"
    >
      <h2 class="text-xl font-bold text-gray-800">MQTT执行日志</h2>
      <div class="flex items-center">
        <div
          class="w-3 h-3 rounded-full mr-2"
          :class="isConnected ? 'bg-green-500' : 'bg-red-500'"
        ></div>
        <span class="text-sm text-gray-600">
          {{ isConnected ? "已连接" : "未连接" }}
        </span>
      </div>
    </div>

    <div
      ref="messagesContainer"
      class="flex-1 overflow-y-auto p-4 bg-white rounded-lg shadow mb-4 scrollbar scrollbar-thin"
    >
      <div
        v-for="message in messages"
        :key="message.id"
        class="mb-4 last:mb-0"
        :class="message.type === 'sent' ? 'text-right' : 'text-left'"
      >
        <div
          class="inline-block max-w-xs md:max-w-md lg:max-w-lg rounded-lg p-3"
          :class="
            message.type === 'sent'
              ? 'bg-blue-100 text-blue-800 rounded-tr-none'
              : 'bg-gray-100 text-gray-800 rounded-tl-none'
          "
        >
          <div class="text-xs font-semibold text-gray-500 mb-1 truncate">
            {{ message.topic }}
          </div>
          <div class="text-sm font-semibold whitespace-normal break-all">
            {{ message.content }}
          </div>
          <div class="text-xs font-semibold text-gray-400 mt-1">
            {{ formatTime(message.timestamp) }}
          </div>
        </div>
      </div>
    </div>

    <div class="bg-white p-4 rounded-lg shadow">
      <div class="flex mb-3 items-center">
        <label class="mr-2 text-gray-700 whitespace-nowrap">执行脚本:</label>
        <el-select
          v-model="currentTopic"
          filterable
          allow-create
          default-first-option
          placeholder="请选择或拖入Json脚本"
          class="flex-1"
        >
          <el-option
            v-for="device in devices"
            :key="device.topic"
            :label="`${device.model} ${device.solution} (${device.ip})`"
            :value="device.topic"
          />
        </el-select>
        <input
          ref="fileInput"
          type="file"
          accept=".json"
          @change="handleFileSelect"
          class="hidden"
        />

        <el-button @click="triggerFileSelect" class="ml-2" title="选择JSON文件">
          <div class="icon-[material-symbols--upload]"></div>
        </el-button>
        <el-button @click="fetchDevices" class="ml-2" title="刷新设备列表">
          <div class="icon-[material-symbols--stop-circle]"></div>
        </el-button>
        <el-button type="primary" @click="subscribeToTopic" class="ml-2">
          执行
        </el-button>
      </div>
      <div class="flex mb-3 items-center">
        <label class="mr-2 text-gray-700 whitespace-nowrap">主题:</label>
        <el-select
          v-model="currentTopic"
          filterable
          allow-create
          default-first-option
          placeholder="请选择或输入主题"
          class="flex-1"
        >
          <el-option
            v-for="device in devices"
            :key="device.topic"
            :label="`${device.model} ${device.solution} (${device.ip})`"
            :value="device.topic"
          />
        </el-select>

        <el-button @click="fetchDevices" class="ml-2" title="停止">
          <el-icon><Refresh /></el-icon>
        </el-button>
        <el-button type="primary" @click="subscribeToTopic" class="ml-2">
          订阅
        </el-button>
      </div>

      <div class="flex">
        <el-input
          v-model="messageToSend"
          placeholder="输入要发送的消息"
          @keyup.enter="sendMessage"
        />
        <el-button
          type="primary"
          @click="sendMessage"
          :disabled="!messageToSend.trim() || !currentTopic.trim()"
          class="ml-2"
        >
          发送
        </el-button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, nextTick } from "vue";
import { Refresh } from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";

interface Device {
  model: string;
  solution: string;
  topic: string;
  ip: string;
  updated_at: string;
}

interface Message {
  id: string;
  topic: string;
  content: string;
  type: "sent" | "received";
  timestamp: Date;
}

const devices = ref<Device[]>([]);
const currentTopic = ref("");
const messageToSend = ref("");
const isConnected = ref(false);
const messages = ref<Message[]>([]);
const messagesContainer = ref<HTMLDivElement | null>(null);

// 格式化时间
const formatTime = (date: Date) => {
  return date.toLocaleTimeString("zh-CN", { hour12: false });
};

// 滚动到底部
const scrollToBottom = async () => {
  await nextTick();
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
  }
};

// 添加新的 refs 和数据
const fileInput = ref<HTMLInputElement | null>(null);
const scriptContent = ref<string>("");

// 触发文件选择对话框
const triggerFileSelect = () => {
  if (fileInput.value) {
    fileInput.value.click();
  }
};

// 处理文件选择
const handleFileSelect = (event: Event) => {
  const input = event.target as HTMLInputElement;
  if (input.files && input.files.length > 0) {
    const file = input.files[0];
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        // 验证是否为有效的 JSON
        JSON.parse(content);
        scriptContent.value = content;
        ElMessage.success("脚本加载成功");
      } catch (error) {
        ElMessage.error("JSON 文件格式错误");
      }
    };

    reader.readAsText(file);
    // 清空 input 的 value 以便下次选择相同文件也能触发 change 事件
    input.value = "";
  }
};

// 添加消息到列表
const addMessage = (
  topic: string,
  content: string,
  type: "sent" | "received"
) => {
  messages.value.push({
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    topic,
    content,
    type,
    timestamp: new Date(),
  });
  scrollToBottom();
};

// 获取设备列表
const fetchDevices = async () => {
  try {
    const response = await fetch("/api/mqtt/latest"); // 通过Vite代理
    const data = await response.json();
    devices.value = data.data || [];
    addMessage("系统", `获取到 ${devices.value.length} 个设备`, "received");
  } catch (error) {
    console.error("获取设备列表失败:", error);
    addMessage("系统", `获取设备列表失败: ${error.message}`, "received");
  }
};

// 订阅主题
const subscribeToTopic = async () => {
  if (!currentTopic.value.trim()) {
    addMessage("系统", "请选择或输入一个主题", "received");
    return;
  }
  const res = await window.electronAPI.mqtt.subscribe(currentTopic.value);
  console.log(res);
  addMessage("系统", `已订阅主题: ${currentTopic.value}`, "received");
};

// 发送消息
const sendMessage = () => {
  if (!messageToSend.value.trim() || !currentTopic.value.trim()) {
    ElMessage.warning("请输入消息内容和主题");
    return;
  }
  const topic = `down/${currentTopic.value.substring(3)}`;
  console.log(topic);
  window.electronAPI.mqtt
    .publish(topic, messageToSend.value)
    .then(() => {
      addMessage(currentTopic.value, messageToSend.value, "sent");
      messageToSend.value = "";
    })
    .catch((error) => {
      console.error("发送消息失败:", error);
      addMessage("系统", `发送失败: ${error.message}`, "received");
    });
};

onMounted(() => {
  const selectWrapper = document.querySelector(".el-select");
  if (selectWrapper) {
    selectWrapper.addEventListener("dragover", (e) => {
      e.preventDefault();
    });

    selectWrapper.addEventListener("drop", (e: any) => {
      e.preventDefault();
      if (e.dataTransfer?.files.length) {
        const file = e.dataTransfer.files[0];
        if (file.name.endsWith(".json")) {
          const reader = new FileReader();

          reader.onload = (ev) => {
            try {
              const content = ev.target?.result as string;
              JSON.parse(content);
              scriptContent.value = content;
              ElMessage.success("脚本加载成功");
            } catch (error) {
              ElMessage.error("JSON 文件格式错误");
            }
          };

          reader.readAsText(file);
        } else {
          ElMessage.error("请上传 JSON 格式的文件");
        }
      }
    });
  }
  try {
    // 连接到 MQTT
    window.electronAPI.mqtt
      .connect()
      .then(() => {
        isConnected.value = true;
        addMessage("系统", "MQTT 连接成功", "received");
      })
      .catch((error) => {
        console.error("MQTT连接失败:", error);
        addMessage("系统", `MQTT 连接失败: ${error.message}`, "received");
      });

    // 监听消息
    window.electronAPI.mqtt.onMessage((topic, message) => {
      addMessage(topic, message, "received");
    });

    // 获取设备列表
    fetchDevices();
  } catch (error) {
    console.error("初始化MQTT失败:", error);
    addMessage("系统", `初始化失败: ${error.message}`, "received");
  }
});
</script>

<style scoped>
:deep(.el-select) {
  width: 100%;
}
</style>
