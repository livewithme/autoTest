<template>
  <div class="flex flex-col h-screen bg-gray-50 p-4 pl-0">
    <div
      class="flex justify-between items-center mb-4 pb-2 border-b border-gray-200"
    >
      <div class="ml-2">自动化测试日志</div>
      <div class="flex items-center">
        <div
          class="w-3 h-3 rounded-full mr-2"
          :class="isConnected ? 'bg-green-500' : 'bg-red-500'"
        ></div>
        <span class="text-sm text-gray-600">
          {{ isConnected ? "已连接" : "未连接" }}
        </span>
        <el-button class="ml-2" title="流程" @click="toFlowPage">
          <div class="icon-[material-symbols--flowchart-outline-sharp]"></div>
        </el-button>
        <el-button class="ml-2" title="图表">
          <div class="icon-[material-symbols--stacked-bar-chart]"></div>
        </el-button>
        <el-button class="ml-2" title="日志文件列表">
          <div class="icon-[solar--folder-with-files-outline]"></div>
        </el-button>
        <el-button class="ml-2" title="设置" @click="toSettingPage">
          <div class="icon-[material-symbols--settings-outline]"></div>
        </el-button>
      </div>
    </div>

    <div
      ref="messagesContainer"
      class="flex-1 overflow-y-auto p-4 bg-white rounded-lg shadow mb-4 scrollbar scrollbar-thin ml-2"
    >
      <div
        v-for="message in messages"
        :key="message.id"
        class="mb-4 last:mb-0"
        :class="
          message.type === 'alert'
            ? 'text-center'
            : message.type === 'sent'
              ? 'text-right'
              : 'text-left'
        "
      >
        <div v-if="message.type === 'alert'" class="text-sm scale-70">
          {{ message.content }}
        </div>
        <div
          v-else
          class="inline-block max-w-xs md:max-w-md lg:max-w-lg rounded-lg p-3"
          :class="getMessageClass(message)"
        >
          <div class="text-xs font-semibold text-gray-500 mb-1 truncate">
            {{ message.topic }}
          </div>
          <div
            class="text-sm font-semibold whitespace-normal break-all"
            :class="hasEventError(message.content) ? 'text-red-600' : ''"
          >
            {{ message.content }}
          </div>
          <div class="text-xs font-semibold text-gray-400 mt-1">
            {{ formatTime(message.timestamp) }}
          </div>
        </div>
      </div>
    </div>

    <div class="bg-white p-4 rounded-lg shadow ml-2">
      <div class="flex mb-3 items-center">
        <label class="mr-2 text-gray-700 whitespace-nowrap">执行脚本:</label>
        <el-select
          v-model="currentScript"
          filterable
          allow-create
          default-first-option
          placeholder="请选择或拖入Json脚本"
          class="flex-1"
          @change="handleScriptChange"
        >
          <el-option
            v-for="device in scriptDatas"
            :key="device.id"
            :label="`${device.name}`"
            :value="device.device"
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
        <el-button @click="stopExecutor" class="ml-2" title="停止">
          <div class="icon-[material-symbols--stop-circle]"></div>
        </el-button>
        <el-button
          type="primary"
          @click="executeScript"
          :loading="stateRunning"
          class="ml-2"
        >
          执行
        </el-button>
      </div>
      <div class="flex mb-3 items-center" v-if="originalMacAddress">
        <label class="mr-2 text-gray-700 whitespace-nowrap">设备MAC:</label>
        <el-select
          v-model="originalMacAddress"
          filterable
          placeholder="请选择新MAC地址"
          class="flex-1"
          @change="onSelectedMacChange"
        >
          <el-option
            v-for="device in filteredDevices"
            :key="device.mac"
            :label="`${device.mac} (${device.model}/${device.solution})`"
            :value="device.mac"
          />
        </el-select>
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

        <el-button @click="fetchDevices" class="ml-2" title="刷新设备列表">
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
import { ref, onMounted, onUnmounted, nextTick } from "vue";
import { Refresh } from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";
import ReplyAwaiter from "@/utils/ReplyAwaiter";
import { getAllWatches } from "@/api/flow"; // 导入getAllWatches函数
import { useRouter } from "vue-router";

// 定义props和emits
const props = defineProps<{
  instanceId?: string;
  initialStatus?: any;
}>();

const emit = defineEmits<{
  "status-update": [status: any];
}>();

const PUB_TOPIC = ref("");
const SUB_TOPIC = ref("");
const COMMAND_DELAY_SECONDS = ref(5);
const COMMAND_EXECUTE_TIMEOUT = ref(60);
const REPEAT_TIMES = ref(100);
const QOS = ref(2);
const base = import.meta.env.VITE_API_BASE;

