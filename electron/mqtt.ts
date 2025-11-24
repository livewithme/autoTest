// 修改后的 mqtt.ts
import { createRequire } from "module";
import { EventEmitter } from "events";

const BROKER_IP = "10.23.10.196";
let client: any = null;
let reconnectTimeout: NodeJS.Timeout | null = null;
let reconnectDelay = 8000; // 初始重连延迟8秒
const MAX_RECONNECT_DELAY = 64000; // 最大重连延迟64秒

// 创建全局事件发射器用于消息传递
const messageEmitter = new EventEmitter();

// 连接选项
const options: any = {
  clientId: "electron-mqtt-client-" + require("crypto").randomUUID(),
  reconnectPeriod: 0, // 禁用自动重连，我们自己实现更精确的控制
  connectTimeout: 30000, // 30秒连接超时
  keepalive: 60, // 心跳包间隔60秒
  clean: true,
  resubscribe: true, // 重连后自动重新订阅
  will: {
    // 添加遗嘱消息
    topic: "client/disconnect",
    payload: JSON.stringify({
      clientId: "electron-mqtt-client-" + require("crypto").randomUUID(),
      time: new Date().toISOString(),
    }),
    qos: 1,
    retain: false,
  },
};

console.log(`${JSON.stringify(options)} MQTT: connecting...`);

async function connect(): Promise<void> {
  // 使用 Node 的 require 在运行时加载 mqtt，避免打包或浏览器版本在模块加载时触发对 navigator 的引用
  const require = createRequire(import.meta.url);
  const mqtt = require("mqtt");

  // 清除之前的重连定时器
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }

  // 如果已有连接，先结束它
  if (client) {
    client.end(true);
  }

  console.log(`正在连接到 MQTT 服务器: ${BROKER_IP}`);
  client = mqtt.connect(`mqtt://${BROKER_IP}`, options);

  const c = client as any;

  c.on("connect", () => {
    console.log("MQTT 已连接");
    // 重置重连延迟
    reconnectDelay = 8000;

    // 连接成功后自动订阅一些测试主题
    setTimeout(() => {
      subscribe("up/+/+/+").catch((err) => console.error("自动订阅失败:", err));
      subscribe("test/topic").catch((err) =>
        console.error("自动订阅测试主题失败:", err)
      );
    }, 1000);
  });

  c.on("error", (error: any) => {
    console.error("MQTT 连接错误:", error);
    handleDisconnect();
  });

  c.on("close", (e: any) => {
    console.log("MQTT 连接已关闭", JSON.stringify(e));
    handleDisconnect();
  });

  c.on("disconnect", () => {
    console.log("MQTT 服务器断开连接");
    handleDisconnect();
  });

  c.on("message", (topic: string, message: Buffer) => {
    console.log("MQTT 收到消息:", topic, message.toString());
    // 使用事件发射器发送消息
    messageEmitter.emit("message", topic, message.toString());
  });

  c.on("offline", () => {
    console.log("MQTT 离线");
    handleDisconnect();
  });

  // 添加额外的事件监听
  c.on("reconnect", () => {
    console.log("MQTT 正在重连...");
  });
}

function handleDisconnect(): void {
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
  }

  console.log(`将在 ${reconnectDelay / 1000} 秒后尝试重新连接...`);

  reconnectTimeout = setTimeout(() => {
    connect();
    // 指数增长重连间隔，直到达到最大值
    reconnectDelay = Math.min(reconnectDelay * 2, MAX_RECONNECT_DELAY);
  }, reconnectDelay);
}

function publish(topic: string, message: string): Promise<number> {
  return new Promise((resolve) => {
    if (client != null && client.connected) {
      client.publish(topic, message, { qos: 1 }, (err: any) => {
        if (err) {
          console.error("发布消息时出错:", err);
          resolve(-2);
        } else {
          console.log("已发布消息:", topic, message);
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
  return new Promise((resolve, reject) => {
    if (client && client.connected) {
      client.subscribe(topic, { qos: 1 }, (err: any, granted: any) => {
        console.log("subscribe result:", err, granted);
        if (err) {
          console.error("订阅主题时出错:", err);
          reject(err);
        } else {
          console.log("成功订阅主题:", topic);
          console.log("订阅详情:", granted);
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
          console.log("成功取消订阅主题:", topic);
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

// 添加断开连接方法
function disconnect(): Promise<void> {
  return new Promise((resolve) => {
    if (reconnectTimeout) {
      clearTimeout(reconnectTimeout);
      reconnectTimeout = null;
    }

    if (client) {
      client.end(true, () => {
        console.log("MQTT 客户端已断开");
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
};
