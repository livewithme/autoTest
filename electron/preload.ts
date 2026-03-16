import { contextBridge, ipcRenderer } from "electron";
export const api = {
  task: {
    list: () => ipcRenderer.invoke("task:list"),
    add: (filePaths: string[]) => ipcRenderer.invoke("task:add", filePaths),
    remove: (id: string) => ipcRenderer.invoke("task:remove", id),
    clear: () => ipcRenderer.invoke("task:clear"),
    run: (id: string) => ipcRenderer.invoke("task:run", id),
    setMaxParallel: (n: number) => ipcRenderer.invoke("task:setMaxParallel", n),
  },
  shell: {
    openPath: (p: string) => ipcRenderer.invoke("shell:openPath", p),
  },
  dialog: {
    showOpenDialog: (opts: any) =>
      ipcRenderer.invoke("dialog:showOpenDialog", opts),
  },
  readFile: (p: string) =>
    ipcRenderer.invoke("fs:readFile", p) as Promise<ArrayBuffer>,
  writeFile: (p: { name: string; buffer: Uint8Array; ext?: string }) =>
    ipcRenderer.invoke("fs:writeBlob", p) as Promise<string>,
  ffmpeg: {
    extractKeyframes: (inputPath: string, opts?: { outputDir?: string }) =>
      ipcRenderer.invoke("ffmpeg:extractKeyframes", inputPath, opts) as Promise<
        string[]
      >,
    captureFrame: (
      inputPath: string,
      timeSec: number,
      opts?: { output?: string },
    ) =>
      ipcRenderer.invoke(
        "ffmpeg:captureFrame",
        inputPath,
        timeSec,
        opts,
      ) as Promise<string>,
    crop: (
      inputPath: string,
      startSec: number,
      durationSec: number,
      opts?: { output?: string },
    ) =>
      ipcRenderer.invoke(
        "ffmpeg:cropSegment",
        inputPath,
        startSec,
        durationSec,
        opts,
      ) as Promise<string>,
  },
  mqtt: {
    publish: (topic: string, message: string) =>
      ipcRenderer.invoke("mqtt:publish", topic, message),
    getClient: () => ipcRenderer.invoke("mqtt:getClient"),
    getStatus: () => ipcRenderer.invoke("mqtt:status"),
    connect: () => ipcRenderer.invoke("mqtt:connect"),
    onMessage: (listener: (topic: string, message: string) => void) => {
      const subscription = (
        _event: Electron.IpcRendererEvent,
        topic: string,
        message: string,
      ) => listener(topic, message);
      ipcRenderer.on("mqtt:message", subscription);
      return () => ipcRenderer.removeListener("mqtt:message", subscription);
    },
    onStatus: (listener: (status: any) => void) => {
      const subscription = (_event: Electron.IpcRendererEvent, status: any) =>
        listener(status);
      ipcRenderer.on("mqtt:status", subscription);
      return () => ipcRenderer.removeListener("mqtt:status", subscription);
    },
    subscribe: (topic: string | string[]) =>
      ipcRenderer.invoke("mqtt:subscribe", topic),
    unsubscribe: (topic: string | string[]) =>
      ipcRenderer.invoke("mqtt:unsubscribe", topic),
  },
  logger: {
    info: async (message: string, ...args: unknown[]) => {
      await ipcRenderer.invoke("log-info", message, ...args);
    },
    debug: async (message: string, ...args: unknown[]) => {
      await ipcRenderer.invoke("log-debug", message, ...args);
    },
    warn: async (message: string, ...args: unknown[]) => {
      await ipcRenderer.invoke("log-warn", message, ...args);
    },
    error: async (message: string, ...args: unknown[]) => {
      await ipcRenderer.invoke("log-error", message, ...args);
    },
    getLogPath: () => ipcRenderer.invoke("get-logs-path"),
    rotateLog: async () => {
      await ipcRenderer.invoke("log-rotate");
    },
    createMqttLogger: async (topic: string) => {
      return await ipcRenderer.invoke("mqtt-create-logger", topic);
    },
    mqttLog: async (topic: string, level: string, message: string) => {
      return await ipcRenderer.invoke("mqtt-log", topic, level, message);
    },
  },
  app: {
    getInfo: () => ipcRenderer.invoke("app:getInfo"),
  },
  autoUpdater: {
    checkForUpdates: () => ipcRenderer.invoke("autoUpdater:checkForUpdates"),
    downloadUpdate: () => ipcRenderer.invoke("autoUpdater:downloadUpdate"),
    installAndQuit: () => ipcRenderer.invoke("autoUpdater:installAndQuit"),
    onUpdateAvailable: (listener: (info: any) => void) => {
      const subscription = (_: Electron.IpcRendererEvent, info: any) =>
        listener(info);
      ipcRenderer.on("autoUpdater:update-available", subscription);
      return () =>
        ipcRenderer.removeListener(
          "autoUpdater:update-available",
          subscription,
        );
    },
    onUpdateNotAvailable: (listener: (info: any) => void) => {
      const subscription = (_: Electron.IpcRendererEvent, info: any) =>
        listener(info);
      ipcRenderer.on("autoUpdater:update-not-available", subscription);
      return () =>
        ipcRenderer.removeListener(
          "autoUpdater:update-not-available",
          subscription,
        );
    },
    onError: (listener: (error: any) => void) => {
      const subscription = (_: Electron.IpcRendererEvent, error: any) =>
        listener(error);
      ipcRenderer.on("autoUpdater:error", subscription);
      return () =>
        ipcRenderer.removeListener("autoUpdater:error", subscription);
    },
    onDownloadProgress: (listener: (progress: any) => void) => {
      const subscription = (_: Electron.IpcRendererEvent, progress: any) =>
        listener(progress);
      ipcRenderer.on("autoUpdater:download-progress", subscription);
      return () =>
        ipcRenderer.removeListener(
          "autoUpdater:download-progress",
          subscription,
        );
    },
    onUpdateDownloaded: (listener: (info: any) => void) => {
      const subscription = (_: Electron.IpcRendererEvent, info: any) =>
        listener(info);
      ipcRenderer.on("autoUpdater:update-downloaded", subscription);
      return () =>
        ipcRenderer.removeListener(
          "autoUpdater:update-downloaded",
          subscription,
        );
    },
  },
  fetch: async (url: string, options?: RequestInit) => {
    return await ipcRenderer.invoke("fetch", url, options);
  },
};
contextBridge.exposeInMainWorld("electronAPI", api);
export type ElectronAPI = typeof api;
function domReady(
  condition: DocumentReadyState[] = ["complete", "interactive"],
) {
  return new Promise((resolve) => {
    if (condition.includes(document.readyState)) {
      resolve(true);
    } else {
      document.addEventListener("readystatechange", () => {
        if (condition.includes(document.readyState)) {
          resolve(true);
        }
      });
    }
  });
}

