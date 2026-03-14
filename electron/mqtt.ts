// 修改后的 mqtt.ts
// import { createRequire } from "module";
import { EventEmitter } from "events";
import { mainLogger } from "./logger";
const mqtt = require("mqtt") as typeof import("mqtt");

const BROKER_HOST = process.env.MQTT_HOST || "10.23.10.196";
const BROKER_PORT = Number(process.env.MQTT_PORT || 1883);
const BROKER_PROTOCOL = process.env.MQTT_PROTOCOL || "mqtt"; // mqtt or mqtts
let client: any = null;
let reconnectTimeout: NodeJS.Timeout | null = null;
let reconnectDelay = 8000; // 初始重连延迟8秒
const MAX_RECONNECT_DELAY = 64000; // 最大重连延迟64秒

// 生成一次客户端ID，在应用生命周期内保持不变
const clientId = "electron-mqtt-client-" + require("crypto").randomUUID();

// 创建全局事件发射器用于消息传递
const messageEmitter = new EventEmitter();

// 连接选项
const options: any = {
  reconnectPeriod: 0, // 禁用自动重连，我们自己实现更精确的控制
  connectTimeout: 10000, // 10秒连接超时
  keepalive: 20, // 心跳包间隔20秒
  clean: true,
  resubscribe: true, // 重连后自动重新订阅
};

mainLogger.info(
  `MQTT options: ${JSON.stringify(
    options
  )}. Broker: ${BROKER_PROTOCOL}://${BROKER_HOST}:${BROKER_PORT}`
);

async function connect(): Promise<void> {
  // // 使用 Node 的 require 在运行时加载 mqtt，避免打包或浏览器版本在模块加载时触发对 navigator 的引用
  // const require = createRequire(import.meta.url);
  // const mqtt = require("mqtt");

  // 清除之前的重连定时器
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }

  // 如果已有连接，先结束它
  if (client) {
    client.end(true);
  }

  mainLogger.info(
    `正在连接到 MQTT 服务器: ${BROKER_PROTOCOL}://${BROKER_HOST}:${BROKER_PORT}`
  );
  mainLogger.info(`MQTT Client ID: ${clientId}`);
  
  try {
    client = mqtt.connect({
      host: BROKER_HOST,
      port: BROKER_PORT,
      protocol: BROKER_PROTOCOL as any,
      ...options,
      clientId: clientId,
    });
  } catch (e) {
    const errMsg = (e as any)?.stack ? (e as any).stack : String(e);
    mainLogger.error("mqtt.connect threw:", errMsg);
    // schedule reconnect
    handleDisconnect();
    return;
  }

  const c = client as any;

  c.on("connect", () => {
    mainLogger.info("[MQTT] MQTT 已连接");
    mainLogger.info("[MQTT] Connected with Client ID:", c.options.clientId);
    // 重置重连延迟
    reconnectDelay = 8000;
    messageEmitter.emit("status", {
      state: "connected",
      host: BROKER_HOST,
      port: BROKER_PORT,
    });
  });

  c.on("error", (error: any) => {
    messageEmitter.emit("status", { state: "error", error: error.message });
    mainLogger.error(
      "MQTT 连接错误:",
      error && error.stack ? error.stack : error,
      "Client ID:", c.options.clientId
    );
    handleDisconnect();
  });

  c.on("close", (e: any) => {
    messageEmitter.emit("status", {
      state: "disconnected",
      reason: JSON.stringify(e),
    });
    mainLogger.info("[MQTT] MQTT 连接已关闭", JSON.stringify(e));
    // 添加更详细的日志信息
    if(client && client.options) {
      mainLogger.info("[MQTT] 关闭时使用的Client ID:", client.options.clientId);
    }
    handleDisconnect();
  });

  c.on("disconnect", (packet: any) => {
    messageEmitter.emit("status", {
      state: "disconnected",
      reason: "server_disconnect",
    });
    // 记录断开连接的详细信息
    mainLogger.info("[MQTT] MQTT 服务器断开连接，断开包:", packet ? JSON.stringify(packet) : 'no packet');
    mainLogger.info("[MQTT] 断开连接时的Client ID:", c.options.clientId);
    handleDisconnect();
  });

  c.on("message", (topic: string, message: Buffer) => {
    mainLogger.info("[MQTT] MQTT 收到消息:", topic, message.toString());
    // 使用事件发射器发送消息
    messageEmitter.emit("message", topic, message.toString());
  });

  c.on("offline", () => {
    messageEmitter.emit("status", { state: "offline" });
    mainLogger.info("[MQTT] MQTT 离线");
    handleDisconnect();
  });

  // expose status via emitter
  messageEmitter.emit("status", {
    state: "connecting",
    host: BROKER_HOST,
    port: BROKER_PORT,
  });

  // 添加额外的事件监听
  c.on("reconnect", () => {
    messageEmitter.emit("status", { state: "reconnecting" });
    mainLogger.info("[MQTT] MQTT 正在重连...");
  });
}

