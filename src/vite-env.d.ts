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
}

interface Window {
  electronAPI: ElectronAPI;
}
