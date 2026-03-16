<template>
  <div class="h-screen flex flex-col">
    <div
      class="flex items-center justify-between p-4 bg-white border-b border-gray-300"
    >
      <el-button type="primary" @click="goBack" :icon="ArrowLeft">
        返回列表
      </el-button>
      <div
        v-if="!renameVisible && flowName"
        @click="renameVisible = true"
        class="mx-4 cursor-pointer px-2 py-1 rounded hover:bg-gray-100 transition-colors"
      >
        {{ flowName }}
      </div>
      <el-input
        v-else
        ref="nameInput"
        v-model="flowName"
        size="small"
        class="name-input mx-4 text-lg border-none bg-transparent max-w-[50%]"
        @blur="submitName"
        @keyup.enter="submitName"
        placeholder="请输入名称"
      />
      <div>
        <el-button type="warning" @click="downloadJson">下载json</el-button>
        <el-button type="success" @click="saveFlow">保存流程</el-button>
      </div>
    </div>

    <div class="flex flex-1 overflow-hidden">
      <!-- 左侧节点面板 -->
      <div
        class="bg-white border-r border-gray-300 transition-all duration-300 overflow-hidden"
        :class="[panelCollapsed ? 'w-[50px]' : 'w-[250px]']"
      >
        <div
          class="flex items-center justify-between p-4 border-b border-gray-300 relative"
        >
          <h3 class="m-0 text-base" v-show="!panelCollapsed">节点类型</h3>
          <div
            class="absolute right-3 border-none flex items-center justify-center"
            :icon="panelCollapsed ? 'Expand' : 'Fold'"
            @click="panelCollapsed = !panelCollapsed"
            circle
            size="small"
          >
            <div
              v-if="!panelCollapsed"
              class="icon-[material-symbols--cancel-outline] w-7 h-7"
            ></div>
            <div
              v-else
              class="icon-[material-symbols--arrow-circle-right-outline] w-7 h-7"
            ></div>
          </div>
        </div>

        <div class="p-4" v-show="!panelCollapsed">
          <div
            v-for="nodeType in nodeTypes"
            :key="nodeType.type"
            class="flex items-center p-3 mb-2 bg-gray-100 rounded cursor-move transition-all hover:bg-gray-200 hover:translate-x-1"
            draggable="true"
            @dragstart="onDragStart($event, nodeType)"
          >
            <el-icon class="mr-2 text-base"
              ><component :is="nodeType.icon"
            /></el-icon>
            <span>{{ nodeType.name }}</span>
          </div>
        </div>
      </div>

      <!-- 画布区域 -->
      <div class="flex-1 bg-gray-100" @drop="onDrop" @dragover.prevent>
        <VueFlow
          v-model="nodes"
          v-model:edges="edges"
          :default-edge-options="{ type: 'smoothstep' }"
          @node-click="onNodeClick"
          @connect="onConnect"
          fit-view-on-init
        >
          <template #node-device="props">
            <DeviceNode :data="props.data" />
          </template>
          <template #node-action="props">
            <ActionNode :data="props.data" />
          </template>

          <Background />
          <Controls />
        </VueFlow>
      </div>

      <!-- 右侧配置面板 -->
      <div
        class="w-[300px] bg-white border-l border-gray-300 overflow-y-auto"
        v-if="selectedNode"
      >
        <NodeConfig
          :node="selectedNode"
          @update="updateNode"
          @close="selectedNode = null"
        />
      </div>
    </div>

    <!-- 节点配置弹窗 -->
    <el-dialog
      v-model="configDialog.visible"
      :title="configDialog.title"
      width="500px"
      @close="cancelAddNode"
    >
      <NodeForm
        :key="dialogKey"
        :node-type="configDialog.nodeType"
        :data="configDialog.formData"
        @submit="confirmAddNode"
        @cancel="cancelAddNode"
      />
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from "vue";
import { useRouter, useRoute } from "vue-router";
import { VueFlow } from "@vue-flow/core";
import { Background } from "@vue-flow/background";
import { Controls } from "@vue-flow/controls";
import { ArrowLeft } from "@element-plus/icons-vue";
import { useFlowStore } from "@/stores/flow";
import DeviceNode from "./nodes/DeviceNode.vue";
import ActionNode from "./nodes/ActionNode.vue";
import NodeConfig from "./NodeConfig.vue";
import NodeForm from "./NodeForm.vue";
import { ElMessage } from "element-plus";
import { useVueFlow } from "@vue-flow/core";
import { createFlow, getFlowDefinition } from "@/api/flow";
const { project, getNodes } = useVueFlow(); // 取出坐标转换函数
const router = useRouter();
const route = useRoute();
const flowStore = useFlowStore();

