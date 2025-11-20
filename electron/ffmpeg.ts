import ffmpegStatic from "ffmpeg-static";
import path from "node:path";
import { app } from "electron";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn, ChildProcess } from "node:child_process";

export class FFmpegNativeWrapper {
  private static instance: FFmpegNativeWrapper;
  private currentProcess: ChildProcess | null = null;
  private readonly tmpDir: string;

  private constructor() {
    this.tmpDir = path.join(app.getPath("temp"), "electron-ffmpeg-native");
    this.ensureTmpDir();
  }

  public static getInstance(): FFmpegNativeWrapper {
    if (!FFmpegNativeWrapper.instance) {
      FFmpegNativeWrapper.instance = new FFmpegNativeWrapper();
    }
    return FFmpegNativeWrapper.instance;
  }

  private async ensureTmpDir(): Promise<void> {
    try {
      await fs.mkdir(this.tmpDir, { recursive: true });
    } catch (error) {
      console.error("创建临时目录失败:", error);
    }
  }

  /**
   * 获取 ffmpeg-static 的二进制路径（处理打包后的路径）
   */
  private getFfmpegBinaryPath(): string {
    let binaryPath = ffmpegStatic;
    if (!binaryPath) {
      throw new Error("无法找到 FFmpeg 二进制文件路径");
    }
    // 处理 Electron 打包后的路径问题
    if (binaryPath.includes("app.asar")) {
      binaryPath = binaryPath.replace("app.asar", "app.asar.unpacked");
    }

    // 确保文件存在且有执行权限
    if (!existsSync(binaryPath)) {
      throw new Error(`FFmpeg 二进制文件不存在: ${binaryPath}`);
    }

    return binaryPath;
  }

