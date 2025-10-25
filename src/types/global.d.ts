declare global {
  interface Window {
    electronAPI: {
      fs: {
        readFile: (filePath: string) => Promise<string>;
        writeFile: (filePath: string, content: string) => Promise<void>;
        readDirectory: (dirPath: string) => Promise<any[]>;
        watchDirectory: (dirPath: string) => Promise<void>;
        createDirectory: (dirPath: string) => Promise<void>;
        deleteFile: (filePath: string) => Promise<void>;
        renameItem: (oldPath: string, newPath: string) => Promise<void>;
      };
      terminal: {
        create: (options: any) => Promise<string>;
        write: (terminalId: string, data: string) => Promise<void>;
        resize: (terminalId: string, cols: number, rows: number) => Promise<void>;
        destroy: (terminalId: string) => Promise<void>;
        kill: (terminalId: string) => Promise<void>;
        executeCommand: (command: string, cwd?: string) => Promise<any>;
        onData: (callback: (terminalId: string, data: string) => void) => void;
        onExit: (callback: (terminalId: string, exitCode: number) => void) => void;
      };
      git: {
        status: (repoPath: string) => Promise<any>;
        commit: (repoPath: string, message: string) => Promise<void>;
        addRemote: (repoPath: string, name: string, url: string) => Promise<void>;
        removeRemote: (repoPath: string, name: string) => Promise<void>;
        getCommitHistory: (repoPath: string, maxCount?: number) => Promise<any[]>;
        getDiff: (repoPath: string, filePath?: string) => Promise<string>;
        getStatus: () => Promise<any>;
        getBranches: () => Promise<any[]>;
        getRemotes: () => Promise<any[]>;
        fetch: (remote?: string) => Promise<void>;
        push: (remote?: string, branch?: string) => Promise<void>;
        pull: (remote?: string, branch?: string) => Promise<void>;
        onStatusChange: (callback: (status: any) => void) => void;
      };
      database: {
        connect: (connectionString: string) => Promise<void>;
        query: (query: string) => Promise<any>;
        onResult: (callback: (result: any) => void) => void;
      };
      menu: {
        onNewFile: (callback: () => void) => void;
        onSave: (callback: () => void) => void;
        onSaveAs: (callback: () => void) => void;
        onFileOpened: (callback: (filePath: string) => void) => void;
        onFolderOpened: (callback: (folderPath: string) => void) => void;
      };
      panels: {
        onToggleProjectExplorer: (callback: () => void) => void;
        onToggleAIPanel: (callback: () => void) => void;
        onToggleTerminal: (callback: () => void) => void;
      };
      ai: {
        chat: (message: string) => Promise<any>;
        generateCode: (prompt: string) => Promise<any>;
        onResponse: (callback: (response: any) => void) => void;
      };
    };
  }
}

export {};
