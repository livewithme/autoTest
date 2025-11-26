// src/utils/logger.ts
import { ipcMain } from "electron";
import log4js, { Logger as Log4jsLogger, Configuration } from "log4js";
import path from "path";
import { app } from "electron";
const isDev = !app.isPackaged;

// 存储MQTT特定日志记录器的Map
const mqttLoggers = new Map<string, Log4jsLogger>();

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

  // 添加手动触发日志轮转的方法
  public async rotateLogs(): Promise<void> {
    // 获取appender并手动触发轮转
    const loggerInstance = log4js.getLogger("default");
    // 通过写入大量日志来强制触发轮转
    for (let i = 0; i < 1000; i++) {
      loggerInstance.info("LOG ROTATION TRIGGER MESSAGE - ".repeat(100));
    }
    // 给一点时间让轮转完成
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  // 为MQTT创建专用日志记录器
  public createMqttLogger(topic: string): Log4jsLogger {
    // 清理topic中的特殊字符，防止文件名非法
    const sanitizedTopic = topic.replace(/[^a-zA-Z0-9\-_.]/g, "_");
    const loggerKey = `${sanitizedTopic}_${new Date().getTime()}`;

    // 如果已经存在该logger，先移除
    if (mqttLoggers.has(loggerKey)) {
      return mqttLoggers.get(loggerKey)!;
    }

    const logsDir = path.join(app.getPath("userData"), "logs");
    const logFileName = `mqtt_${loggerKey}.log`;
    const logFilePath = path.join(logsDir, logFileName);

    // 添加新的appender到log4js配置
    const mqttAppenderName = `mqtt-${loggerKey}`;
    log4js.configure({
      appenders: {
        out: { type: "stdout" },
        app: {
          type: "file",
          filename: path.join(logsDir, "app.log"),
          maxLogSize: 10485760,
          backups: 3,
          compress: true,
          layout: {
            type: "pattern",
            pattern: "[%d{yyyy-MM-dd hh:mm:ss}] [%p] [%c] %m",
          },
        },
        [mqttAppenderName]: {
          type: "file",
          filename: logFilePath,
          maxLogSize: 5242880, // 5MB
          backups: 5,
          compress: true,
          layout: {
            type: "pattern",
            pattern: "[%d{yyyy-MM-dd hh:mm:ss}] [%p] [%c] %m",
          },
        },
        dev: isDev ? { type: "console" } : { type: "stdout" },
      },
      categories: {
        default: {
          appenders: [
            "out",
            "app",
            ...(isDev ? ["dev"] : []),
            mqttAppenderName,
          ],
          level: "debug",
        },
        [`mqtt-${loggerKey}`]: {
          appenders: [mqttAppenderName],
          level: "debug",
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
    });

    const logger = log4js.getLogger(`mqtt-${loggerKey}`);
    mqttLoggers.set(loggerKey, logger);

    return logger;
  }

  // 获取MQTT日志记录器
  public getMqttLogger(topic: string): Log4jsLogger | null {
    for (const [key, logger] of mqttLoggers.entries()) {
      if (key.startsWith(topic.replace(/[^a-zA-Z0-9\-_.]/g, "_"))) {
        return logger;
      }
    }
    return null;
  }

  // 清理MQTT日志记录器
  public clearMqttLoggers(): void {
    mqttLoggers.clear();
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

// 添加手动触发日志轮转的IPC处理
ipcMain.handle("log-rotate", async () => {
  await logger.rotateLogs();
  return { success: true };
});

// 添加MQTT日志记录器创建的IPC处理
ipcMain.handle("mqtt-create-logger", async (_, topic: string) => {
  try {
    const mqttLogger = logger.createMqttLogger(topic);
    mqttLogger.info("[MQTT] logger created");
    return { success: true, loggerKey: topic };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
});

ipcMain.handle(
  "mqtt-log",
  async (_, topic: string, level: string, message: string) => {
    try {
      const mqttLogger = logger.getMqttLogger(topic);
      if (mqttLogger) {
        switch (level) {
          case "info":
            mqttLogger.info(message);
            break;
          case "warn":
            mqttLogger.warn(message);
            break;
          case "error":
            mqttLogger.error(message);
            break;
          case "debug":
            mqttLogger.debug(message);
            break;
          default:
            mqttLogger.info(message);
        }
        return { success: true };
      } else {
        return { success: false, error: "Logger not found for topic" };
      }
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
);
