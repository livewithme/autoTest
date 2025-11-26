import { spawn } from "child_process"; // 引入 chmod
import { app } from "electron"; // 确保引入 app
const chmod = promisify(fs.chmod);
import { mainLogger } from "./logger";
import path from "path";
import fs from "fs";
import { promisify } from "util";
import os from "os";
import originalFfmpegPath from "ffmpeg-static";
import originalFfprobePath from "ffprobe-static";
mainLogger.info("[FFmpeg] originalFfmpegPath", originalFfmpegPath);
mainLogger.info("[FFmpeg] originalFfprobePath", originalFfprobePath);
const exe = process.platform === "win32" ? ".exe" : "";

// 1. 初始化默认值 (开发环境用)
let ffmpegPath = originalFfmpegPath;
let ffprobePath = originalFfprobePath.path;
mainLogger.info("[FFmpeg] os.platform()", os.platform(), app.isPackaged);
// 2. 生产环境路径修正 (打包后用)
if (app.isPackaged) {
  // 推荐使用 app.isPackaged 代替 NODE_ENV 判断
  const resourcesPath = process.resourcesPath; // 通常是 /Applications/xxx.app/Contents/Resources
  const binDir = path.join(resourcesPath, "bin");
  // 🎯 关键：直接指向 bin 根目录，不要加 arch 子目录
  const targetFfmpeg = path.join(binDir, `ffmpeg${exe}`);
  const targetFfprobe = path.join(binDir, `ffprobe${exe}`);

  // 3. 检查并赋值
  if (fs.existsSync(targetFfmpeg)) {
    ffmpegPath = targetFfmpeg;
    mainLogger.info(`[FFmpeg] ✅ FFmpeg found at: ${ffmpegPath}`);
  } else {
    mainLogger.error(`[FFmpeg] ❌ FFmpeg NOT found at: ${targetFfmpeg}`);
  }

  if (fs.existsSync(targetFfprobe)) {
    ffprobePath = targetFfprobe;
    mainLogger.info(`[FFmpeg] ✅ FFprobe found at: ${ffprobePath}`);
  } else {
    mainLogger.error(`[FFmpeg] ❌ FFprobe NOT found at: ${targetFfprobe}`);
  }
} else {
  if (ffmpegPath)
    ffmpegPath = ffmpegPath.replace(
      "dist-electron",
      "node_modules/ffmpeg-static"
    );
  ffprobePath = ffprobePath.replace(
    "dist-electron",
    "node_modules/ffprobe-static"
  );
}

mainLogger.info("[FFmpeg] 最终 ffmpegPath=======>", ffmpegPath);
mainLogger.info("[FFmpeg] 最终 ffprobePath======>", ffprobePath);

const mkdtemp = promisify(fs.mkdtemp);
const mkdir = promisify(fs.mkdir);

function ensureDir(dir: string) {
  return mkdir(dir, { recursive: true });
}
// ⭐ 新增：确保二进制文件具有执行权限
async function ensureExecutable(filePath: string) {
  if (process.platform === "win32") {
    // Windows usually relies on the .exe extension, no need for chmod
    return;
  }

  try {
    // 尝试添加 0o755 权限 (rwxr-xr-x)
    await chmod(filePath, 0o755);
    mainLogger.info(`[FFmpeg] Executable permission set for: ${filePath}`);
  } catch (e) {
    // 如果文件不存在或不是文件，会抛出错误
    mainLogger.warn(
      `[FFmpeg] Could not set executable permission on ${filePath}:`,
      e
    );
    // 忽略错误，让后续的 spawn 失败来抛出原始错误
  }
}
function spawnPromise(cmd: string, args: string[], opts: any = {}) {
  return new Promise<{ code: number | null; stdout: string; stderr: string }>(
    (resolve, reject) => {
      const cp = spawn(cmd, args, opts);
      let stdout = "";
      let stderr = "";
      cp.stdout?.on("data", (d) => (stdout += d.toString()));
      cp.stderr?.on("data", (d) => (stderr += d.toString()));
      cp.on("error", (err) => reject(err));
      cp.on("close", (code) => resolve({ code, stdout, stderr }));
    }
  );
}

/**
 * Extract keyframes (I-frames) from a video file.
 * Returns an array of output image paths.
 */
