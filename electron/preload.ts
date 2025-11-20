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
      ipcRenderer.invoke("ffmpeg:extractKeyframes", inputPath, opts) as Promise<string[]>,
    captureFrame: (inputPath: string, timeSec: number, opts?: { output?: string }) =>
      ipcRenderer.invoke("ffmpeg:captureFrame", inputPath, timeSec, opts) as Promise<string>,
    crop: (inputPath: string, startSec: number, durationSec: number, opts?: { output?: string }) =>
      ipcRenderer.invoke("ffmpeg:cropSegment", inputPath, startSec, durationSec, opts) as Promise<string>,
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
