export class ReplyAwaiter {
  private eventCode: string;
  private resolve: ((value: boolean) => void) | null = null;
  private reject: ((reason?: any) => void) | null = null;
  private timeoutId: NodeJS.Timeout | null = null;
  private isCompleted: boolean = false;

  constructor(eventCode: string) {
    this.eventCode = eventCode;
  }

  /**
   * 处理收到的 MQTT 消息
   * @param payload 消息负载
   */
  public feed(payload: any): void {
    // 检查是否是当前等待的事件且包含结果
    if (
      !this.isCompleted &&
      payload.event_code === this.eventCode &&
      ("event_result" in payload || "event_error" in payload)
    ) {
      this.complete(true);
    }
  }

  /**
   * 等待响应
   * @param timeout 超时时间（毫秒）
   * @returns Promise<boolean> true表示收到响应，false表示超时
   */
  public async wait(timeout: number = 60000): Promise<boolean> {
    // 如果已经完成，直接返回
    if (this.isCompleted) {
      return true;
    }

    return new Promise<boolean>((resolve, reject) => {
      this.resolve = resolve;
      this.reject = reject;

      // 设置超时
      this.timeoutId = setTimeout(() => {
        this.complete(false);
      }, timeout);
    });
  }

  /**
   * 完成等待
   * @param success 是否成功收到响应
   */
  private complete(success: boolean): void {
    if (this.isCompleted) {
      return;
    }

    this.isCompleted = true;

    // 清除超时定时器
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }

    // 调用 resolve
    if (this.resolve) {
      this.resolve(success);
      this.resolve = null;
      this.reject = null;
    }
  }

  /**
   * 取消等待
   */
  public cancel(): void {
    if (this.isCompleted) {
      return;
    }

    this.isCompleted = true;

    // 清除超时定时器
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }

    // 调用 reject
    if (this.reject) {
      this.reject(new Error("Awaiter cancelled"));
      this.resolve = null;
      this.reject = null;
    }
  }

  /**
   * 获取事件代码
   */
  public getEventCode(): string {
    return this.eventCode;
  }

  /**
   * 检查是否已完成
   */
  public isDone(): boolean {
    return this.isCompleted;
  }
}
