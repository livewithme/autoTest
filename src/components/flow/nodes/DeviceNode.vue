<template>
  <div class="device-node">
    <div class="node-header">
      <el-icon><Monitor /></el-icon>
      <span>设备节点</span>
    </div>
    <div class="node-content">
      <div class="device-info">{{ data.DEVICE }}</div>
      <div class="device-params">
        <span>延迟: {{ data.COMMAND_DELAY_SECONDS }}s</span>
        <span>超时: {{ data.COMMAND_EXECUTE_TIMEOUT }}s</span>
      </div>
    </div>
  </div>
  <Handle id="source" type="source" :position="Position.Right" />
</template>

<script setup>
import { Handle, Position, useVueFlow } from "@vue-flow/core";
defineProps({
  data: {
    type: Object,
    required: true,
  },
});
</script>

<style scoped>
.device-node {
  background: #fff;
  border: 2px solid #409eff;
  border-radius: 8px;
  padding: 12px;
  min-width: 200px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.node-header {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-weight: bold;
  color: #409eff;
}

.node-header .el-icon {
  margin-right: 6px;
}

.device-info {
  font-size: 12px;
  color: #666;
  margin-bottom: 6px;
  word-break: break-all;
}

.device-params {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #999;
}
</style>
