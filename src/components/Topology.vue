<script setup>
import { h, ref } from "vue";
import { VueFlow, useVueFlow } from "@vue-flow/core";
import DropzoneBackground from "@/components/DropzoneBackground.vue";
import Sidebar from "@/components/SideBar.vue";
import useDragAndDrop from "@/components/useDnD";
import { useDialog } from "@/components/dialog/useDialog.js";
import Dialog from "@/components/dialog/Dialog.vue";

const dialog = useDialog();

const {
  onConnect,
  addEdges,
  onNodesChange,
  applyNodeChanges,
  onEdgesChange,
  applyEdgeChanges,
} = useVueFlow();

const { onDragOver, onDrop, onDragLeave, isDragOver } = useDragAndDrop();

const dialogMsg = (id) => {
  return h(
    "span",
    {
      style: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "8px",
      },
    },
    [`Are you sure?`, h("br"), h("span", `[ELEMENT_ID: ${id}]`)],
  );
};

onConnect(addEdges);

onNodesChange(async (changes) => {
  const nextChanges = [];
  for (const change of changes) {
    if (change.type === "remove") {
      const isConfirmed = await dialog.confirm(dialogMsg(change.id));
      if (isConfirmed) {
        nextChanges.push(change);
      }
    } else {
      nextChanges.push(change);
    }
  }
  applyNodeChanges(nextChanges);
});

onEdgesChange(async (changes) => {
  const nextChanges = [];

  for (const change of changes) {
    if (change.type === "remove") {
      const isConfirmed = await dialog.confirm(dialogMsg(change.id));

      if (isConfirmed) {
        nextChanges.push(change);
      }
    } else {
      nextChanges.push(change);
    }
  }

  applyEdgeChanges(nextChanges);
});

const nodes = ref([
  {
    id: "1",
    type: "input",
    data: { label: "Click me and" },
    position: { x: 0, y: 0 },
  },
  {
    id: "2",
    data: { label: `press 'Backspace' to delete me` },
    position: { x: 0, y: 100 },
  },
]);

const edges = ref([{ id: "e1-2", source: "1", target: "2" }]);
</script>

<template>
  <div class="dnd-flow" @drop="onDrop">
    <VueFlow
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      :nodes="nodes"
      :edges="edges"
      :apply-default="false"
      fit-view-on-init
    >
      <DropzoneBackground
        :style="{
          backgroundColor: isDragOver ? '#e7f3ff' : 'transparent',
          transition: 'background-color 0.2s ease',
        }"
      >
        <p v-if="isDragOver" class="center">可放入此区域</p>
      </DropzoneBackground>
      <Dialog />
    </VueFlow>

    <Sidebar />
  </div>
</template>

<style scoped>
.center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 24px;
  color: #999;
  pointer-events: none;
  z-index: 9;
}
.vue-flow__minimap {
  transform: scale(75%);
  transform-origin: bottom right;
}

.dnd-flow {
  flex-direction: column;
  display: flex;
  height: 100%;
}

.dnd-flow aside {
  color: #fff;
  font-weight: 700;
  border-right: 1px solid #eee;
  padding: 15px 10px;
  font-size: 12px;
  background: #10b981bf;
  -webkit-box-shadow: 0px 5px 10px 0px rgba(0, 0, 0, 0.3);
  box-shadow: 0 5px 10px #0000004d;
}

.dnd-flow aside .nodes > * {
  margin-bottom: 10px;
  cursor: grab;
  font-weight: 500;
  -webkit-box-shadow: 5px 5px 10px 2px rgba(0, 0, 0, 0.25);
  box-shadow: 5px 5px 10px 2px #00000040;
}

.dnd-flow aside .description {
  margin-bottom: 10px;
}

.dnd-flow .vue-flow-wrapper {
  flex-grow: 1;
  height: 100%;
}

@media screen and (min-width: 640px) {
  .dnd-flow {
    flex-direction: row;
  }

  .dnd-flow aside {
    min-width: 25%;
  }
}

@media screen and (max-width: 639px) {
  .dnd-flow aside .nodes {
    display: flex;
    flex-direction: row;
    gap: 5px;
  }
}

.dropzone-background {
  position: relative;
  height: 100%;
  width: 100%;
}

.dropzone-background .overlay {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
  pointer-events: none;
}
</style>