const flowName = ref("新建流程");
const nodes = ref([]);
const edges = ref([]);
const selectedNode = ref(null);
const panelCollapsed = ref(false);
const configDialog = ref({
  visible: false,
  title: "",
  nodeType: null,
  formData: null,
  position: null,
});

const nodeTypes = computed(() => flowStore.nodeTypes);
const renameVisible = ref(false);
const nameInput = ref(null);

function submitName() {
  if (flowName.value.trim() === "") {
    ElMessage.error("流程名称不能为空");
    return;
  }
  renameVisible.value = false;
  // 如果你想立即同步到后端，可以在这里调一个更新接口
}

watch(renameVisible, (v) => v && nextTick(() => nameInput.value.focus()));
const goBack = () => {
  router.push("/flow");
};
const onConnect = (params) => {
  console.log("onConnect", params);
  const targetEdges = edges.value.filter(
    (edge) => edge.target === params.target,
  );
  const sourceEdges = edges.value.filter(
    (edge) => edge.source === params.source,
  );
  if (params.sourceHandle === params.targetHandle) {
    ElMessage.error("不能连接相同节点");
    return;
  }
  if (targetEdges.length > 0) {
    ElMessage.error("只能添加一个连接");
    return; // 不添加新连接
  }
  if (sourceEdges.length > 0) {
    ElMessage.error("暂不支持多连接");
    return; // 不添加新连接
  }
  edges.value.push(params);
};
const onDragStart = (event, nodeType) => {
  event.dataTransfer.setData("application/vueflow", JSON.stringify(nodeType));
  event.dataTransfer.effectAllowed = "move";
};
const dialogKey = ref(Date.now()); // 初始值
const onDrop = (event) => {
  const data = event.dataTransfer.getData("application/vueflow");
  if (!data) return;

  const nodeType = JSON.parse(data);
  // 1. 获取鼠标在**屏幕**上的坐标
  const { clientX, clientY } = event;
  // 2. 获取画布容器的位置
  const rect = event.currentTarget.getBoundingClientRect();
  // 3. 转换成画布逻辑坐标
  const position = project({ x: clientX - rect.left, y: clientY - rect.top });

  configDialog.value = {
    visible: true,
    title: `添加${nodeType.name}`,
    nodeType,
    formData: { ...nodeType.defaultData },
    position,
  };
  dialogKey.value = Date.now(); // 更新 key 值
};

const confirmAddNode = (formData) => {
  const nodeType = configDialog.value.nodeType;
  const position = configDialog.value.position;

  const newNode = {
    id: `${nodeType.type}-${Date.now()}`,
    type: nodeType.type === "device" ? "device" : "action",
    position,
    data: {
      ...formData,
      nodeType: nodeType.type,
      label: nodeType.name,
    },
  };

  nodes.value.push(newNode);
  configDialog.value.visible = false;
  ElMessage.success("节点添加成功");
};

const cancelAddNode = () => {
  configDialog.value.visible = false;
};

const onNodeClick = (event, node) => {
  selectedNode.value = node;
};

const updateNode = (updatedData) => {
  if (selectedNode.value) {
    selectedNode.value.data = { ...selectedNode.value.data, ...updatedData };
    ElMessage.success("节点更新成功");
  }
};