interface Device {
  model: string;
  solution: string;
  topic: string;
  ip: string;
  updated_at: string;
  mac?: string; // 添加mac字段
}

interface Message {
  id: string;
  topic: string;
  content: string;
  type: "sent" | "received" | "alert";
  timestamp: Date;
}

// 新增：MAC地址替换相关变量
const originalMacAddress = ref(props.initialStatus?.originalMacAddress || "");
const filteredDevices = ref<any[]>(props.initialStatus?.filteredDevices || []);

const devices = ref<Device[]>(props.initialStatus?.devices || []);
const scriptDatas = ref<any[]>(props.initialStatus?.scriptDatas || []);
const currentTopic = ref(props.initialStatus?.currentTopic || "");
const messageToSend = ref(props.initialStatus?.messageToSend || "");
const isConnected = ref(props.initialStatus?.isConnected || false);
const messages = ref<Message[]>(props.initialStatus?.messages || []);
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
const currentScript = ref<string | null>(
  props.initialStatus?.currentScript || null,
);
// 触发文件选择对话框
const triggerFileSelect = () => {
  if (fileInput.value) {
    fileInput.value.click();
  }
};
const handleScriptChange = async (event: any) => {
  const data = scriptDatas.value.find((item) => {
    return item.device === event;
  });

  if (data) {
    jsonData.value = data.workflow_data;

    // 尝试从jsonData中提取MAC地址
    originalMacAddress.value = extractMacAddress(jsonData.value);
    console.log("originalMacAddress:", originalMacAddress.value);
    if (originalMacAddress.value) {
      // 加载与原始MAC相同model和solution的设备
      await loadFilteredDevices();
    }

    loadScript();
  }
};
const router = useRouter();

const toFlowPage = async () => {
  try {
    await router.push({ path: "/flow" });
  } catch (e) {
    console.error("跳转失败", e);
  }
};
const toSettingPage = async () => {
  try {
    await router.push({ path: "/setting" });
  } catch (e) {
    console.error("跳转失败", e);
  }
};

// 新增：加载过滤后的设备列表
const loadFilteredDevices = async () => {
  try {
    const response = await getAllWatches();
    console.log("所有设备列表:", response);
    const allDevices = response.data.items || [];

    // 从原始MAC地址中提取model和solution
    if (originalMacAddress.value) {
      const targetDevice = allDevices.find(
        (d: any) => d.mac === originalMacAddress.value,
      );
      if (targetDevice) {
        const model = targetDevice.model;
        const solution = targetDevice.solution;

        // 过滤出与原始MAC具有相同model和solution的设备
        filteredDevices.value = allDevices.filter(
          (device: any) =>
            device.model === model && device.solution === solution,
        );
      }
    }
  } catch (error) {
    console.error("获取设备列表失败:", error);
    ElMessage.error("获取设备列表失败");
  }
};

// 新增：当选择的新MAC地址改变时的处理
const onSelectedMacChange = (newMac: string) => {
  if (newMac && jsonData.value) {
    // 更新jsonData中的MAC地址
    updateJsonDataMacAddress(jsonData.value, originalMacAddress.value, newMac);
  }
};

// 新增：递归更新JSON数据中的MAC地址
const updateJsonDataMacAddress = (obj: any, oldMac: string, newMac: string) => {
  for (const key in obj) {
    if (typeof obj[key] === "object" && obj[key] !== null) {
      updateJsonDataMacAddress(obj[key], oldMac, newMac);
    } else if (typeof obj[key] === "string" && obj[key] === oldMac) {
      // 只有当字符串完全匹配旧MAC地址时才替换
      obj[key] = newMac;
    }
  }
};

// 新增：从JSON数据中提取MAC地址
const extractMacAddress = (obj: any): string => {
  const macs = obj.MSG_COMMANDS.map((n: any) => {
    return n.mac;
  });
  console.log("extractMacAddress:", macs);
  if (macs.length > 0) return macs[0];

  return "";
};
// 处理文件选择
const handleFileSelect = (event: Event) => {
  const input = event.target as HTMLInputElement;
  if (input.files && input.files.length > 0) {
    const file = input.files[0];
    currentScript.value = file.name;
    parseJsonFile(file);
  }
};
const currentReplyAwaiter = ref<ReplyAwaiter | null>(null);
const jsonData = ref<any>(props.initialStatus?.currentScriptData || null);
const stateRunning = ref(props.initialStatus?.stateRunning || false);
const stopExecutor = async () => {
  if (stateRunning.value) {
    stateRunning.value = false;
    if (currentReplyAwaiter.value) {
      currentReplyAwaiter.value.cancel();
    }
  } else {
    ElMessage.warning("脚本未开始、运行已停止");
  }
};

