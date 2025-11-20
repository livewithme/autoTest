import { app, BrowserWindow, ipcMain, shell, dialog } from "electron";
import path from "node:path";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { readFile, writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
import { FFmpegNativeWrapper } from "./ffmpeg";

const ffmpegWrapper = FFmpegNativeWrapper.getInstance();

/* 打开文件夹 */
ipcMain.handle("shell:openPath", (_, p: string) =>
  shell.openPath(path.dirname(p))
);
ipcMain.handle("fs:readFile", async (_, filePath: string) => {
  const buf = await readFile(filePath);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
});
// 1. 监听渲染器请求写文件
ipcMain.handle(
  "fs:writeBlob",
  async (
    _,
    {
      name, // 用户输入的任务名称（仅做文件名的一部分）
      buffer, // Uint8Array
      ext = "png",
    }
  ) => {
    // 2. 拼一个临时目录，例如：/tmp/electron-clip-tasks/
    const dir = join(tmpdir(), "electron-clip-tasks");
    // 创建文件夹
    await mkdir(dir, { recursive: true });

    // 3. 生成文件路径
    const fileName = `${name.trim()}-${Date.now()}.${ext}`;
    const filePath = join(dir, fileName);

    // 4. 写入磁盘
    await writeFile(filePath, Buffer.from(buffer));

    // 5. 返回绝对路径，供后续加入队列
    return filePath;
  }
);
/* 让渲染进程能弹出系统文件选择 */
ipcMain.handle("dialog:showOpenDialog", (_, opts) =>
  dialog.showOpenDialog(opts)
);
/* ====== 1. 队列与并发控制 ====== */
const MAX_PARALLEL = 2; // 默认并发
let running = 0;
const queue: Array<{
  id: string;
  input: string;
  output: string;
  resolve: (t: Task) => void;
}> = [];

interface Task {
  id: string;
  name: string;
  size: number;
  status: "waiting" | "running" | "success" | "error";
  output?: string;
  filePath: string;
}
const tasks = new Map<string, Task>();

/* ====== 2. 调度器 ====== */
function next() {
  if (!queue.length || running >= MAX_PARALLEL) return;
  running++;
  const job = queue.shift()!;
  const task = tasks.get(job.id)!;
  task.status = "running";
  const cp = spawn("ffmpeg", ["-i", job.input, job.output, "-y"], {
    windowsHide: true,
  });
  cp.on("close", (code) => {
    running--;
    task.status = code === 0 ? "success" : "error";
    task.output = job.output;
    job.resolve(task);
    next(); // 继续消费
  });
  cp.on("error", () => {
    running--;
    task.status = "error";
    job.resolve(task);
    next();
  });
}

/* ====== 3. ipc 接口 ====== */
ipcMain.handle("task:add", async (_, filePaths: string[]) => {
  filePaths.forEach((p) => {
    const stat = fs.statSync(p);
    const id = `${path.basename(p)}-${stat.size}-${Date.now()}`;
    tasks.set(id, {
      id,
      name: path.basename(p),
      size: stat.size,
      status: "waiting",
      filePath: p,
    });
  });
  return Array.from(tasks.values());
});

ipcMain.handle("task:remove", (_, id: string) => {
  tasks.delete(id);
  return Array.from(tasks.values());
});

ipcMain.handle("task:list", () => Array.from(tasks.values()));

ipcMain.handle("task:run", async (_, id: string) => {
  const t = tasks.get(id)!;
  if (t.status !== "waiting") return t;
  return new Promise<Task>((resolve) => {
    const out = path.join(
      app.getPath("downloads"),
      `${path.parse(t.name).name}_out.mp4`
    );
    queue.push({ id, input: t.filePath, output: out, resolve });
    next();
  });
});

ipcMain.handle("task:clear", () => {
  tasks.clear();
  queue.length = 0;
  running = 0;
  return [];
});

/* ====== 4. 动态改并发 ====== */
ipcMain.handle("task:setMaxParallel", (_, n: number) => {
  if (n > 0) (global as any).MAX_PARALLEL = n;
  return (global as any).MAX_PARALLEL || MAX_PARALLEL;
});
// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.js
// │
process.env.DIST = path.join(__dirname, "../dist");
process.env.PUBLIC = app.isPackaged
  ? process.env.DIST
  : path.join(process.env.DIST, "../public");

let win: BrowserWindow | null;
// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.PUBLIC, "electron-vite.animate.svg"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
  });

  // Test active push message to Renderer-process.
  win.webContents.on("did-finish-load", () => {
    win?.webContents.send("main-process-message", new Date().toLocaleString());
  });

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(process.env.DIST, "index.html"));
  }
}

app.on("window-all-closed", async () => {
  win = null;
  await ffmpegWrapper.cleanup();

  if (process.platform !== "darwin") {
    app.quit();
  }
});

// 注册 IPC 处理器
ipcMain.handle(
  "ffmpeg:extract-keyframes",
  async (event, videoPath: string, options?: any) => {
    try {
      const outputDir = await ffmpegWrapper.extractKeyFrames(
        videoPath,
        options
      );
      return { success: true, data: outputDir };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
);

ipcMain.handle(
  "ffmpeg:capture-frame",
  async (event, videoPath: string, time?: string) => {
    try {
      const outputPath = await ffmpegWrapper.captureFrame(videoPath, time);
      return { success: true, data: outputPath };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
);

ipcMain.handle(
  "ffmpeg:cut-clip",
  async (event, videoPath: string, startTime: string, duration: string) => {
    try {
      const outputPath = await ffmpegWrapper.cutClip(
        videoPath,
        startTime,
        duration
      );
      return { success: true, data: outputPath };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
);

ipcMain.handle(
  "ffmpeg:compress-video",
  async (event, videoPath: string, options?: any) => {
    try {
      const outputPath = await ffmpegWrapper.compressVideo(videoPath, options);
      return { success: true, data: outputPath };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
);

ipcMain.handle("ffmpeg:get-video-info", async (event, videoPath: string) => {
  try {
    const info = await ffmpegWrapper.getVideoInfo(videoPath);
    return { success: true, data: info };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
});

ipcMain.handle("ffmpeg:abort", async () => {
  ffmpegWrapper.abort();
  return { success: true };
});

ipcMain.handle("ffmpeg:cleanup", async () => {
  await ffmpegWrapper.cleanup();
  return { success: true };
});

app.on("before-quit", async () => {
  await ffmpegWrapper.cleanup();
});

app.whenReady().then(createWindow);
