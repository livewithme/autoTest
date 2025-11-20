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
    // 视频信息获取
    getVideoInfo: (videoPath: string) =>
      ipcRenderer.invoke("ffmpeg:get-video-info", videoPath),

    // 关键帧提取
    extractKeyframes: (
      videoPath: string,
      options?: {
        interval?: number;
        outputDir?: string;
        onProgress?: (progress: number) => void;
      }
    ) => ipcRenderer.invoke("ffmpeg:extract-keyframes", videoPath, options),

    // 视频截图
    captureFrame: (videoPath: string, time?: string) =>
      ipcRenderer.invoke("ffmpeg:capture-frame", videoPath, time),

    // 视频裁剪
    cutClip: (videoPath: string, startTime: string, duration: string) =>
      ipcRenderer.invoke("ffmpeg:cut-clip", videoPath, startTime, duration),

    // 视频压缩
    compressVideo: (
      videoPath: string,
      options?: {
        crf?: number;
        scale?: string;
        preset?: string;
        outputPath?: string;
        onProgress?: (progress: number) => void;
      }
    ) => ipcRenderer.invoke("ffmpeg:compress-video", videoPath, options),

    // 批量处理
    batchProcess: (
      tasks: Array<{
        id: string;
        type: "extract" | "compress" | "cut" | "thumbnail";
        inputPath: string;
        outputPath?: string;
        options?: any;
      }>
    ) => ipcRenderer.invoke("ffmpeg:batch-process", tasks),

    // 工具方法
    getVersion: () => ipcRenderer.invoke("ffmpeg:get-version"),
    abort: () => ipcRenderer.invoke("ffmpeg:abort"),
    cleanup: () => ipcRenderer.invoke("ffmpeg:cleanup"),
    dispose: () => ipcRenderer.invoke("ffmpeg:dispose"),

    // 进度监听（如果需要实时进度）
    onProgress: (
      callback: (data: { taskId: string; progress: number }) => void
    ) => ipcRenderer.on("ffmpeg:progress", (event, data) => callback(data)),

    // 任务完成监听
    onComplete: (
      callback: (data: { taskId: string; outputPath: string }) => void
    ) => ipcRenderer.on("ffmpeg:complete", (event, data) => callback(data)),

    // 错误监听
    onError: (callback: (data: { taskId: string; error: string }) => void) =>
      ipcRenderer.on("ffmpeg:error", (event, data) => callback(data)),

    // 移除监听器
    removeAllListeners: (channel: string) =>
      ipcRenderer.removeAllListeners(channel),
  },
};
contextBridge.exposeInMainWorld("electronAPI", api);
export type ElectronAPI = typeof api;
function domReady(
  condition: DocumentReadyState[] = ["complete", "interactive"]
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
  const styleContent = `
@keyframes square-spin {
  25% { transform: perspective(100px) rotateX(180deg) rotateY(0); }
  50% { transform: perspective(100px) rotateX(180deg) rotateY(180deg); }
  75% { transform: perspective(100px) rotateX(0) rotateY(180deg); }
  100% { transform: perspective(100px) rotateX(0) rotateY(0); }
}
.${className} > div {
  animation-fill-mode: both;
  width: 50px;
  height: 50px;
  background: #fff;
  animation: square-spin 3s 0s cubic-bezier(0.09, 0.57, 0.49, 0.9) infinite;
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
  background: #282c34;
  z-index: 9;
}
    `;
  const oStyle = document.createElement("style");
  const oDiv = document.createElement("div");

  oStyle.id = "app-loading-style";
  oStyle.innerHTML = styleContent;
  oDiv.className = "app-loading-wrap";
  oDiv.innerHTML = `<div class="${className}"><div></div></div>`;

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
