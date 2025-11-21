import path from "path";
import fs from "fs";
import { app } from "electron";
import { spawn } from "child_process";

/**
 * 获取二进制文件的绝对路径
 */
function getToolPath(): string {
  const toolName = process.platform === "win32" ? "my-tool.exe" : "my-tool";

  if (app.isPackaged) {
    // 📦 生产环境：位于 resources/bin/ 下
    return path.join(process.resourcesPath, "bin", toolName);
  } else {
    // 🚧 开发环境：位于项目根目录的 resources/tools/ 下
    // 注意：这里路径要根据你的实际目录结构微调
    const platformDir = process.platform === "win32" ? "win" : "mac";
    return path.join(
      process.cwd(),
      "resources",
      "tools",
      platformDir,
      toolName
    );
  }
}

/**
 * 赋予执行权限 (macOS/Linux 必须)
 */
async function ensureExecutable(filePath: string) {
  if (process.platform !== "win32" && fs.existsSync(filePath)) {
    try {
      await fs.promises.chmod(filePath, 0o755);
    } catch (e) {
      console.warn(`[MyTool] Failed to chmod ${filePath}:`, e);
    }
  }
}

/**
 * 执行工具
 * @param args 命令行参数数组
 */
export async function runMyTool(args: string[]): Promise<string> {
  const toolCmd = getToolPath();

  // 1. 检查文件是否存在
  if (!fs.existsSync(toolCmd)) {
    throw new Error(`Tool not found at: ${toolCmd}`);
  }

  // 2. 确保有权限
  await ensureExecutable(toolCmd);

  console.log(`[MyTool] Running: ${toolCmd} ${args.join(" ")}`);

  // 3. 执行命令
  return new Promise((resolve, reject) => {
    const child = spawn(toolCmd, args);

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (data) => {
      stdout += data.toString();
      console.log(`[MyTool stdout]: ${data}`);
    });

    child.stderr.on("data", (data) => {
      stderr += data.toString();
      console.error(`[MyTool stderr]: ${data}`);
    });

    child.on("close", (code) => {
      if (code === 0) {
        resolve(stdout);
      } else {
        reject(new Error(`Tool exited with code ${code}. Error: ${stderr}`));
      }
    });

    child.on("error", (err) => {
      reject(err);
    });
  });
}
