<template>
  <div class="absolute w-full h-full flex flex-col justify-center">
    <div class="fixed top-4 right-6 z-50 cursor-pointer flex flex-row gap-2">
      <InteractiveHoverButton
        :class="hasFile ? 'opacity-100' : 'opacity-0'"
        @click="close"
        text="取消"
      />

      <InteractiveHoverButton
        :class="hasFile ? 'opacity-100' : 'opacity-0'"
        text="加入处理队列"
        @click="cropAndUpload"
      />
    </div>

    <!-- 未拖文件：仅 FileUpload -->
    <div
      v-if="!hasFile"
      class="absolute h-full w-full p-0 flex items-center justify-center"
    >
      <FileUpload
        class="relative w-full h-full rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800"
        @onChange="onFiles"
        upload-text="图片文件上传"
        description-text="拖拽或点击上传图片文件"
      >
        <FileUploadGrid class="absolute w-full h-full" />
      </FileUpload>
    </div>

    <!-- 拖入文件：左右布局 -->
    <div v-else class="flex h-full w-full gap-2 overflow-hidden">
      <!-- 左侧原图预览 -->
      <div
        class="flex-1 bg-gray-100 flex flex-col items-center justify-center p-6"
      >
        <!-- 外层窗口：固定 120×120 圆，负责“遮罩” -->
        <div
          class="overflow-hidden border-2 border-gray-300 rounded-2xl"
          :style="{ width: previews.w + 'px', height: previews.h + 'px' }"
        >
          <!-- 内层包裹：用返回的 div 样式（含 width/height/transform） -->
          <div
            v-if="previews.url"
            :style="previews.img"
            class="overflow-hidden"
          >
            <!-- 真正的 img：src 仍是原图，但容器已经 clip 好了 -->
            <img :src="previews.url" />
          </div>
        </div>
      </div>

      <!-- 右侧裁剪 -->
      <div class="flex-1 flex flex-col">
        <!-- ② vue-cropper 裁剪区 -->
        <vue-cropper
          ref="cropperRef"
          :img="state.img"
          :auto-crop="true"
          :fixed="true"
          :center-box="true"
          :info-true="true"
          :output-size="1"
          :enlarge="true"
          output-type="png"
          @realTime="preview"
          style="width: 100%; aspect-ratio: 1/1"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { VueCropper } from "vue-cropper";
import { ElMessage, ElMessageBox } from "element-plus";

const previews = ref({ url: "", img: "", w: 0, h: 0 });
const cropperRef = ref<InstanceType<typeof VueCropper>>();
const hasFile = ref(false);
const originUrl = ref("");
const state = reactive({
  img: "", // 支持 base64 / url / blob
});
/* 1. 拿到文件 */
function onFiles(files: any) {
  console.log("onFiles", files);
  const file = files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    console.log("reader.onload", e);
    state.img = e.target!.result as string;
    originUrl.value = e.target!.result as string;
    hasFile.value = true;
  };
  reader.readAsDataURL(file);
}

function preview(data: any) {
  console.log("preview", data);
  previews.value = data;
}

/* 2. 关闭并重置 */
function close() {
  hasFile.value = false;
  originUrl.value = "";
}

/* 3. 裁剪并上传 */
const cropAndUpload = async () => {
  // 先让用户输入任务名称
  const { value: taskName } = await ElMessageBox.prompt(
    "请输入任务名称",
    "加入处理队列",
    {
      confirmButtonText: "确认",
      cancelButtonText: "取消",
      inputPlaceholder: "名称",
    }
  ).catch(() => ({ value: "" }));

  if (!taskName || !taskName.trim()) {
    ElMessage.warning("名称不能为空");
    return;
  }
  cropperRef.value!.getCropBlob(async (blob: Blob) => {
    // 1. Blob → ArrayBuffer → Uint8Array
    const buffer = new Uint8Array(await blob.arrayBuffer());
    const filePath = await window.electronAPI.writeFile({
      name: taskName,
      buffer: buffer,
      ext: "png",
    });
    const taskId = await window.electronAPI.task.add([filePath]);
    console.log(taskId);
    ElMessage.success("任务添加成功");
    close();
  });
};
</script>