const loadScript = () => {
  console.log("订阅topic:", jsonData.value.DEVICE);
  currentTopic.value = `up/${jsonData.value.DEVICE}`;
  ElMessage.success("脚本加载成功");
};

const parseJsonFile = (file: File) => {
  const reader = new FileReader();

  reader.onload = (e) => {
    try {
      const content = e.target?.result as string;
      console.log("文件内容:", content);
      // 验证是否为有效的 JSON
      jsonData.value = JSON.parse(content);
      loadScript();
    } catch (error) {
      ElMessage.error("JSON 文件格式错误");
    }
  };
  reader.readAsText(file);
};

// 判断消息内容是否包含event_error字段
const hasEventError = (content: string): boolean => {
  try {
    const parsed = JSON.parse(content);
    return (
      parsed.hasOwnProperty("event_error") &&
      parsed.event_error !== null &&
      parsed.event_error !== undefined
    );
  } catch (e) {
    // 如果不是有效的JSON，返回false
    return false;
  }
};

// 获取消息容器的CSS类
const getMessageClass = (message: Message) => {
  const baseClasses =
    message.type === "sent"
      ? "bg-blue-100 text-blue-800 rounded-tr-none"
      : "bg-gray-100 text-gray-800 rounded-tl-none";

  // 如果是接收的消息且包含event_error，则添加红色边框
  if (message.type === "received" && hasEventError(message.content)) {
    return baseClasses + " border border-red-500";
  }

  return baseClasses;
};
const currentIdx = ref(props.initialStatus?.currentIdx || 0);

// 当切换实例时，更新内部状态（v-show 切换时 props 会更新，但 setup 初始化不会重置）
watch(
  () => props.initialStatus,
  (newStatus) => {
    if (!newStatus) return;
    isConnected.value = newStatus.isConnected;
    currentTopic.value = newStatus.currentTopic;
    currentScript.value = newStatus.currentScript;
    messages.value = newStatus.messages || [];
    devices.value = newStatus.devices || [];
    scriptDatas.value = newStatus.scriptDatas || [];
    jsonData.value = newStatus.currentScriptData;
    originalMacAddress.value = newStatus.originalMacAddress;
    filteredDevices.value = newStatus.filteredDevices || [];
    messageToSend.value = newStatus.messageToSend || "";
    stateRunning.value = newStatus.stateRunning;
    currentIdx.value = newStatus.currentIdx;
  },
  { immediate: true },
);

// MQTT初始化标志
const MQTT_GLOBAL_KEY = "__ezipTools_mqtt_initialized";
const getGlobalMqttInitialized = () => (window as any)[MQTT_GLOBAL_KEY];
const setGlobalMqttInitialized = () => {
  (window as any)[MQTT_GLOBAL_KEY] = true;
};

// 全局事件处理器
const handleMqttMessage = (event: CustomEvent) => {
  const { topic, message } = event.detail;
  if (topic !== currentTopic.value) {
    return;
  }
  addMessage(topic, message, "received");
  window.electronAPI.logger.mqttLog(
    topic,
    "info",
    `[PUB][${currentIdx.value}][${topic}]:${message}`,
  );
  if (currentReplyAwaiter.value) {
    const mes = JSON.parse(message);
    console.log(
      "Received message for ReplyAwaiter:",
      mes,
      currentReplyAwaiter.value.getEventCode(),
      mes.event_code == currentReplyAwaiter.value.getEventCode(),
    );
    if (mes.event_code == currentReplyAwaiter.value.getEventCode()) {
      currentReplyAwaiter.value.feed(mes);
    } else {
      window.electronAPI.logger.mqttLog(
        topic,
        "warn",
        `[PUB][${currentIdx.value}][${topic}]:ignore ${message}`,
      );
    }
  }
  emitInstanceStatusUpdate(); // 消息状态变化时更新父组件
};

