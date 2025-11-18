<template>
  <!-- 顶部悬浮关闭 -->
  <div
    v-if="hasFile"
    class="fixed top-4 right-6 z-50 bg-white rounded-full shadow-lg p-2 cursor-pointer hover:bg-gray-100 transition-opacity duration-200"
    :class="hasFile ? 'opacity-100' : 'opacity-0'"
    @click="close"
  >
    <svg class="w-6 h-6 text-gray-700">…</svg>
  </div>

  <!-- 未拖文件：仅 FileUpload -->
  <div
    v-if="!hasFile"
    class="absolute h-full w-full p-0 flex items-center justify-center"
  >
    <FileUpload
      class="relative w-full h-full rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800"
      @onChange="onFiles"
    >
      <FileUploadGrid class="absolute w-full h-full" />
    </FileUpload>
  </div>

  <!-- 拖入文件：左右布局 -->
  <div v-else class="flex h-full w-full gap-2">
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
        <div v-if="previews.url" :style="previews.img" class="overflow-hidden">
          <!-- 真正的 img：src 仍是原图，但容器已经 clip 好了 -->
          <img :src="previews.url" />
        </div>
      </div>

      <div class="mt-4 flex justify-end gap-3">
        <el-button @click="close">取消</el-button>
        <el-button type="primary" @click="cropAndUpload">裁剪并上传</el-button>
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
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { VueCropper } from "vue-cropper";
import { ElMessage } from "element-plus";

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
function cropAndUpload() {
  cropperRef.value!.getCropBlob(async (blob: Blob) => {
    const file = new File([blob], "avatar.png", { type: "image/png" });
    const fd = new FormData();
    fd.append("file", file);
    await fetch("/api/upload", { method: "POST", body: fd });
    ElMessage.success("上传成功");
    close();
  });
}
</script>
