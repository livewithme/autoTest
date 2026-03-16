import { app, BrowserWindow, ipcMain, shell, dialog, protocol } from "electron";
import path from "node:path";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { readFile, writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
import { extractKeyframes, captureFrame, transcode } from "./ffmpeg";
import { runMyTool } from "./ezip";
import { mainLogger } from "./logger";
import {
  connect,
  onMessage,
  subscribe,
  unsubscribe,
  getStatus,
  client,
  publish,
  onStatus,
} from "./mqtt";
// NOTE: 自定义命令行
ipcMain.handle("tool:run", async (_, args: string[]) => {
  try {
    const output = await runMyTool(args);
    return { success: true, data: output };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
});
/* 打开文件夹 */
ipcMain.handle("shell:openPath", (_, p: string) =>
  shell.openPath(path.dirname(p)),
);
// NOTE: 读取文件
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
    },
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
  },
);
/* 让渲染进程能弹出系统文件选择 */
ipcMain.handle("dialog:showOpenDialog", (_, opts) =>
  dialog.showOpenDialog(opts),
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
async function next() {
  // 如果队列空或达到最大并发，停止
  if (!queue.length || running >= MAX_PARALLEL) return;

  running++;
  const job = queue.shift()!;
  const task = tasks.get(job.id)!;

  task.status = "running";

  // 通知前端状态变更 (可选，如果需要实时进度更新)
  // win?.webContents.send('task-update', task);

  try {
    mainLogger.info(`[Task] Starting task ${task.id}`);

    // ✅ 使用 ffmpeg.ts 中封装好的 transcode 函数
    // 这会自动处理路径修正和权限问题
    await transcode(job.input, job.output);

    task.status = "success";
    task.output = job.output;
    mainLogger.info(`[Task] Finished task ${task.id}`);

    // 任务完成，resolve Promise
    job.resolve(task);
  } catch (error: any) {
    console.error(`[Task] Failed task ${task.id}:`, error);
    task.status = "error";

    // 即使失败也要 resolve (或者 reject，看你前端怎么处理)
    job.resolve(task);
  } finally {
    running--;
    // 递归处理下一个
    next();
  }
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
      `${path.parse(t.name).name}_out.mp4`,
    );
    queue.push({ id, input: t.filePath, output: out, resolve });

    const isWin = process.platform === "win32";
    if (!isWin) {
      // 添加命令行调用
      const ls = spawn("ls", ["-lh", "/usr"]);
      ls.stdout.on("data", (data) => {
        mainLogger.info(`输出: ${data}`);
      });

      ls.stderr.on("data", (data) => {
        mainLogger.error(`错误: ${data}`);
      });

      ls.on("close", (code) => {
        mainLogger.error(`子进程退出，退出码: ${code}`);
      });
    }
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
/* ====== ffmpeg helpers (exposed via ipc) ====== */
ipcMain.handle(
  "ffmpeg:extractKeyframes",
  async (_, inputPath: string, opts?: { outputDir?: string }) => {
    // validate input
    if (!inputPath) throw new Error("inputPath required");
    const files = await extractKeyframes(inputPath, opts);
    return files;
  },
);
ipcMain.handle(
  "ffmpeg:captureFrame",
  async (_, inputPath: string, timeSec: number, opts?: { output?: string }) => {
    if (!inputPath) throw new Error("inputPath required");
    const out = await captureFrame(inputPath, timeSec, opts);
    return out;
  },
);
ipcMain.handle(
  "ffmpeg:cropSegment",
  async (
    _,
    inputPath: string,
    startSec: number,
    durationSec: number,
    opts?: { output?: string },
  ) => {
    if (!inputPath) throw new Error("inputPath required");
    // call cropSegment exported from ffmpeg wrapper
    const { cropSegment } = await import("./ffmpeg");
    const out = await cropSegment(inputPath, startSec, durationSec, opts);
    return out;
  },
);

onMessage((topic: string, message: string) => {
  mainLogger.info("主进程收到MQTT消息，转发到渲染进程:", topic, message);
  // 将消息通过IPC发送到渲染进程
  if (win && !win.isDestroyed()) {
    win.webContents.send("mqtt:message", topic, message);
  }
});

onStatus((status: any) => {
  mainLogger.info("主进程收到MQTT状态变更，转发到渲染进程:", status);
  // 将状态变更通过IPC发送到渲染进程
  if (win && !win.isDestroyed()) {
    win.webContents.send("mqtt:status", status);
  }
});

// 设置回调监听
ipcMain.handle("mqtt:connect", async () => {
  try {
    await connect();
    // 不返回不可克隆的客户端对象，返回简单成功标识
    return { success: true };
  } catch (error) {
    console.error("MQTT连接失败:", error);
    return { success: false, error: (error as Error).message };
  }
});

ipcMain.handle("mqtt:publish", async (_, topic: string, message: string) => {
  try {
    const res = await publish(topic, message);
    return { success: true, code: res };
  } catch (e: any) {
    return { success: false, error: e?.message || String(e) };
  }
});

ipcMain.handle("mqtt:getClient", async () => {
  // 不直接返回客户端实例（不可克隆），返回连接状态
  return { connected: !!client && !!client.connected };
});

ipcMain.handle("mqtt:status", async () => {
  try {
    if (getStatus) {
      return { success: true, status: getStatus() };
    }
    return { success: false, error: "getStatus not available" };
  } catch (e: any) {
    return { success: false, error: e?.message || String(e) };
  }
});

ipcMain.handle("mqtt:subscribe", async (_, topic: string) => {
  return subscribe(topic);
});

ipcMain.handle("mqtt:unsubscribe", async (_, topic: string) => {
  return unsubscribe(topic);
});

ipcMain.handle("fetch", async (_, url: string, options?: RequestInit) => {
  try {
    const res = await fetch(url, options);
    const response = await res.json();
    return response;
  } catch (err: any) {
    return { result: 10000, message: err.message };
  }
});

ipcMain.handle("get-logs-path", async () => {
  return path.join(app.getPath("userData"), "logs");
});

// App info for renderer
ipcMain.handle("app:getInfo", () => {
  return {
    version: app.getVersion(),
    electron: process.versions.electron,
    platform: process.platform,
    arch: process.arch,
    isPackaged: app.isPackaged,
  };
});

// Auto-updater (optional)
let autoUpdater: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  autoUpdater = require("electron-updater").autoUpdater;
} catch (err) {
  console.warn("electron-updater not installed, auto-update disabled.", err);
}

