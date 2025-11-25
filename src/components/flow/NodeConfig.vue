<template>
  <div class="node-config">
    <div class="config-header">
      <h3>节点配置</h3>
      <el-button :icon="Close" @click="$emit('close')" circle size="small" />
    </div>

    <div class="config-content">
      <NodeForm
        :node-type="getNodeType()"
        :data="node.data"
        @submit="updateNode"
        @cancel="$emit('close')"
      />
    </div>
  </div>
</template>

<script setup>
import { Close } from "@element-plus/icons-vue";
import NodeForm from "./NodeForm.vue";

const props = defineProps({
  node: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["update", "close"]);

const flowStore = useFlowStore();

const getNodeType = () => {
  return flowStore.nodeTypes.find((nt) => nt.type === props.node.data.nodeType);
};

const updateNode = (data) => {
  emit("update", data);
};
</script>

<style scoped>
.node-config {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.config-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid #e4e7ed;
}

.config-header h3 {
  margin: 0;
  font-size: 16px;
}

.config-content {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
}
</style>
