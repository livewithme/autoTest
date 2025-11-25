// command-executor.ts
import { ReplyAwaiter } from "./ReplyAwaiter";

export interface Command {
  event_code: string;
  [key: string]: any; // 其他命令属性
}

export interface CommandResult {
  success: boolean;
  timeout: boolean;
  payload?: any;
  error?: string;
}

export class CommandExecutor {
  private awaiters: Map<string, ReplyAwaiter> = new Map();
  private messageCallback: ((topic: string, message: string) => void) | null =
    null;
  private unsubscribe: (() => void) | null = null;

  /**
   * 设置消息回调
   * @param callback 消息回调函数
   */
  public setMessageCallback(
    callback: (topic: string, message: string) => void
  ): void {
    this.messageCallback = callback;
  }

  /**
   * 订阅 MQTT 消息
   * @param subscribeFunc 订阅函数
   * @param topic 订阅主题
   */
  public async subscribe(
    subscribeFunc: (topic: string) => Promise<void>,
    topic: string
  ): Promise<void> {
    // 取消之前的订阅
    if (this.unsubscribe) {
      this.unsubscribe();
    }

    // 设置新的消息监听
    this.unsubscribe = window.electronAPI.mqtt.onMessage(
      (topic: string, message: string) => {
        this.handleMessage(topic, message);
        if (this.messageCallback) {
          this.messageCallback(topic, message);
        }
      }
    );

    // 订阅主题
    await subscribeFunc(topic);
  }

  /**
   * 处理收到的 MQTT 消息
   * @param topic 主题
   * @param message 消息内容
   */
  private handleMessage(topic: string, message: string): void {
    try {
      const payload = JSON.parse(message);

      // 通知所有等待器
      for (const [eventCode, awaiter] of this.awaiters.entries()) {
        awaiter.feed(payload);

        // 如果等待器已完成，移除它
        if (awaiter.isDone()) {
          this.awaiters.delete(eventCode);
        }
      }
    } catch (error) {
      console.error("解析 MQTT 消息失败:", error);
    }
  }

  /**
   * 执行单个命令
   * @param command 命令对象
   * @param publishFunc 发布函数
   * @param topic 发布主题
   * @param timeout 超时时间（毫秒）
   * @returns Promise<CommandResult>
   */
  public async executeCommand(
    command: Command,
    publishFunc: (topic: string, message: string) => Promise<number>,
    topic: string,
    timeout: number = 60000
  ): Promise<CommandResult> {
    const eventCode = command.event_code;

    // 创建新的等待器
    const awaiter = new ReplyAwaiter(eventCode);
    this.awaiters.set(eventCode, awaiter);

    try {
      // 发送命令
      const payload = JSON.stringify(command);
      const result = await publishFunc(topic, payload);

      if (result !== 0) {
        return {
          success: false,
          timeout: false,
          error: `发布命令失败，错误码: ${result}`,
        };
      }

      // 等待响应
      const success = await awaiter.wait(timeout);

      if (success) {
        return {
          success: true,
          timeout: false,
        };
      } else {
        return {
          success: false,
          timeout: true,
          error: "命令执行超时",
        };
      }
    } catch (error) {
      return {
        success: false,
        timeout: false,
        error: error?.message || "执行命令时发生未知错误",
      };
    } finally {
      // 清理等待器
      if (this.awaiters.has(eventCode)) {
        this.awaiters.delete(eventCode);
      }
    }
  }

  /**
   * 执行命令序列
   * @param commands 命令数组
   * @param publishFunc 发布函数
   * @param topic 发布主题
   * @param options 执行选项
   */
  public async executeCommandSequence(
    commands: Command[],
    publishFunc: (topic: string, message: string) => Promise<number>,
    topic: string,
    options: {
      repeatTimes?: number;
      commandDelay?: number;
      commandTimeout?: number;
      stopSignal?: () => boolean;
    } = {}
  ): Promise<{ round: number; results: CommandResult[] }[]> {
    const {
      repeatTimes = 1,
      commandDelay = 1000,
      commandTimeout = 60000,
      stopSignal = () => false,
    } = options;

    const allResults: { round: number; results: CommandResult[] }[] = [];

    for (let round = 1; round <= repeatTimes; round++) {
      // 检查是否需要停止
      if (stopSignal()) {
        break;
      }

      const roundResults: CommandResult[] = [];

      for (let i = 0; i < commands.length; i++) {
        // 检查是否需要停止
        if (stopSignal()) {
          break;
        }

        const command = commands[i];
        const result = await this.executeCommand(
          command,
          publishFunc,
          topic,
          commandTimeout
        );
        roundResults.push(result);

        // 如果不是最后一个命令且需要延迟
        if (i < commands.length - 1 && commandDelay > 0) {
          // 检查是否需要停止
          if (stopSignal()) {
            break;
          }

          // 等待延迟
          await new Promise((resolve) => setTimeout(resolve, commandDelay));
        }
      }

      allResults.push({ round, results: roundResults });
    }

    return allResults;
  }

  /**
   * 取消所有等待
   */
  public cancelAll(): void {
    for (const [eventCode, awaiter] of this.awaiters.entries()) {
      awaiter.cancel();
    }
    this.awaiters.clear();

    // 取消订阅
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }

  /**
   * 获取当前等待的命令数量
   */
  public getPendingCount(): number {
    return this.awaiters.size;
  }
}
