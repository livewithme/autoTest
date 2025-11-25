<template>
  <div class="action-node" :class="data.event_code">
    <div class="node-header">
      <!-- <el-icon><component :is="getIcon()" /></el-icon> -->
      <span>{{ data.des }}</span>
    </div>
    <div class="node-content">
      <div class="mac-address">{{ data.mac }}</div>
      <div v-if="data.message" class="message">{{ data.message }}</div>
      <div v-if="data.resource?.length" class="resource">
        <el-tag size="small" type="info">资源文件</el-tag>
      </div>
      <div>{{ data.name }}</div>
    </div>
  </div>
  <Handle id="target" type="target" :position="Position.Left" />
  <Handle id="source" type="source" :position="Position.Right" />
</template>

<script setup>
import { Handle, Position, useVueFlow } from "@vue-flow/core";
const props = defineProps({
  data: {
    type: Object,
    required: true,
  },
});

const getIcon = () => {
  const iconMap = {
    disconnect: "SwitchButton",
    connect: "Link",
    msg_notification: "Message",
    ota: "Upload",
    msg_find_phone_start: "Phone",
    msg_find_phone_stop: "Phone",
  };
  return iconMap[props.data.event_code] || "Circle";
};
</script>

<style scoped>
.action-node {
  background: #fff;
  border: 2px solid #67c23a;
  border-radius: 8px;
  padding: 12px;
  min-width: 180px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.action-node.disconnect {
  border-color: #f56c6c;
}

.action-node.ota {
  border-color: #e6a23c;
}

.node-header {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-weight: bold;
}

.node-header .el-icon {
  margin-right: 6px;
}

.mac-address {
  font-size: 12px;
  color: #666;
  margin-bottom: 4px;
}

.message {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
}

.resource {
  margin-top: 6px;
}
</style>