// 监听全局MQTT状态变化事件
const handleMqttStatus = (event: CustomEvent) => {
  const { status } = event.detail;
  console.log("MQTT状态变化:", status);
  let message = status.reason || status.error;
  if (!message)
    switch (status.state) {
      case "connecting":
        isConnected.value = false;
        message = `正在连接到 ${status.host}:${status.port}...`;
        break;
      case "connected":
        isConnected.value = true;
        message = "MQTT 连接成功";
        if (currentTopic.value) subscribeToTopic();
        break;
      case "disconnected":
        isConnected.value = false;
        message = "MQTT 连接已断开";
        break;
      case "offline":
        isConnected.value = false;
        message = "MQTT 离线";
        break;
      case "reconnecting":
        message = "MQTT 正在重连...";
        break;
      case "error":
        isConnected.value = false;
        message = "MQTT 错误: " + status.error;
        break;
    }
  addMessage("系统", message, "alert");
  emitInstanceStatusUpdate(); // 状态变化时更新父组件
};

const executeScript = async () => {
  if (stateRunning.value) {
    return ElMessage.warning("脚本正在运行中");
  }
  const loggerResult = await window.electronAPI.logger.createMqttLogger(
    currentTopic.value,
  );
  if (!loggerResult.success) {
    window.electronAPI.logger.error("Failed to create MQTT logger");
  }
  // 1. 订阅topic 消息
  subscribeToTopic();
  ElMessage.success("订阅成功");
  console.log("executeScript");
  stateRunning.value = true;
  PUB_TOPIC.value = `down/${jsonData.value.DEVICE}`;
  SUB_TOPIC.value = `up/${jsonData.value.DEVICE}`;
  COMMAND_DELAY_SECONDS.value = jsonData.value.COMMAND_DELAY_SECONDS || 5;
  COMMAND_EXECUTE_TIMEOUT.value = jsonData.value.COMMAND_EXECUTE_TIMEOUT || 60;
  REPEAT_TIMES.value = jsonData.value.REPEAT_TIMES || 100;
  QOS.value = jsonData.value.QOS || 2;
  for (
    let roundIdx = 0;
    roundIdx < REPEAT_TIMES.value; // 修改条件，避免多执行一轮
    roundIdx++
  ) {
    console.log(`开始第 ${roundIdx + 1} 轮`);
    if (!stateRunning.value) {
      ElMessage.warning("脚本运行已停止");
      window.electronAPI.logger.mqttLog(
        currentTopic.value,
        "error",
        "[AUTO-TEST] Script execution cancelled.",
      );
      return;
    }
    window.electronAPI.logger.mqttLog(
      currentTopic.value,
      "info",
      `========== 第 ${roundIdx + 1}/${REPEAT_TIMES.value} 轮开始 ==========`,
    );
    for (let idx = 0; idx < jsonData.value.MSG_COMMANDS.length; idx++) {
      currentIdx.value = idx;
      if (!stateRunning.value) {
        ElMessage.warning("脚本运行已停止");
        window.electronAPI.logger.mqttLog(
          currentTopic.value,
          "error",
          "[AUTO-TEST] Script execution cancelled.",
        );
        return;
      }
      const pld = jsonData.value.MSG_COMMANDS[idx];
      // 替换mac地址
      if (originalMacAddress.value) {
        pld.mac = originalMacAddress.value;
      }
      const payloadJson = JSON.stringify(pld);
      try {
        await window.electronAPI.mqtt.publish(PUB_TOPIC.value, payloadJson);
        addMessage(PUB_TOPIC.value, payloadJson, "sent");
        console.log(`发送成功: ${PUB_TOPIC.value} ${payloadJson}`);
        window.electronAPI.logger.mqttLog(
          currentTopic.value,
          "info",
          `[SUB][${currentIdx.value}][${PUB_TOPIC.value}]:${payloadJson}`,
        );
      } catch (error) {
        addMessage(PUB_TOPIC.value, payloadJson, "sent");
        window.electronAPI.logger.mqttLog(
          currentTopic.value,
          "error",
          `[SUB][${currentIdx.value}][${PUB_TOPIC.value}]:${payloadJson} ${error}`,
        );
      }

      // 创建 ReplyAwaiter 实例
      currentReplyAwaiter.value = new ReplyAwaiter(pld.event_code);
      const needWaitTime = pld.wait_time || COMMAND_EXECUTE_TIMEOUT.value;

      try {
        // 等待回复
        await currentReplyAwaiter.value.wait(needWaitTime * 1000);
        currentReplyAwaiter.value = null;
        await sleep(COMMAND_DELAY_SECONDS.value * 1000);
      } catch (error: any) {
        currentReplyAwaiter.value = null;
        window.electronAPI.logger.mqttLog(
          currentTopic.value,
          "warn",
          `[AUTO-TEST][${currentIdx.value}][${currentTopic.value}]:${payloadJson} ${error?.message}`,
        );
      }
    }
    window.electronAPI.logger.mqttLog(
      currentTopic.value,
      "info",
      `========== 第 ${roundIdx + 1}/${REPEAT_TIMES.value} 轮结束 ==========`,
    );
  }
  stateRunning.value = false;
};