const downloadJson = async () => {
  const deviceNode = nodes.value.find((n) => n.type === "device");
  if (!deviceNode) {
    ElMessage.error("请添加设备节点");
    return;
  }

  const actionNodes = getActionNodesInOrder();
  console.log("ID: ", route.params.id);
  const flowData = {
    id: route.params.id,
    ...deviceNode.data,
    MSG_COMMANDS: actionNodes.map((n) => n.data),
  };
  // 保存到后端或本地存储
  console.log("保存流程数据:", JSON.stringify(flowData));
  const jsonStr = JSON.stringify(flowData, null, 2);
  const blob = new Blob([jsonStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${flowName.value || "flow"}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

// 新增函数：根据连接顺序获取动作节点
// 修改后的函数：根据连接顺序获取动作节点（以device节点为起点）
const getActionNodesInOrder = () => {
  // 找到所有动作节点
  const allActionNodes = nodes.value.filter((n) => n.type === "action");
  console.log("allActionNodes:", allActionNodes);

  // 获取所有连接
  const connections = edges.value || [];
  console.log("connections:", connections);

  // 如果没有任何动作节点，直接返回空数组
  if (allActionNodes.length === 0) {
    return [];
  }

  // 构建邻接表
  const adjacencyMap = new Map();
  connections.forEach((edge) => {
    if (!adjacencyMap.has(edge.source)) {
      adjacencyMap.set(edge.source, []);
    }
    adjacencyMap.get(edge.source).push(edge.target);
  });

  // 找到设备节点（起始节点）
  const deviceNode = nodes.value.find((n) => n.type === "device");

  // 按连接顺序遍历节点
  const orderedNodes = [];
  const visited = new Set();

  // 如果存在设备节点，则从设备节点开始遍历
  if (deviceNode) {
    const traverse = (nodeId) => {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);

      // 只处理动作节点
      const node = nodes.value.find(
        (n) => n.id === nodeId && n.type === "action",
      );
      if (node) {
        orderedNodes.push(node);
      }

      // 继续遍历后续节点
      const nextNodes = adjacencyMap.get(nodeId) || [];
      nextNodes.forEach((nextNodeId) => {
        traverse(nextNodeId);
      });
    };

    // 从设备节点开始遍历
    traverse(deviceNode.id);

    // 添加未访问的节点（防止循环或孤立节点）
    allActionNodes.forEach((node) => {
      if (!visited.has(node.id)) {
        orderedNodes.push(node);
      }
    });
  } else {
    // 如果没有设备节点，返回原有顺序
    return allActionNodes;
  }

  return orderedNodes;
};

const saveFlow = async () => {
  const deviceNode = nodes.value.find((n) => n.type === "device");
  if (!deviceNode) {
    ElMessage.error("请添加设备节点");
    return;
  }

  const actionNodes = nodes.value.filter((n) => n.type === "action");
  console.log("ID: ", route.params.id);
  const flowData = {
    ...deviceNode.data,
    MSG_COMMANDS: actionNodes.map((n) => n.data),
    flow_diagram: {
      nodes: nodes.value
        .filter((n) => n.type === "device" || n.type === "action")
        .map((node) => ({
          id: node.id,
          type: node.type,
          position: node.position,
          data: node.data,
        })),
      edges: edges.value.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: edge.type,
      })),
    },
  };
  await createFlow({
    id: route.params.id || undefined,
    name: flowName.value,
    workflow_data: flowData,
  });
  // 保存到后端或本地存储
  console.log("保存流程数据:", JSON.stringify(flowData));
  ElMessage.success("流程保存成功");
  goBack();
};

onMounted(() => {
  if (route.params.id) {
    // 加载已有流程数据
    loadFlowData(route.params.id);
  }
});

const loadFlowData = async (id) => {
  console.log("加载流程数据，ID:", id);
  // 从后端加载流程数据
  if (id == null) return;
  const response = await getFlowDefinition(id);
  const flowData = response.data.workflow_data;
  flowName.value = response.data.name || "未命名流程";
  if (flowData.flow_diagram) {
    nodes.value = flowData.flow_diagram.nodes || [];
    edges.value = flowData.flow_diagram.edges || [];
  } else {
    nodes.value = [];
    edges.value = [];
  }
};
</script>

<style scoped>
.name-input :deep(.el-input__inner) {
  text-align: center;
}
</style>
