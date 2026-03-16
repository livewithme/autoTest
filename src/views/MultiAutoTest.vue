<template>
  <div class="flex h-screen bg-gray-50">
    <!-- 主界面 -->
    <div class="flex-1 p-4">
      <div v-for="instance in instances" :key="instance.id">
        <AutoTest
          v-show="instance.id === currentInstanceId"
          :instanceId="instance.id"
          :initialStatus="instance.status"
          @status-update="(status) => updateInstanceStatus(instance.id, status)"
        />
      </div>
      <div
        v-if="!currentInstanceId"
        class="flex items-center justify-center h-full text-gray-500"
      >
        请选择或创建一个AutoTest实例
      </div>
    </div>

    <!-- 右侧悬浮列表 -->
    <div
      class="w-80 bg-white shadow-lg border-l border-gray-200 p-4 overflow-y-auto"
    >
      <div class="flex justify-between items-center mb-4">
        <h3 class="text-lg font-semibold">AutoTest 实例</h3>
        <el-button type="primary" size="small" @click="addInstance">
          <div class="icon-[material-symbols--add]"></div>
          新增
        </el-button>
      </div>

      <div class="space-y-3">
        <div
          v-for="instance in instances"
          :key="instance.id"
          class="border border-gray-200 rounded-lg p-3 cursor-pointer transition-all hover:shadow-md"
          :class="
            instance.id === currentInstanceId ? 'ring-2 ring-blue-500' : ''
          "
          @click="selectInstance(instance.id)"
        >
          <div class="flex justify-between items-start mb-2">
            <div class="flex-1 min-w-0">
              <div class="text-sm font-medium text-gray-900 truncate">
                实例 {{ instance.id }}
              </div>
              <div class="text-xs text-gray-500 truncate">
                {{ instance.status?.currentScript || "未选择脚本" }}
              </div>
            </div>
            <el-button
              type="danger"
              size="mini"
              @click.stop="removeInstance(instance.id)"
              class="ml-2"
            >
              <div class="icon-[material-symbols--delete]"></div>
            </el-button>
          </div>

          <div class="flex items-center mb-2">
            <div
              class="w-2 h-2 rounded-full mr-2"
              :class="
                instance.status?.isConnected ? 'bg-green-500' : 'bg-red-500'
              "
            ></div>
            <span class="text-xs text-gray-600">
              {{ instance.status?.isConnected ? "已连接" : "未连接" }}
            </span>
          </div>

          <div class="text-xs text-gray-500 truncate">
            主题: {{ instance.status?.currentTopic || "未订阅" }}
          </div>

          <div v-if="instance.status?.lastMessage" class="mt-2">
            <div class="text-xs text-gray-400">最后消息:</div>
            <div class="text-xs text-gray-700 truncate">
              {{ instance.status.lastMessage.content }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, onUnmounted } from "vue";
import AutoTest from "./AutoTest.vue";

defineOptions({ name: "MultiAutoTest" });

interface Message {
  id: string;
  topic: string;
  content: string;
  type: "sent" | "received" | "alert";
  timestamp: Date;
}

interface InstanceStatus {
  isConnected: boolean;
  currentTopic: string;
  currentScript: string | null;
  messages: Message[];
  devices: any[];
  scriptDatas: any[];
  currentScriptData: any;
  originalMacAddress: string;
  filteredDevices: any[];
  messageToSend: string;
  stateRunning: boolean;
  currentIdx: number;
  lastMessage: Message | null;
}

interface Instance {
  id: string;
  status: InstanceStatus;
}

const instances = ref<Instance[]>([]);
const currentInstanceId = ref<string | null>(null);
let instanceCounter = 1;

// 全局保存最新的 MQTT / 状态数据，用于新实例初始化
const globalStatus = ref<InstanceStatus | null>(null);

// 添加新实例
const addInstance = () => {
  const newId = `instance-${instanceCounter++}`;

  // 新实例默认使用当前全局状态（如果已有连接/配置，则继承）
  const base = globalStatus.value;
  const defaultStatus: InstanceStatus = {
    isConnected: base?.isConnected ?? false,
    currentTopic: "",
    currentScript: null,
    messages: [], // 新实例消息从空开始
    devices: base?.devices ? [...base.devices] : [],
    scriptDatas: base?.scriptDatas ? [...base.scriptDatas] : [],
    currentScriptData: null,
    originalMacAddress: "",
    filteredDevices: [],
    messageToSend: "",
    stateRunning: false,
    currentIdx: 0,
    lastMessage: null,
  };

  instances.value.push({
    id: newId,
    status: defaultStatus,
  });
  if (!currentInstanceId.value) {
    currentInstanceId.value = newId;
  }
};

// 选择实例
const selectInstance = (id: string) => {
  currentInstanceId.value = id;
};

// 删除实例
const removeInstance = (id: string) => {
  const index = instances.value.findIndex((inst) => inst.id === id);
  if (index !== -1) {
    instances.value.splice(index, 1);
    if (currentInstanceId.value === id) {
      currentInstanceId.value =
        instances.value.length > 0 ? instances.value[0].id : null;
    }
  }
};

// 更新实例状态
const updateInstanceStatus = (instanceId: string, status: InstanceStatus) => {
  const instance = instances.value.find((inst) => inst.id === instanceId);
  if (instance) {
    instance.status = { ...instance.status, ...status };
  }

  // 将最新状态记为全局基础，供新实例使用
  globalStatus.value = { ...globalStatus.value, ...status };
};

onMounted(() => {
  // 初始化时创建一个实例
  if (instances.value.length === 0) {
    addInstance();
  }
});

onUnmounted(() => {
  // 清理工作
});
</script>
