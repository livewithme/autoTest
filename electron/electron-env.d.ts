/// <reference types="vite-plugin-electron/electron-env" />

import { get } from "node_modules/axios/index.d.cts";

declare namespace NodeJS {
  interface ProcessEnv {
    /**
     * The built directory structure
     *
     * ```tree
     * ├─┬─┬ dist
     * │ │ └── index.html
     * │ │
     * │ ├─┬ dist-electron
     * │ │ ├── main.js
     * │ │ └── preload.js
     * │
     * ```
     */
    DIST: string;
    /** /dist/ or /public/ */
    PUBLIC: string;
  }
}
interface LogLevel {
  error: 0;
  warn: 1;
  info: 2;
  debug: 3;
}

type LogLevelString = keyof LogLevel;

interface LogEntry {
  timestamp: Date;
  level: LogLevelString;
  message: string;
  context?: Record<string, unknown>;
  component?: string;
}
interface ElectronAPI {
  task: {
    list: () => Promise<any[]>;
    add: (filePaths: string[]) => Promise<void>;
    remove: (id: string) => Promise<void>;
    clear: () => Promise<void>;
    run: (id: string) => Promise<void>;
    setMaxParallel: (n: number) => Promise<void>;
  };
  shell: { openPath: (p: string) => Promise<string> };
  dialog: { showOpenDialog: (opts: any) => Promise<any> };
  readFile: (path: string) => Promise<ArrayBuffer>;
  writeFile: (p: {
    name: string;
    buffer: Uint8Array;
    ext?: string;
  }) => Promise<string>;
  ffmpeg: {
    extractKeyframes: (
      inputPath: string,
      opts?: { outputDir?: string }
    ) => Promise<string[]>;
    captureFrame: (
      inputPath: string,
      timeSec: number,
      opts?: { output?: string }
    ) => Promise<string>;
    crop: (
      inputPath: string,
      startSec: number,
      durationSec: number,
      opts?: { output?: string }
    ) => Promise<string>;
  };
  mqtt: {
    publish: (topic: string, message: string) => Promise<number>;
    getClient: () => Promise<any>;
    connect: () => Promise<void>;
    onMessage: (
      listener: (topic: string, message: string) => void
    ) => () => void;
    subscribe: (topic: string) => Promise<void>;
    unsubscribe: (topic: string) => Promise<void>;
  };
  logger: {
    info: (message: string, ...args: unknown[]) => void;
    error: (message: string, ...args: unknown[]) => void;
    warn: (message: string, ...args: unknown[]) => void;
    debug: (message: string, ...args: unknown[]) => void;
  };
  fetch: (
    url: string,
    options?: RequestInit
  ) => Promise<{ data: any; result: number; message: string }>;
  getLogPath: () => Promise<string>;
}

interface Window {
  electronAPI: ElectronAPI;
}