const safeDOM = {
  append(parent: HTMLElement, child: HTMLElement) {
    if (!Array.from(parent.children).find((e) => e === child)) {
      parent.appendChild(child);
    }
  },
  remove(parent: HTMLElement, child: HTMLElement) {
    if (Array.from(parent.children).find((e) => e === child)) {
      parent.removeChild(child);
    }
  },
};

/**
 * https://tobiasahlin.com/spinkit
 * https://connoratherton.com/loaders
 * https://projects.lukehaas.me/css-loaders
 * https://matejkustec.github.io/SpinThatShit
 */
function useLoading() {
  const className = `loaders-css__square-spin`;
  // 更新样式，包含涟漪效果和原有旋转动画
  const styleContent = `
/* 增强版涟漪动画 */
@keyframes ripple-enhanced {
  0% {
    transform: translate(-50%, -50%) scale(0);
    opacity: 0.6;
  }
  50% {
    opacity: 0.3;
  }
  100% {
    transform: translate(-50%, -50%) scale(3);
    opacity: 0;
  }
}

/* 粒子效果 */
@keyframes float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-20px) rotate(180deg); }
}

.app-loading-wrap {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
  z-index: 9999;
  overflow: hidden;
}

.loading-content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 25px;
}

.ripple-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}

.ripple-circle {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 60vw;
  height: 60vw;
  border-radius: 50%;
  border: 3px solid;
  animation: ripple-enhanced 4s infinite linear;
}

.ripple-circle:nth-child(1) {
  border-color: rgba(255, 107, 107, 0.3);
  animation-delay: 0s;
}

.ripple-circle:nth-child(2) {
  border-color: rgba(78, 205, 196, 0.3);
  animation-delay: 1s;
}

.ripple-circle:nth-child(3) {
  border-color: rgba(45, 112, 255, 0.3);
  animation-delay: 2s;
}

.ripple-circle:nth-child(4) {
  border-color: rgba(255, 193, 7, 0.3);
  animation-delay: 3s;
}

.loading-text {
  color: white;
  font-family: 'Arial', sans-serif;
  font-size: 18px;
  font-weight: 300;
  letter-spacing: 3px;
  text-transform: uppercase;
  background: linear-gradient(90deg, #ff6b6b, #4ecdc4, #45b7d1);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 0.8; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.05); }
}

/* 背景粒子 */
.particle {
  position: absolute;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  animation: float 6s infinite ease-in-out;
}

.particle:nth-child(odd) {
  animation-delay: 0.5s;
}
`;
  const oStyle = document.createElement("style");
  const oDiv = document.createElement("div");

  oStyle.id = "app-loading-style";
  oStyle.innerHTML = styleContent;
  oDiv.className = "app-loading-wrap";
  oDiv.innerHTML = `
    <div class="ripple-background">
      <div class="ripple-circle"></div>
      <div class="ripple-circle"></div>
      <div class="ripple-circle"></div>
    </div>
    <div class="loading-content">
      <img src="/public/welcome.png" alt="Logo" class="${className}"/>
      <div class="loading-text">Loading...</div>
    </div>
  `;

  return {
    appendLoading() {
      safeDOM.append(document.head, oStyle);
      safeDOM.append(document.body, oDiv);
    },
    removeLoading() {
      safeDOM.remove(document.head, oStyle);
      safeDOM.remove(document.body, oDiv);
    },
  };
}

// ----------------------------------------------------------------------

const { appendLoading, removeLoading } = useLoading();
domReady().then(appendLoading);

window.onmessage = (ev) => {
  ev.data.payload === "removeLoading" && removeLoading();
};

setTimeout(removeLoading, 4999);
