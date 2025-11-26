<!-- src/App.vue -->
<template>
  <div
    class="h-screen bg-gray-50 text-gray-800 overflow-hidden flex flex-row relative"
  >
    <side-bar />
    <main class="flex-1 relative">
      <router-view />
    </main>
  </div>
</template>