  /**
   * 执行 FFmpeg 命令（Promise 封装）
   */
  private executeFFmpeg(args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      const ffmpegPath = this.getFfmpegBinaryPath();

      console.log("执行 FFmpeg 命令:", ffmpegPath, args.join(" "));

      this.currentProcess = spawn(ffmpegPath, args, {
        stdio: ["pipe", "pipe", "pipe"],
      });

      let stdout = "";
      let stderr = "";

      this.currentProcess.stdout?.on("data", (data) => {
        stdout += data.toString();
      });

      this.currentProcess.stderr?.on("data", (data) => {
        stderr += data.toString();
        // FFmpeg 进度信息通常输出到 stderr
        console.log("FFmpeg 输出:", data.toString());
      });

      this.currentProcess.on("close", (code) => {
        this.currentProcess = null;

        if (code === 0) {
          resolve(stdout);
        } else {
          reject(new Error(`FFmpeg 处理失败 (代码 ${code}): ${stderr}`));
        }
      });

      this.currentProcess.on("error", (error) => {
        this.currentProcess = null;
        reject(new Error(`FFmpeg 执行错误: ${error.message}`));
      });
    });
  }

  /**
   * 生成关键帧（使用原生 FFmpeg）
   */
  public async extractKeyFrames(
    videoPath: string,
    options: { interval?: number; outputDir?: string } = {}
  ): Promise<string> {
    const { interval = 10, outputDir } = options;
    const actualOutputDir =
      outputDir || path.join(this.tmpDir, `keyframes_${Date.now()}`);

    await fs.mkdir(actualOutputDir, { recursive: true });

    const args = [
      "-i",
      videoPath,
      "-vf",
      "select=eq(pict_type\\,I)", // 选择 I 帧（关键帧）
      "-vsync",
      "vfr", // 可变帧率
      "-frame_pts",
      "1", // 在文件名中包含时间戳
      "-q:v",
      "2", // 输出质量
      path.join(actualOutputDir, "keyframe_%03d.jpg"),
    ];

    await this.executeFFmpeg(args);
    return actualOutputDir;
  }

  /**
   * 视频截图
   */
  public async captureFrame(
    videoPath: string,
    time: string = "00:00:01.000"
  ): Promise<string> {
    const outputPath = path.join(this.tmpDir, `frame_${Date.now()}.jpg`);

    const args = [
      "-ss",
      time, // 先定位（更快）
      "-i",
      videoPath,
      "-vframes",
      "1", // 只取一帧
      "-q:v",
      "2", // 输出质量
      "-f",
      "image2",
      outputPath,
    ];

    await this.executeFFmpeg(args);
    return outputPath;
  }

  /**
   * 视频裁剪（流复制，不重新编码）
   */
  public async cutClip(
    videoPath: string,
    startTime: string,
    duration: string
  ): Promise<string> {
    const outputPath = path.join(this.tmpDir, `clip_${Date.now()}.mp4`);

    const args = [
      "-i",
      videoPath,
      "-ss",
      startTime,
      "-t",
      duration,
      "-c",
      "copy", // 流复制，不重新编码
      "-avoid_negative_ts",
      "make_zero",
      outputPath,
    ];

    await this.executeFFmpeg(args);
    return outputPath;
  }

  /**
   * 视频压缩
   */
  public async compressVideo(
    videoPath: string,
    options: {
      crf?: number;
      scale?: string;
      preset?: string;
      outputPath?: string;
    } = {}
  ): Promise<string> {
    const {
      crf = 23,
      scale,
      preset = "medium",
      outputPath = path.join(this.tmpDir, `compressed_${Date.now()}.mp4`),
    } = options;

    const args = [
      "-i",
      videoPath,
      "-c:v",
      "libx264",
      "-preset",
      preset,
      "-crf",
      crf.toString(),
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
    ];

    // 添加缩放参数（如果需要）
    if (scale) {
      args.push("-vf", `scale=${scale}`);
    }

    args.push(outputPath);

    await this.executeFFmpeg(args);
    return outputPath;
  }

  /**
   * 获取视频信息
   */
  public async getVideoInfo(videoPath: string): Promise<{
    duration: number;
    width: number;
    height: number;
    bitrate: number;
    size: number;
    format: string;
  }> {
    const args = [
      "-i",
      videoPath,
      "-hide_banner", // 隐藏横幅信息
      "-f",
      "null",
      "-",
    ];

    try {
      await this.executeFFmpeg(args);
    } catch (error: any) {
      // FFmpeg 在输出信息后会以错误码退出，我们需要解析 stderr
      const output = error.message;
      return this.parseVideoInfo(output, videoPath);
    }

    throw new Error("无法获取视频信息");
  }

  /**
   * 解析视频信息（从 FFmpeg 输出）
   */
  private parseVideoInfo(ffmpegOutput: string, videoPath: string): any {
    // 简化的解析逻辑，实际项目中可以使用更复杂的正则表达式
    const durationMatch = ffmpegOutput.match(
      /Duration: (\d+):(\d+):(\d+\.\d+)/
    );
    const videoStreamMatch = ffmpegOutput.match(/(\d+)x(\d+)/);
    const bitrateMatch = ffmpegOutput.match(/bitrate: (\d+) kb\/s/);

    let duration = 0;
    if (durationMatch) {
      const hours = parseInt(durationMatch[1]);
      const minutes = parseInt(durationMatch[2]);
      const seconds = parseFloat(durationMatch[3]);
      duration = hours * 3600 + minutes * 60 + seconds;
    }

    return {
      duration,
      width: videoStreamMatch ? parseInt(videoStreamMatch[1]) : 0,
      height: videoStreamMatch ? parseInt(videoStreamMatch[2]) : 0,
      bitrate: bitrateMatch ? parseInt(bitrateMatch[1]) * 1000 : 0,
      size: 0, // 需要额外获取文件大小
      format: path.extname(videoPath).replace(".", "") || "unknown",
    };
  }

  /**
   * 取消当前处理
   */
  public abort(): void {
    if (this.currentProcess) {
      this.currentProcess.kill("SIGTERM");
      this.currentProcess = null;
    }
  }

  /**
   * 清理临时文件
   */
  public async cleanup(): Promise<void> {
    try {
      const files = await fs.readdir(this.tmpDir);
      for (const file of files) {
        await fs.unlink(path.join(this.tmpDir, file));
      }
      console.log("临时文件已清理");
    } catch (error) {
      console.error("清理临时文件失败:", error);
    }
  }
}
