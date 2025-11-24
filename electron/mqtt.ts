import mqtt, { MqttClient } from "mqtt";

const BROKER_IP = "10.23.10.196";
let client: MqttClient | null = null;
let reconnectTimeout: NodeJS.Timeout | null = null;
let reconnectDelay = 8000; // 初始重连延迟8秒
const MAX_RECONNECT_DELAY = 64000; // 最大重连延迟64秒

// 连接选项
const options: mqtt.IClientOptions = {
  reconnectPeriod: 0, // 禁用自动重连，我们自己实现更精确的控制
  connectTimeout: 30000, // 30秒连接超时
};

function connect(): void {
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

  client.on("connect", () => {
    console.log("MQTT 已连接");
    // 重置重连延迟
    reconnectDelay = 8000;
  });

  client.on("error", (error) => {
    console.error("MQTT 连接错误:", error);
    handleDisconnect();
  });

  client.on("close", () => {
    console.log("MQTT 连接已关闭");
    handleDisconnect();
  });

  client.on("disconnect", () => {
    console.log("MQTT 服务器断开连接");
    handleDisconnect();
  });

  client.on("message", (topic, message) => {
    messageListener(topic, message);
  });

  client.on("offline", () => {
    console.log("MQTT 离线");
    handleDisconnect();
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

function publish(topic: string, message: string) {
  if (client != null && client.connected) {
    client.publish(topic, message, (err) => {
      if (err) {
        console.error("发布消息时出错:", err);
        return -2;
      } else {
        console.log("已发布消息:", topic, message);
        return 0;
      }
    });
  } else {
    console.error("MQTT 客户端未连接");
    return -1;
  }
}
let messageListener: any = null;
const setListener = (callback: (topic: string, message: string) => void) => {
  messageListener = callback;
};

// 导出客户端实例以便其他模块使用
export { client, publish, connect, setListener };
