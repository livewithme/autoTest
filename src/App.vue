<!-- src/App.vue -->
<template>
  <div
    class="h-screen bg-gray-50 text-gray-800 overflow-hidden flex flex-row relative"
  >
    <div
      class="w-16 flex flex-col justify-start items-center border-r-gray border-r-1 pt-4 gap-2"
    >
      <router-link to="/">
        <div
          class="w-14 h-14 bg-amber flex flex-col justify-center items-center"
        >
          <div
            class="icon-[material-symbols--home-rounded] w-8 h-8"
            :class="$route.path === '/' ? 'text-blue-600' : 'text-gray-600'"
          ></div>
          <div
            class="text-sm font-semibold scale-80"
            :class="$route.path === '/' ? 'text-blue-600' : 'text-gray-600'"
          >
            首页
          </div>
        </div>
      </router-link>

      <router-link to="/flow">
        <div
          class="w-14 h-14 bg-amber flex flex-col justify-center items-center"
        >
          <div
            class="icon-[material-symbols--flowchart-outline-sharp] w-8 h-8"
            :class="$route.path === '/flow' ? 'text-blue-600' : 'text-gray-600'"
          ></div>
          <div
            class="text-sm font-semibold scale-80"
            :class="$route.path === '/flow' ? 'text-blue-600' : 'text-gray-600'"
          >
            流程图
          </div>
        </div>
      </router-link>

      <router-link to="/list">
        <div
          class="w-14 h-14 bg-amber flex flex-col justify-center items-center"
        >
          <div
            class="icon-[material-symbols--format-list-bulleted-rounded] w-8 h-8"
            :class="$route.path === '/list' ? 'text-blue-600' : 'text-gray-600'"
          ></div>
          <div
            class="text-sm font-semibold scale-80"
            :class="$route.path === '/list' ? 'text-blue-600' : 'text-gray-600'"
          >
            ezips
          </div>
        </div>
      </router-link>

      <router-link to="/png">
        <div
          class="w-14 h-14 bg-amber flex flex-col justify-center items-center"
        >
          <div
            class="icon-[material-symbols--file-png] w-8 h-8"
            :class="$route.path === '/png' ? 'text-blue-600' : 'text-gray-600'"
          ></div>
          <div
            class="text-sm font-semibold scale-80"
            :class="$route.path === '/png' ? 'text-blue-600' : 'text-gray-600'"
          >
            ezips
          </div>
        </div>
      </router-link>

      <router-link to="/video">
        <div
          class="w-14 h-14 bg-amber flex flex-col justify-center items-center"
        >
          <div
            class="icon-[material-symbols-light--video-library] w-8 h-8"
            :class="
              $route.path === '/video' ? 'text-blue-600' : 'text-gray-600'
            "
          ></div>
          <div
            class="text-sm font-semibold scale-80"
            :class="
              $route.path === '/video' ? 'text-blue-600' : 'text-gray-600'
            "
          >
            ezips
          </div>
        </div>
      </router-link>

      <router-link to="/about">
        <div
          class="w-14 h-14 bg-amber flex flex-col justify-center items-center"
        >
          <div
            class="icon-[material-symbols--settings] w-8 h-8"
            :class="
              $route.path === '/about' ? 'text-blue-600' : 'text-gray-600'
            "
          ></div>
          <div
            class="text-sm font-semibold scale-80"
            :class="
              $route.path === '/about' ? 'text-blue-600' : 'text-gray-600'
            "
          >
            ezips
          </div>
        </div>
      </router-link>
    </div>
    <main class="flex-1 relative">
      <router-view />
    </main>
  </div>
</template>