// 提供当前连接状态
function getStatus() {
  return {
    connected: !!client && !!client.connected,
    reconnectDelay,
  };
}

function handleDisconnect(): void {
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
  }

  mainLogger.info(`将在 ${reconnectDelay / 1000} 秒后尝试重新连接...`);
  messageEmitter.emit("status", {
    state: "reconnecting",
    reason: `将在 ${reconnectDelay / 1000} 秒后尝试重新连接...`,
  });
  reconnectTimeout = setTimeout(() => {
    connect();
    // 指数增长重连间隔，直到达到最大值
    reconnectDelay = Math.min(reconnectDelay * 2, MAX_RECONNECT_DELAY);
  }, reconnectDelay);
}

function publish(topic: string, message: string): Promise<number> {
  return new Promise((resolve) => {
    if (client != null && client.connected) {
      client.publish(topic, message, { qos: 2 }, (err: any) => {
        if (err) {
          console.error("发布消息时出错:", err);
          resolve(-2);
        } else {
          mainLogger.info("[MQTT] 已发布消息:", topic, message);
          resolve(0);
        }
      });
    } else {
      console.error("MQTT 客户端未连接");
      resolve(-1);
    }
  });
}

// 添加订阅方法
function subscribe(topic: string | string[]): Promise<void> {
  mainLogger.info("[MQTT] 订阅:", topic);
  return new Promise((resolve, reject) => {
    if (client && client.connected) {
      client.subscribe(topic, { qos: 1 }, (err: any, granted: any) => {
        mainLogger.info("[MQTT] subscribe result:", err, granted);
        if (err) {
          console.error("订阅主题时出错:", err);
          reject(err);
        } else {
          mainLogger.info("[MQTT] 成功订阅主题:", topic);
          mainLogger.info("[MQTT] 订阅详情:", granted);
          resolve();
        }
      });
    } else {
      console.error("MQTT 客户端未连接，无法订阅");
      reject(new Error("MQTT客户端未连接"));
    }
  });
}

// 添加取消订阅方法
function unsubscribe(topic: string | string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    if (client && client.connected) {
      client.unsubscribe(topic, (err: any) => {
        if (err) {
          console.error("取消订阅主题时出错:", err);
          reject(err);
        } else {
          mainLogger.info("[MQTT] 成功取消订阅主题:", topic);
          resolve();
        }
      });
    } else {
      console.error("MQTT 客户端未连接，无法取消订阅");
      reject(new Error("MQTT客户端未连接"));
    }
  });
}

// 添加消息监听方法
const onMessage = (callback: (topic: string, message: string) => void) => {
  messageEmitter.on("message", callback);
  return () => messageEmitter.removeListener("message", callback);
};

// 添加状态监听方法
const onStatus = (callback: (status: any) => void) => {
  messageEmitter.on("status", callback);
  return () => messageEmitter.removeListener("status", callback);
};

// 添加断开连接方法
function disconnect(): Promise<void> {
  return new Promise((resolve) => {
    if (reconnectTimeout) {
      clearTimeout(reconnectTimeout);
      reconnectTimeout = null;
    }

    if (client) {
      client.end(true, () => {
        mainLogger.info("[MQTT] MQTT 客户端已断开");
        client = null;
        resolve();
      });
    } else {
      resolve();
    }
  });
}

// 导出客户端实例以便其他模块使用
export {
  client,
  publish,
  connect,
  disconnect,
  onMessage, // 导出新的消息监听方法
  subscribe,
  unsubscribe,
  getStatus,
  onStatus,
};
