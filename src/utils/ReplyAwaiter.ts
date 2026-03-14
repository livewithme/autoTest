/**
 * ReplyAwaiter 类用于等待特定事件的回复结果
 * 主要用途是在异步通信场景中等待匹配特定事件代码的响应
 */
class ReplyAwaiter {
  private eventCode: string;
  private _done: boolean;
  private _resolve: Function | null;
  private _reject: Function | null;
  private _timeoutId: NodeJS.Timeout | null;

  /**
   * 构造函数
   * @param eventCode 需要等待的事件代码
   * @throws Error 当 eventCode 为空时抛出错误
   */
  constructor(eventCode: string) {
    if (!eventCode) {
      throw new Error("Event code is required");
    }

    this.eventCode = eventCode;
    this._done = false;
    this._resolve = null;
    this._reject = null;
    this._timeoutId = null;
  }

  /**
   * 提供数据以检查是否为所等待的事件回复
   * @param payload 包含事件数据的对象
   * 如果 payload.event_code 与实例的 eventCode 匹配，则解析 Promise 并清理资源
   */
  feed(payload: any) {
    console.log("feed:", payload);
    if (
      payload.event_code === this.eventCode &&
      ((payload.event_result !== undefined && payload.event_result !== null) ||
        (payload.event_error !== undefined && payload.event_error !== null))
    ) {
      this._done = true;
      if (this._resolve) {
        this._resolve(payload.event_result);
        this._cleanup();
      }
    }
  }

  /**
   * 等待事件回复
   * @param timeout 超时时间（毫秒），默认为 60000ms（1分钟）
   * @returns Promise，在收到匹配的事件回复、超时或被取消时解析或拒绝
   */
  async wait(timeout = 60000) {
    if (this._done) {
      return true;
    }

    return new Promise((resolve, reject) => {
      this._resolve = resolve;
      this._reject = reject;

      this._timeoutId = setTimeout(() => {
        if (!this._done) {
          if (this._reject) {
            this._reject(
              new Error(`Timeout waiting for event ${this.eventCode}`),
            );
          }
          this._cleanup();
        }
      }, timeout);
    });
  }

  /**
   * 清除设置的超时定时器
   */
  _clearTimeout() {
    if (this._timeoutId) {
      clearTimeout(this._timeoutId);
      this._timeoutId = null;
    }
  }

  /**
   * 清理资源，包括清除定时器和重置回调函数引用
   */
  _cleanup() {
    this._clearTimeout();
    this._resolve = null;
    this._reject = null;
  }

  /**
   * 取消等待操作
   * 如果仍在等待，则拒绝 Promise 并清理资源
   */
  cancel() {
    if (!this._done) {
      this._done = true;
      if (this._reject) {
        this._reject(
          new Error(`Cancelled waiting for event ${this.eventCode}`),
        );
      }
      this._cleanup();
    }
  }

  getEventCode() {
    return this.eventCode;
  }
}

// 使用示例:
//
// const awaiter = new ReplyAwaiter('USER_LOGIN');
//
// // 在某个事件监听器中
// eventBus.on('message', (data) => {
//   awaiter.feed(data); // 尝试匹配事件
// });
//
// try {
//   // 等待事件结果，最多等待30秒
//   const result = await awaiter.wait(30000);
//   console.log('登录结果:', result);
// } catch (error) {
//   console.error('等待登录结果失败:', error.message);
// }
//
// // 或者在需要时取消等待
// // awaiter.cancel();

export default ReplyAwaiter;
