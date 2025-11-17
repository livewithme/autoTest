<script setup lang="ts">
import SnowfallBg from "@/components/SnowfallBg.vue";
import InteractiveHoverButton from "@/components/InteractiveHoverButton.vue";
import RippleButton from "@/components/RippleButton.vue";
import ShimmerButton from "@/components/ShimmerButton.vue";
import FileUpload from "@/components/FileUpload.vue";
import FileUploadGrid from "@/components/FileUploadGrid.vue";
import AnimatedCircularProgressBar from "@/components/AnimatedCircularProgressBar.vue";
import Book from "@/components/Book/Book.vue";
import BookHeader from "@/components/Book/BookHeader.vue";
import BookTitle from "@/components/Book/BookTitle.vue";
import BookDescription from "@/components/Book/BookDescription.vue";
import { ref, onMounted, onBeforeUnmount } from "vue";
const value = ref(0);

function handleIncrement(prev: number) {
  return prev === 100 ? 0 : prev + 10;
}

let interval: ReturnType<typeof setInterval>;

onMounted(() => {
  value.value = handleIncrement(value.value);
  interval = setInterval(() => {
    value.value = handleIncrement(value.value);
  }, 2000);
});

onBeforeUnmount(() => {
  if (interval) clearInterval(interval);
});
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
        <AnimatedCircularProgressBar
          class="w-20"
          :max="100"
          :min="0"
          :value="value"
        />
      </div>
      <div
        class="flex-1 flex h-full flex-col items-center justify-center overflow-hidden dark:bg-black"
      >
        <Book>
          <BookHeader>
            <heroicons:book-open-solid
              class="text-neutral-600 dark:text-neutral-400 w-5 h-5"
            />
          </BookHeader>
          <BookTitle>
            <h1>The Book</h1>
          </BookTitle>
          <BookDescription>
            <p>Hover me to animate!</p>
          </BookDescription>
        </Book>
        <div class="space-y-6 p-8 dark:bg-black">
          <FileUpload
            class="rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800"
          >
            <FileUploadGrid />
          </FileUpload>
        </div>
      </div>
    </div>
    <Dock class="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-10">
      <DockIcon>
        <Icon name="mdi:github" class="size-full" />
      </DockIcon>
      <DockSeparator />
      <DockIcon>
        <Icon name="logos:google-drive" class="size-full" />
      </DockIcon>
      <DockIcon>
        <Icon name="logos:notion-icon" class="size-full" />
      </DockIcon>
      <DockIcon>
        <Icon name="logos:whatsapp-icon" class="size-full" />
      </DockIcon>
    </Dock>
  </div>
</template>
