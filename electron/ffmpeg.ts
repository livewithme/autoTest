import { spawn } from "child_process";
import ffmpegPath from "ffmpeg-static";
import path from "path";
import fs from "fs";
import { promisify } from "util";
import os from "os";

const mkdtemp = promisify(fs.mkdtemp);
const mkdir = promisify(fs.mkdir);

function ensureDir(dir: string) {
  return mkdir(dir, { recursive: true });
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
  // determine ffmpeg command: prefer ffmpeg-static, fall back to system 'ffmpeg'
  const candidates = [] as string[];
  if (ffmpegPath) candidates.push(ffmpegPath as string);
  candidates.push("ffmpeg");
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
        }
      }
    } catch (e) {
      // ignore
    }
  }
  // 获取视频时长（秒）
  const probeArgs = [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    input,
  ];
  const probeRes = await spawnPromise("ffprobe", probeArgs);
  if (probeRes.code !== 0) {
    throw new Error(`ffprobe failed: ${probeRes.stderr}`);
  }
  const duration = parseFloat(probeRes.stdout.trim());
  console.log("duration", duration);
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
  console.log(
    `Video duration: ${duration}s, extracting ${keyframeCount} keyframes with ~${interval.toFixed(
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
  console.log(cmd, args);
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
  candidates.push("ffmpeg");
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
  candidates.push("ffmpeg");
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

export default {
  extractKeyframes,
  captureFrame,
};
