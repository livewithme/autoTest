/// <reference types="vite/client" />

declare module "*.vue" {
  import { DefineComponent } from "vue";
  const component: DefineComponent<{}, {}, any>;
  export default component;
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
    onStatus: (status: any) => Promise<string>;
    subscribe: (topic: string) => Promise<void>;
    unsubscribe: (topic: string) => Promise<void>;
  };
  logger: {
    info: (message: string, ...args: unknown[]) => void;
    error: (message: string, ...args: unknown[]) => void;
    warn: (message: string, ...args: unknown[]) => void;
    debug: (message: string, ...args: unknown[]) => void;
    getLogPath: () => Promise<string>;
    rotateLog: () => Promise<void>;
    createMqttLogger: (topic: string) => Promise<any>;
    mqttLog: (topic: string, level: string, message: string) => Promise<any>;
  };
  fetch: (
    url: string,
    options?: RequestInit
  ) => Promise<{ data: any; result: number; message: string }>;
}

interface Window {
  electronAPI: ElectronAPI;
}
