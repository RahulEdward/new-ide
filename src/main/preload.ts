import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // File System APIs
  fs: {
    readFile: (filePath: string) => ipcRenderer.invoke('fs:readFile', filePath),
    writeFile: (filePath: string, content: string) => ipcRenderer.invoke('fs:writeFile', filePath, content),
    readDirectory: (dirPath: string) => ipcRenderer.invoke('fs:readDirectory', dirPath),
    watchDirectory: (dirPath: string) => ipcRenderer.invoke('fs:watchDirectory', dirPath),
    createDirectory: (dirPath: string) => ipcRenderer.invoke('fs:createDirectory', dirPath),
    deleteFile: (filePath: string) => ipcRenderer.invoke('fs:deleteFile', filePath),
    renameItem: (oldPath: string, newPath: string) => ipcRenderer.invoke('fs:renameItem', oldPath, newPath),
  },

  // Terminal APIs
  terminal: {
    create: (options: any) => ipcRenderer.invoke('terminal:create', options),
    write: (terminalId: string, data: string) => ipcRenderer.invoke('terminal:write', terminalId, data),
    resize: (terminalId: string, cols: number, rows: number) => ipcRenderer.invoke('terminal:resize', terminalId, cols, rows),
    destroy: (terminalId: string) => ipcRenderer.invoke('terminal:destroy', terminalId),
    kill: (terminalId: string) => ipcRenderer.invoke('terminal:kill', terminalId),
    executeCommand: (command: string, cwd?: string) => ipcRenderer.invoke('terminal:executeCommand', command, cwd),
    onData: (callback: (terminalId: string, data: string) => void) => {
      ipcRenderer.on('terminal:data', (_, terminalId, data) => callback(terminalId, data));
    },
    onExit: (callback: (terminalId: string, exitCode: number) => void) => {
      ipcRenderer.on('terminal:exit', (_, terminalId, exitCode) => callback(terminalId, exitCode));
    }
  },

  // Git APIs
  git: {
    status: (repoPath: string) => ipcRenderer.invoke('git:status', repoPath),
    commit: (repoPath: string, message: string) => ipcRenderer.invoke('git:commit', repoPath, message),
    addRemote: (repoPath: string, name: string, url: string) => ipcRenderer.invoke('git:addRemote', repoPath, name, url),
    removeRemote: (repoPath: string, name: string) => ipcRenderer.invoke('git:removeRemote', repoPath, name),
    getCommitHistory: (repoPath: string, maxCount?: number) => ipcRenderer.invoke('git:getCommitHistory', repoPath, maxCount),
    getDiff: (repoPath: string, filePath?: string) => ipcRenderer.invoke('git:getDiff', repoPath, filePath),
    onStatusChange: (callback: (status: any) => void) => {
      ipcRenderer.on('git:status-change', (_, status) => callback(status));
    }
  },

  // Database APIs
  database: {
    connect: (connectionString: string) => ipcRenderer.invoke('db:connect', connectionString),
    query: (query: string) => ipcRenderer.invoke('db:query', query),
    onResult: (callback: (result: any) => void) => {
      ipcRenderer.on('db:result', (_, result) => callback(result));
    }
  },

  // Menu Events
  menu: {
    onNewFile: (callback: () => void) => {
      ipcRenderer.on('menu-new-file', callback);
    },
    onSave: (callback: () => void) => {
      ipcRenderer.on('menu-save', callback);
    },
    onSaveAs: (callback: () => void) => {
      ipcRenderer.on('menu-save-as', callback);
    },
    onFileOpened: (callback: (filePath: string) => void) => {
      ipcRenderer.on('file-opened', (_, filePath) => callback(filePath));
    },
    onFolderOpened: (callback: (folderPath: string) => void) => {
      ipcRenderer.on('folder-opened', (_, folderPath) => callback(folderPath));
    }
  },

  // Panel Toggle Events
  panels: {
    onToggleProjectExplorer: (callback: () => void) => {
      ipcRenderer.on('toggle-project-explorer', callback);
    },
    onToggleAIPanel: (callback: () => void) => {
      ipcRenderer.on('toggle-ai-panel', callback);
    },
    onToggleTerminal: (callback: () => void) => {
      ipcRenderer.on('toggle-terminal', callback);
    }
  },

  // AI APIs (placeholder for future implementation)
  ai: {
    chat: (message: string) => ipcRenderer.invoke('ai:chat', message),
    generateCode: (prompt: string) => ipcRenderer.invoke('ai:generate-code', prompt),
    onResponse: (callback: (response: any) => void) => {
      ipcRenderer.on('ai:response', (_, response) => callback(response));
    }
  },

  // Window control APIs
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close')
});

// Type definitions for the exposed APIs
export interface ElectronAPI {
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
    executeCommand: (command: string, cwd?: string) => Promise<any>;
    onData: (callback: (terminalId: string, data: string) => void) => void;
    onExit: (callback: (terminalId: string, exitCode: number) => void) => void;
  };
  git: {
    status: (repoPath: string) => Promise<any>;
    commit: (repoPath: string, message: string) => Promise<void>;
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
  minimize: () => void;
  maximize: () => void;
  close: () => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}