const sendAutoUpdaterEvent = (event: string, data?: any) => {
  if (win && !win.isDestroyed()) {
    win.webContents.send(`autoUpdater:${event}`, data);
  }
};

if (autoUpdater) {
  autoUpdater.autoDownload = false;

  autoUpdater.on("checking-for-update", () =>
    sendAutoUpdaterEvent("checking-for-update"),
  );
  autoUpdater.on("update-available", (info: any) =>
    sendAutoUpdaterEvent("update-available", info),
  );
  autoUpdater.on("update-not-available", (info: any) =>
    sendAutoUpdaterEvent("update-not-available", info),
  );
  autoUpdater.on("error", (err: any) =>
    sendAutoUpdaterEvent("error", { message: err?.message || String(err) }),
  );
  autoUpdater.on("download-progress", (progress: any) =>
    sendAutoUpdaterEvent("download-progress", progress),
  );
  autoUpdater.on("update-downloaded", (info: any) =>
    sendAutoUpdaterEvent("update-downloaded", info),
  );
}

ipcMain.handle("autoUpdater:checkForUpdates", async () => {
  if (!autoUpdater) {
    return { success: false, error: "autoUpdater not configured" };
  }
  try {
    const res = await autoUpdater.checkForUpdates();
    return { success: true, result: res };
  } catch (error: any) {
    return { success: false, error: error?.message || String(error) };
  }
});

ipcMain.handle("autoUpdater:downloadUpdate", async () => {
  if (!autoUpdater) {
    return { success: false, error: "autoUpdater not configured" };
  }
  try {
    const res = await autoUpdater.downloadUpdate();
    return { success: true, result: res };
  } catch (error: any) {
    return { success: false, error: error?.message || String(error) };
  }
});

ipcMain.handle("autoUpdater:installAndQuit", () => {
  if (!autoUpdater) {
    return { success: false, error: "autoUpdater not configured" };
  }
  try {
    autoUpdater.quitAndInstall();
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error?.message || String(error) };
  }
});

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.js
//
process.env.DIST = path.join(__dirname, "../dist");
process.env.PUBLIC = app.isPackaged
  ? process.env.DIST
  : path.join(process.env.DIST, "../public");
process.env.VITE_PUBLIC = process.env.PUBLIC;

let win: BrowserWindow | null;
// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];

/* 1. 必须在 ready 之前注册，否则协议不生效 */
protocol.registerSchemesAsPrivileged([
  {
    scheme: "app",
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

function createWindow() {
  // 注册自定义协议
  protocol.registerFileProtocol("app", (request, callback) => {
    const url = request.url.substring(6); // 移除 "app://"
    let pathname = path.normalize(url);

    // 在开发模式下，从 public 目录提供服务
    // 在生产模式下，从 dist 目录提供服务
    let filePath: string;

    if (app.isPackaged) {
      // 生产模式：从 app.asar/dist 加载
      filePath = path.join(__dirname, "..", "dist", pathname);
    } else {
      // 开发模式：从 dist 目录加载
      filePath = path.join(process.env.DIST ?? "", pathname);
    }

    // 确保路径安全，防止目录遍历攻击
    if (
      !filePath.startsWith(
        app.isPackaged ? path.join(__dirname, "..") : (process.env.DIST ?? ""),
      )
    ) {
      console.error("非法路径访问:", filePath);
      callback({ error: -3 }); // ACCESS_DENIED
      return;
    }

    // 如果请求的是目录，默认返回 index.html
    if (filePath.endsWith(path.sep)) {
      filePath = path.join(filePath, "index.html");
    }

    // 检查文件是否存在
    fs.access(filePath, fs.constants.F_OK, (err) => {
      if (err) {
        console.error("文件不存在:", filePath);
        // 如果文件不存在，返回 index.html（用于 SPA 路由）
        const fallbackPath = path.join(
          app.isPackaged
            ? path.join(__dirname, "..", "dist")
            : (process.env.DIST ?? ""),
          "index.html",
        );
        callback({ path: fallbackPath });
      } else {
        callback({ path: filePath });
      }
    });
  });

  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC ?? "", "electron-vite.animate.svg"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true, // 确保启用 web 安全
    },
  });

  // Test active push message to Renderer-process.
  win.webContents.on("did-finish-load", () => {
    win?.webContents.send("main-process-message", new Date().toLocaleString());
  });

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
    // 开发模式下打开开发者工具
    // win.webContents.openDevTools();
  } else {
    // 生产模式使用 app 协议
    win.loadURL("app://./index.html");
  }
}

app.on("window-all-closed", async () => {
  win = null;
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("ready", createWindow);

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// 确保在应用退出时清理资源
app.on("before-quit", () => {
  // 清理任务队列
  tasks.clear();
  queue.length = 0;
});
