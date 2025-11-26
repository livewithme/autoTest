// src/utils/logger.ts
import { ipcMain } from "electron";
import log4js, { Logger as Log4jsLogger, Configuration } from "log4js";
import path from "path";
import { app } from "electron";
const isDev = !app.isPackaged;
export class UnifiedLogger {
  private initialized: boolean = false;
  private static instance: UnifiedLogger;

  public static getInstance(): UnifiedLogger {
    if (!UnifiedLogger.instance) {
      UnifiedLogger.instance = new UnifiedLogger();
    }
    return UnifiedLogger.instance;
  }

  private constructor() {
    this.init();
  }

  private init(): void {
    if (this.initialized) return;

    const logsDir = path.join(app.getPath("userData"), "logs");
    const logFilePath = path.join(logsDir, "app.log");

    const config: Configuration = {
      appenders: {
        out: { type: "stdout" },
        app: {
          type: "file",
          filename: logFilePath,
          maxLogSize: 10485760,
          backups: 3,
          compress: true,
          layout: {
            type: "pattern",
            pattern: "[%d{yyyy-MM-dd hh:mm:ss}] [%p] [%c] %m",
          },
        },
        dev: {
          type: "console",
          layout: {
            type: "pattern",
            pattern: "%[%d{yyyy-MM-dd hh:mm:ss} %p %c%] %m",
          },
        },
      },
      categories: {
        default: {
          appenders: ["out", "app", ...(isDev ? ["dev"] : [])],
          level: isDev ? "debug" : "info",
        },
        renderer: {
          appenders: ["out", "app", ...(isDev ? ["dev"] : [])],
          level: isDev ? "debug" : "info",
        },
        main: {
          appenders: ["out", "app", ...(isDev ? ["dev"] : [])],
          level: isDev ? "debug" : "info",
        },
      },
    };

    log4js.configure(config);
    this.initialized = true;
  }

  public getLogger(category: string = "default"): Log4jsLogger {
    return log4js.getLogger(category);
  }

  public shutdown(): Promise<void> {
    return new Promise((resolve) => {
      log4js.shutdown((error?: Error) => {
        if (error) {
          console.log("log4js shutdown error:", error);
        }
        resolve();
      });
    });
  }
}

// 单例实例
export const logger = UnifiedLogger.getInstance();

// 特定分类的日志器
export const mainLogger = logger.getLogger("main");
export const rendererLogger = logger.getLogger("renderer");
// 挂载到 electron 模块
ipcMain.handle("log-info", async (_, message: string) => {
  rendererLogger.info(message);
});
ipcMain.handle("log-error", async (_, message: string) => {
  rendererLogger.error(message);
});
ipcMain.handle("log-warn", async (_, message: string) => {
  rendererLogger.warn(message);
});
ipcMain.handle("log-debug", async (_, message: string) => {
  rendererLogger.debug(message);
});
