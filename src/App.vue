<script setup lang="ts">
import SnowfallBg from "@/components/SnowfallBg.vue";
import InteractiveHoverButton from "@/components/InteractiveHoverButton.vue";
import RippleButton from "@/components/RippleButton.vue";
import ShimmerButton from "@/components/ShimmerButton.vue";
import FileUpload from "@/components/FileUpload.vue";
import FileUploadGrid from "@/components/FileUploadGrid.vue";
</script>

<template>
  <div class="relative h-screen w-screen overflow-hidden">
    <SnowfallBg class="absolute h-full w-full" color="black" />
    <div
      class="absolute h-full w-full bg-transparent flex flex-row overflow-hidden"
    >
      <div
        class="flex-1 flex h-full flex-col justify-center items-center gap-2 overflow-hidden"
      >
        <h1>Test</h1>
        <InteractiveHoverButton text="转换" />
        <RippleButton> Text </RippleButton>
        <ShimmerButton
          class="shadow-2xl h-12"
          shimmer-color="white"
          shimmer-size="2px"
          shimmer-duration="1500ms"
        >
          <span
            class="whitespace-pre-wrap text-center text-sm font-medium leading-none tracking-tight text-white lg:text-lg dark:from-white dark:to-slate-900/10"
          >
            Text Button
          </span>
        </ShimmerButton>
      </div>
      <div
        class="flex-1 flex h-full flex-col items-center justify-center overflow-hidden dark:bg-black"
      >
        <div class="space-y-6 p-8 dark:bg-black">
          <FileUpload
            class="rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800"
          >
            <FileUploadGrid />
          </FileUpload>
        </div>
      </div>
    </div>
  </div>
</template>
