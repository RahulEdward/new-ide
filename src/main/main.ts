import { app, BrowserWindow, Menu, ipcMain, dialog, shell } from 'electron';
import * as path from 'path';
import { FileSystemService } from './services/FileSystemService';
import { TerminalService } from './services/TerminalService';
import { GitService } from './services/GitService';
// import { DatabaseService } from './services/DatabaseService'; // Temporarily disabled

class CustomIDE {
  private mainWindow: BrowserWindow | null = null;
  private fileSystemService: FileSystemService;
  private terminalService: TerminalService;
  private gitService: GitService;
  // private databaseService: DatabaseService; // Temporarily disabled

  constructor() {
    this.fileSystemService = new FileSystemService();
    this.terminalService = new TerminalService();
    this.gitService = new GitService();
    // this.databaseService = new DatabaseService(); // Temporarily disabled
    
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    console.log('Setting up event handlers...');
    app.whenReady().then(() => {
      console.log('App is ready!');
      this.createWindow();
      this.setupMenu();
      this.setupIPC();
    });

    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.createWindow();
      }
    });
  }

  private createWindow(): void {
    console.log('Creating window...');
    this.mainWindow = new BrowserWindow({
      width: 1400,
      height: 900,
      minWidth: 800,
      minHeight: 600,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        enableRemoteModule: false,
        preload: path.join(__dirname, 'preload.js')
      },
      titleBarStyle: 'hidden',
      titleBarOverlay: {
        color: '#1e1e1e',
        symbolColor: '#ffffff'
      },
      show: false
    });

    // Always load from the built files instead of dev server
    const indexPath = path.join(__dirname, '../renderer/index.html');
    console.log('Loading file:', indexPath);
    
    this.mainWindow.loadFile(indexPath).catch(err => {
      console.error('Failed to load file:', err);
    });

    this.mainWindow.once('ready-to-show', () => {
      console.log('Window ready to show');
      this.mainWindow?.show();
      this.mainWindow?.webContents.openDevTools();
    });
    
    this.mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
      console.error('Failed to load:', errorCode, errorDescription);
    });
    
    this.mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
      console.log(`Renderer console [${level}]:`, message);
    });

    this.mainWindow.on('closed', () => {
      console.log('Window closed');
      this.mainWindow = null;
    });
    
    this.mainWindow.on('close', (e) => {
      console.log('Window closing...');
    });
  }

  private setupMenu(): void {
    const template: Electron.MenuItemConstructorOptions[] = [
      {
        label: 'File',
        submenu: [
          {
            label: 'New File',
            accelerator: 'CmdOrCtrl+N',
            click: () => this.mainWindow?.webContents.send('menu-new-file')
          },
          {
            label: 'Open File',
            accelerator: 'CmdOrCtrl+O',
            click: () => this.openFile()
          },
          {
            label: 'Open Folder',
            accelerator: 'CmdOrCtrl+Shift+O',
            click: () => this.openFolder()
          },
          { type: 'separator' },
          {
            label: 'Save',
            accelerator: 'CmdOrCtrl+S',
            click: () => this.mainWindow?.webContents.send('menu-save')
          },
          {
            label: 'Save As',
            accelerator: 'CmdOrCtrl+Shift+S',
            click: () => this.mainWindow?.webContents.send('menu-save-as')
          }
        ]
      },
      {
        label: 'Edit',
        submenu: [
          { role: 'undo' },
          { role: 'redo' },
          { type: 'separator' },
          { role: 'cut' },
          { role: 'copy' },
          { role: 'paste' }
        ]
      },
      {
        label: 'View',
        submenu: [
          {
            label: 'Toggle Project Explorer',
            accelerator: 'CmdOrCtrl+Shift+E',
            click: () => this.mainWindow?.webContents.send('toggle-project-explorer')
          },
          {
            label: 'Toggle AI Panel',
            accelerator: 'CmdOrCtrl+Shift+A',
            click: () => this.mainWindow?.webContents.send('toggle-ai-panel')
          },
          {
            label: 'Toggle Terminal',
            accelerator: 'CmdOrCtrl+`',
            click: () => this.mainWindow?.webContents.send('toggle-terminal')
          },
          { type: 'separator' },
          { role: 'reload' },
          { role: 'forceReload' },
          { role: 'toggleDevTools' }
        ]
      }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
  }

  private setupIPC(): void {
    // File System Operations
    ipcMain.handle('fs:readFile', async (_, filePath: string) => {
      return this.fileSystemService.readFile(filePath);
    });

    ipcMain.handle('fs:writeFile', async (_, filePath: string, content: string) => {
      return this.fileSystemService.writeFile(filePath, content);
    });

    ipcMain.handle('fs:readDirectory', async (_, dirPath: string) => {
      return this.fileSystemService.readDirectory(dirPath);
    });

    ipcMain.handle('fs:watchDirectory', async (_, dirPath: string) => {
      return this.fileSystemService.watchDirectory(dirPath);
    });

    // Terminal Operations
    ipcMain.handle('terminal:create', async (_, options: any) => {
      return this.terminalService.createTerminal(options);
    });

    ipcMain.handle('terminal:write', async (_, terminalId: string, data: string) => {
      return this.terminalService.writeToTerminal(terminalId, data);
    });

    ipcMain.handle('terminal:resize', async (_, terminalId: string, cols: number, rows: number) => {
      return this.terminalService.resizeTerminal(terminalId, cols, rows);
    });

    // Git Operations
    ipcMain.handle('git:status', async (_, repoPath: string) => {
      return this.gitService.getStatus(repoPath);
    });

    ipcMain.handle('git:commit', async (_, repoPath: string, message: string) => {
      return this.gitService.commit(repoPath, message);
    });

    // Database Operations (temporarily disabled)
    // ipcMain.handle('db:connect', async (_, connectionString: string) => {
    //   return this.databaseService.connect(connectionString);
    // });

    // ipcMain.handle('db:query', async (_, query: string) => {
    //   return this.databaseService.executeQuery(query);
    // });

    // Window Control Operations
    ipcMain.on('window:minimize', () => {
      if (this.mainWindow) {
        this.mainWindow.minimize();
      }
    });

    ipcMain.on('window:maximize', () => {
      if (this.mainWindow) {
        if (this.mainWindow.isMaximized()) {
          this.mainWindow.unmaximize();
        } else {
          this.mainWindow.maximize();
        }
      }
    });

    ipcMain.on('window:close', () => {
      if (this.mainWindow) {
        this.mainWindow.close();
      }
    });
  }

  private async openFile(): Promise<void> {
    if (!this.mainWindow) return;

    const result = await dialog.showOpenDialog(this.mainWindow, {
      properties: ['openFile'],
      filters: [
        { name: 'All Files', extensions: ['*'] },
        { name: 'Text Files', extensions: ['txt', 'md', 'json', 'js', 'ts', 'html', 'css'] }
      ]
    });

    if (!result.canceled && result.filePaths.length > 0) {
      this.mainWindow.webContents.send('file-opened', result.filePaths[0]);
    }
  }

  private async openFolder(): Promise<void> {
    if (!this.mainWindow) return;

    const result = await dialog.showOpenDialog(this.mainWindow, {
      properties: ['openDirectory']
    });

    if (!result.canceled && result.filePaths.length > 0) {
      this.mainWindow.webContents.send('folder-opened', result.filePaths[0]);
    }
  }
}

// Initialize the IDE
console.log('Initializing Custom IDE...');
new CustomIDE();
console.log('Custom IDE initialized');