const sleep = async (ms: number) => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

// 添加消息到列表
const addMessage = (
  topic: string,
  content: string,
  type: "sent" | "received" | "alert",
) => {
  messages.value.push({
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    topic,
    content,
    type,
    timestamp: new Date(),
  });
  scrollToBottom();

  // 通知父组件更新实例状态
  emitInstanceStatusUpdate();
};

// 通知父组件更新实例状态
const emitInstanceStatusUpdate = () => {
  const status = {
    isConnected: isConnected.value,
    currentTopic: currentTopic.value,
    currentScript: currentScript.value,
    messages: messages.value,
    devices: devices.value,
    scriptDatas: scriptDatas.value,
    currentScriptData: jsonData.value,
    originalMacAddress: originalMacAddress.value,
    filteredDevices: filteredDevices.value,
    messageToSend: messageToSend.value,
    stateRunning: stateRunning.value,
    currentIdx: currentIdx.value,
    lastMessage: messages.value[messages.value.length - 1] || null,
  };
  emit("status-update", status);
};

// 获取设备列表
const fetchScript = async () => {
  try {
    const response = await window.electronAPI.fetch(`${base}/workflows/`);
    scriptDatas.value = response.data || [];
    addMessage("系统", `获取到 ${scriptDatas.value.length} 个脚本`, "alert");
  } catch (error: any) {
    console.error("获取脚本列表失败:", error);
    addMessage("系统", `获取脚本列表失败: ${error.message}`, "received");
  }
};

// 获取设备列表
const fetchDevices = async () => {
  await fetchScript();
  try {
    const response = await window.electronAPI.fetch(`${base}/mqtt/latest`); // 通过Vite代理
    devices.value = response.data || [];
    addMessage("系统", `获取到 ${devices.value.length} 个设备`, "alert");
  } catch (error: any) {
    console.error("获取设备列表失败:", error);
    addMessage("系统", `获取脚本列表失败: ${error.message}`, "alert");
  }
};

// 订阅主题
const subscribeToTopic = async () => {
  if (!currentTopic.value.trim()) {
    addMessage("系统", "请选择或输入一个主题", "alert");
    return;
  }
  await window.electronAPI.mqtt.subscribe(currentTopic.value);
  addMessage("系统", `已订阅主题: ${currentTopic.value}`, "alert");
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
          currentScript.value = file.name;
          parseJsonFile(file);
        } else {
          ElMessage.error("请上传 JSON 格式的文件");
        }
      }
    });
  }
  // 只在第一次初始化时设置MQTT（所有实例共享）
  if (!getGlobalMqttInitialized()) {
    setGlobalMqttInitialized();
    try {
      // 连接到 MQTT
      window.electronAPI.mqtt
        .connect()
        .then(() => {
          isConnected.value = true;
          addMessage("系统", "MQTT 连接成功", "alert");
          emitInstanceStatusUpdate(); // 连接状态变化时更新父组件
        })
        .catch((error) => {
          console.error("MQTT连接失败:", error);
          addMessage("系统", `MQTT 连接失败: ${error.message}`, "alert");
        });

      // 监听消息
      window.electronAPI.mqtt.onMessage((topic, message) => {
        // 通过全局事件广播消息给所有实例
        window.dispatchEvent(
          new CustomEvent("mqtt-message", {
            detail: { topic, message },
          }),
        );
      });

      // 监听MQTT状态变化
      window.electronAPI.mqtt.onStatus((status: any) => {
        // 通过全局事件广播状态变化给所有实例
        window.dispatchEvent(
          new CustomEvent("mqtt-status", {
            detail: { status },
          }),
        );
      });

      // 获取设备列表
      fetchDevices();
    } catch (error: any) {
      console.error("初始化MQTT失败:", error);
      addMessage("系统", `初始化失败: ${error.message}`, "alert");
    }
  }

  // 添加全局事件监听器
  window.addEventListener("mqtt-message", handleMqttMessage as EventListener);
  window.addEventListener("mqtt-status", handleMqttStatus as EventListener);
});

onUnmounted(() => {
  // 清理全局事件监听器
  window.removeEventListener(
    "mqtt-message",
    handleMqttMessage as EventListener,
  );
  window.removeEventListener("mqtt-status", handleMqttStatus as EventListener);
});
</script>

<style scoped>
:deep(.el-select) {
  width: 100%;
}
</style>