export async function extractKeyframes(
  input: string,
  opts?: { outputDir?: string; pattern?: string }
): Promise<string[]> {
  mainLogger.info("[FFmpeg] 最终 ffmpegPath=======>", ffmpegPath);
  mainLogger.info("[FFmpeg] 最终 ffprobePath======>", ffprobePath);
  // determine ffmpeg command: prefer ffmpeg-static, fall back to system 'ffmpeg'
  const candidates = [] as string[];
  if (ffmpegPath) candidates.push(ffmpegPath as string);
  candidates.push(`ffmpeg${exe}`);
  let cmd: string | null = null;
  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) {
        // check executable
        try {
          fs.accessSync(c, fs.constants.X_OK);
          cmd = c;
          break;
        } catch (err) {
          // not executable, skip
          console.warn(`${c} is not executable`);
        }
      }
    } catch (e) {
      // ignore
      console.warn(e);
    }
  }
  // 获取视频时长（秒）
  async function probeDuration(inputPath: string, ffmpegCmd: string) {
    const probeArgs = [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "csv=p=0",
      inputPath,
    ];

    // First try ffprobe-static (bundled) then system ffprobe
    const probeCandidates: string[] = [];
    if (ffprobePath) probeCandidates.push(ffprobePath as string);
    probeCandidates.push(`ffprobe${exe}`);
    for (const pc of probeCandidates) {
      if (pc === ffprobePath && ffprobePath) {
        // 🚨 关键修复：确保打包后的 ffprobe 文件有执行权限
        await ensureExecutable(ffprobePath);
      }
      try {
        const probeRes = await spawnPromise(pc, probeArgs);
        if (probeRes && probeRes.code === 0) {
          const v = parseFloat(probeRes.stdout.trim());
          if (!isNaN(v)) return v;
        }
      } catch (e) {
        // could be ENOENT or other spawn error — try next candidate
        console.error(e);
      }
    }

    // Fallback: use ffmpeg to probe and parse stderr for Duration: HH:MM:SS.xx
    try {
      const res = await spawnPromise(ffmpegCmd, ["-i", inputPath]);
      const stderr = res.stderr || "";
      const m = stderr.match(/Duration:\s*(\d+):(\d+):(\d+\.\d+)/);
      if (m) {
        const hh = Number(m[1]);
        const mm = Number(m[2]);
        const ss = Number(m[3]);
        return hh * 3600 + mm * 60 + ss;
      }
    } catch (e) {
      // ignore and throw below
      console.error(e);
    }

    throw new Error(
      "Cannot determine media duration: ffprobe not found or failed, and ffmpeg fallback failed. Please ensure `ffprobe` is available on PATH or add `ffprobe-static` to the app and unpack binaries when packaging."
    );
  }

  const duration = await probeDuration(input, cmd || "ffmpeg");
  mainLogger.info("[FFmpeg] duration", duration);
  // Calculate optimal keyframe count and interval
  const maxKeyframes = 20;
  const minInterval = 1; // 1 second minimum interval

  let keyframeCount = maxKeyframes;
  let interval = duration / maxKeyframes;
  // Ensure minimum 1 second interval
  if (interval < minInterval) {
    interval = minInterval;
    keyframeCount = Math.min(maxKeyframes, Math.floor(duration / minInterval));
  }
  // At least 1 keyframe, at most 20
  keyframeCount = Math.max(1, Math.min(maxKeyframes, keyframeCount));
  mainLogger.info(
    `[FFmpeg] Video duration: ${duration}s, extracting ${keyframeCount} keyframes with ~${interval.toFixed(
      2
    )}s interval`
  );
  if (!cmd) {
    // last resort: try spawning the command name 'ffmpeg' (might be in PATH)
    cmd = "ffmpeg";
  }
  const outputDir =
    opts?.outputDir || (await mkdtemp(path.join(os.tmpdir(), "ezip-frames-")));
  await ensureDir(outputDir);
  const pattern = opts?.pattern || "kf-%04d.png";
  const outputPattern = path.join(outputDir, pattern);

  // select I-frames
  const args = [
    "-i",
    input,
    "-vf",
    `select=eq(pict_type\\,I), fps=1/${interval}`,
    "-vsync",
    "vfr",
    // -frame_pts expects a value; set to 1 to include frame pts in filenames when supported
    // "-frame_pts 1",
    "-frames:v",
    `${keyframeCount}`,
    "-q:v",
    "2",
    outputPattern,
    "-y",
  ];
  mainLogger.info(`[CMD] ${cmd} ${args.join(" ")}`);
  const res = await spawnPromise(cmd, args);
  if (res.code !== 0) {
    throw new Error(`ffmpeg failed: ${res.stderr || res.stdout}`);
  }

  // list generated files
  const files = fs
    .readdirSync(outputDir)
    .filter((f) => f.endsWith(".png") || f.endsWith(".jpg"))
    .map((f) => path.join(outputDir, f));
  return files;
}

/**
 * Capture a single frame at given time (seconds).
 * Returns the output image path.
 */
export async function captureFrame(
  input: string,
  timeSec: number,
  opts?: { output?: string }
): Promise<string> {
  // determine ffmpeg command (see extractKeyframes)
  const candidates = [] as string[];
  if (ffmpegPath) candidates.push(ffmpegPath as string);
  candidates.push(`ffmpeg${exe}`);
  let cmd: string | null = null;
  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) {
        // 🚨 关键修复：确保打包后的 ffmpeg 文件有执行权限
        if (c === ffmpegPath) {
          await ensureExecutable(c);
        }
        try {
          fs.accessSync(c, fs.constants.X_OK);
          cmd = c;
          break;
        } catch (err) {
          // ignore
        }
      }
    } catch (e) {
      // ignore
    }
  }
  if (!cmd) cmd = "ffmpeg";

  const out =
    opts?.output ||
    path.join(
      await mkdtemp(path.join(os.tmpdir(), "ezip-frame-")),
      `frame-${Date.now()}.png`
    );
  await ensureDir(path.dirname(out));
  const args = [
    "-ss",
    String(timeSec),
    "-i",
    input,
    "-frames:v",
    "1",
    "-q:v",
    "2",
    out,
    "-y",
  ];
  const res = await spawnPromise(cmd, args);
  if (res.code !== 0) {
    throw new Error(`ffmpeg capture failed: ${res.stderr || res.stdout}`);
  }
  return out;
}

/**
 * Crop a segment from input video (lossless copy when possible).
 * Returns output file path.
 */
export async function cropSegment(
  input: string,
  startSec: number,
  durationSec: number,
  opts?: { output?: string }
): Promise<string> {
  const candidates = [] as string[];
  if (ffmpegPath) candidates.push(ffmpegPath as string);
  candidates.push(`ffmpeg${exe}`);
  let cmd: string | null = null;
  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) {
        try {
          fs.accessSync(c, fs.constants.X_OK);
          cmd = c;
          break;
        } catch (err) {
          // ignore
        }
      }
    } catch (e) {}
  }
  if (!cmd) cmd = "ffmpeg";

  const out =
    opts?.output ||
    path.join(
      await mkdtemp(path.join(os.tmpdir(), "ezip-crop-")),
      `clip-${Date.now()}.mp4`
    );
  await ensureDir(path.dirname(out));

  const args = [
    "-ss",
    String(startSec),
    "-i",
    input,
    "-t",
    String(durationSec),
    "-c",
    "copy",
    "-avoid_negative_ts",
    "make_zero",
    out,
    "-y",
  ];

  const res = await spawnPromise(cmd, args);
  if (res.code !== 0) {
    throw new Error(`ffmpeg crop failed: ${res.stderr || res.stdout}`);
  }
  return out;
}

/**
 * 通用转码函数
 * 使用修正后的 ffmpegPath 和权限逻辑
 */
export async function transcode(input: string, output: string): Promise<void> {
  // 1. 确定命令路径
  let cmd = ffmpegPath;

  // 2. 权限检查与回退
  if (cmd && fs.existsSync(cmd)) {
    await ensureExecutable(cmd);
  } else {
    console.warn("[FFmpeg] Falling back to global 'ffmpeg'");
    cmd = "ffmpeg";
  }

  // 3. 参数构建 (这里是最简单的转码，你可以根据需求扩展)
  const args = ["-i", input, output, "-y"];

  // 4. 执行
  mainLogger.info(`[FFmpeg] Running: ${cmd} ${args.join(" ")}`);
  const res = await spawnPromise(cmd, args);

  if (res.code !== 0) {
    throw new Error(`Transcode failed: ${res.stderr || res.stdout}`);
  }
}

export default {
  extractKeyframes,
  captureFrame,
};
