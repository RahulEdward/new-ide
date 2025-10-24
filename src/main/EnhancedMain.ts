import { app, BrowserWindow, Menu, dialog } from 'electron';
import * as path from 'path';
import { FileSystemService } from './services/FileSystemService';
import { ProjectService } from './services/ProjectService';
import { AIService } from './services/AIService';
import { EnhancedDatabaseService } from './services/EnhancedDatabaseService';
import { ExtensionService } from './services/ExtensionService';
import { SettingsService } from './services/SettingsService';
import { SearchService } from './services/SearchService';
import { TerminalService } from './services/TerminalService';
import { GitService } from './services/GitService';
import { IPCHandler } from './ipc/IPCHandler';

/**
 * Enhanced IDE Application with Microservices Architecture
 */
class EnhancedIDE {
  private mainWindow: BrowserWindow | null = null;
  
  // Services
  private fileSystemService: FileSystemService;
  private projectService: ProjectService;
  private aiService: AIService;
  private databaseService: EnhancedDatabaseService;
  private extensionService: ExtensionService;
  private settingsService: SettingsService;
  private searchService: SearchService;
  private terminalService: TerminalService;
  private gitService: GitService;
  
  // IPC Handler
  private ipcHandler: IPCHandler;

  constructor() {
    // Initialize all services
    this.fileSystemService = new FileSystemService();
    this.projectService = new ProjectService();
    this.aiService = new AIService();
    this.databaseService = new EnhancedDatabaseService();
    this.extensionService = new ExtensionService();
    this.settingsService = new SettingsService();
    this.searchService = new SearchService();
    this.terminalService = new TerminalService();
    this.gitService = new GitService();
    
    // Initialize IPC Handler with all services
    this.ipcHandler = new IPCHandler(
      this.fileSystemService,
      this.projectService,
      this.aiService,
      this.databaseService,
      this.extensionService,
      this.settingsService,
      this.searchService,
      this.terminalService,
      this.gitService
    );
    
    this.setupEventHandlers();
    this.initializeServices();
  }

  /**
   * Initialize all services
   */
  private async initializeServices(): Promise<void> {
    try {
      console.log('Initializing services...');
      
      // Initialize database service
      await this.databaseService.initialize();
      console.log('✓ Database service initialized');
      
      // Initialize extension service
      await this.extensionService.initialize();
      console.log('✓ Extension service initialized');
      
      // Load settings
      const settings = this.settingsService.getAllSettings();
      console.log('✓ Settings loaded');
      
      // Initialize AI service if API key is available
      if (settings.ai.enabled && settings.ai.apiKey) {
        try {
          await this.aiService.initialize(settings.ai.apiKey);
          console.log('✓ AI service initialized');
        } catch (error) {
          console.error('Failed to initialize AI service:', error);
        }
      }
      
      console.log('All services initialized successfully');
    } catch (error) {
      console.error('Failed to initialize services:', error);
    }
  }

  /**
   * Setup application event handlers
   */
  private setupEventHandlers(): void {
    app.whenReady().then(() => {
      this.createWindow();
      this.setupMenu();
    });

    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        this.cleanup();
        app.quit();
      }
    });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.createWindow();
      }
    });

    app.on('before-quit', () => {
      this.cleanup();
    });
  }

  /**
   * Create main window
   */
  private createWindow(): void {
    const settings = this.settingsService.getAllSettings();
    
    this.mainWindow = new BrowserWindow({
      width: 1400,
      height: 900,
      minWidth: 800,
      minHeight: 600,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        enableRemoteModule: false,
        preload: path.join(__dirname, 'preload.js'),
      },
      titleBarStyle: 'hidden',
      titleBarOverlay: {
        color: settings.appearance.theme === 'dark' ? '#1e1e1e' : '#ffffff',
        symbolColor: settings.appearance.theme === 'dark' ? '#ffffff' : '#000000',
      },
      show: false,
    });

    const isDev = process.env.NODE_ENV === 'development';
    
    if (isDev) {
      this.mainWindow.loadURL('http://localhost:3000');
      this.mainWindow.webContents.openDevTools();
    } else {
      this.mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
    }

    this.mainWindow.once('ready-to-show', () => {
      this.mainWindow?.show();
      
      // Setup event forwarding to renderer
      if (this.mainWindow) {
        this.ipcHandler.setupEventForwarding(this.mainWindow.webContents);
      }
    });

    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
    });

    // Handle window zoom
    this.mainWindow.webContents.on('zoom-changed', (event, zoomDirection) => {
      const currentZoom = this.settingsService.getNestedSetting('appearance.zoomLevel');
      const newZoom = zoomDirection === 'in' ? currentZoom + 0.5 : currentZoom - 0.5;
      this.settingsService.setNestedSetting('appearance.zoomLevel', newZoom);
    });
  }

  /**
   * Setup application menu
   */
  private setupMenu(): void {
    const template: Electron.MenuItemConstructorOptions[] = [
      {
        label: 'File',
        submenu: [
          {
            label: 'New File',
            accelerator: 'CmdOrCtrl+N',
            click: () => this.mainWindow?.webContents.send('menu:new-file'),
          },
          {
            label: 'New Folder',
            accelerator: 'CmdOrCtrl+Shift+N',
            click: () => this.mainWindow?.webContents.send('menu:new-folder'),
          },
          { type: 'separator' },
          {
            label: 'Open File',
            accelerator: 'CmdOrCtrl+O',
            click: () => this.openFile(),
          },
          {
            label: 'Open Folder',
            accelerator: 'CmdOrCtrl+Shift+O',
            click: () => this.openFolder(),
          },
          { type: 'separator' },
          {
            label: 'Save',
            accelerator: 'CmdOrCtrl+S',
            click: () => this.mainWindow?.webContents.send('menu:save'),
          },
          {
            label: 'Save As',
            accelerator: 'CmdOrCtrl+Shift+S',
            click: () => this.mainWindow?.webContents.send('menu:save-as'),
          },
          {
            label: 'Save All',
            accelerator: 'CmdOrCtrl+K S',
            click: () => this.mainWindow?.webContents.send('menu:save-all'),
          },
          { type: 'separator' },
          {
            label: 'Preferences',
            accelerator: 'CmdOrCtrl+,',
            click: () => this.mainWindow?.webContents.send('menu:preferences'),
          },
          { type: 'separator' },
          {
            label: 'Exit',
            accelerator: 'CmdOrCtrl+Q',
            click: () => app.quit(),
          },
        ],
      },
      {
        label: 'Edit',
        submenu: [
          { role: 'undo' },
          { role: 'redo' },
          { type: 'separator' },
          { role: 'cut' },
          { role: 'copy' },
          { role: 'paste' },
          { role: 'delete' },
          { type: 'separator' },
          { role: 'selectAll' },
          { type: 'separator' },
          {
            label: 'Find',
            accelerator: 'CmdOrCtrl+F',
            click: () => this.mainWindow?.webContents.send('menu:find'),
          },
          {
            label: 'Replace',
            accelerator: 'CmdOrCtrl+H',
            click: () => this.mainWindow?.webContents.send('menu:replace'),
          },
          {
            label: 'Find in Files',
            accelerator: 'CmdOrCtrl+Shift+F',
            click: () => this.mainWindow?.webContents.send('menu:find-in-files'),
          },
        ],
      },
      {
        label: 'View',
        submenu: [
          {
            label: 'Command Palette',
            accelerator: 'CmdOrCtrl+Shift+P',
            click: () => this.mainWindow?.webContents.send('menu:command-palette'),
          },
          { type: 'separator' },
          {
            label: 'Explorer',
            accelerator: 'CmdOrCtrl+Shift+E',
            click: () => this.mainWindow?.webContents.send('menu:toggle-explorer'),
          },
          {
            label: 'Search',
            accelerator: 'CmdOrCtrl+Shift+F',
            click: () => this.mainWindow?.webContents.send('menu:toggle-search'),
          },
          {
            label: 'Source Control',
            accelerator: 'CmdOrCtrl+Shift+G',
            click: () => this.mainWindow?.webContents.send('menu:toggle-git'),
          },
          {
            label: 'Extensions',
            accelerator: 'CmdOrCtrl+Shift+X',
            click: () => this.mainWindow?.webContents.send('menu:toggle-extensions'),
          },
          { type: 'separator' },
          {
            label: 'Terminal',
            accelerator: 'CmdOrCtrl+`',
            click: () => this.mainWindow?.webContents.send('menu:toggle-terminal'),
          },
          {
            label: 'Output',
            accelerator: 'CmdOrCtrl+Shift+U',
            click: () => this.mainWindow?.webContents.send('menu:toggle-output'),
          },
          { type: 'separator' },
          { role: 'reload' },
          { role: 'forceReload' },
          { role: 'toggleDevTools' },
          { type: 'separator' },
          { role: 'resetZoom' },
          { role: 'zoomIn' },
          { role: 'zoomOut' },
          { type: 'separator' },
          { role: 'togglefullscreen' },
        ],
      },
      {
        label: 'AI',
        submenu: [
          {
            label: 'AI Chat',
            accelerator: 'CmdOrCtrl+Shift+A',
            click: () => this.mainWindow?.webContents.send('menu:ai-chat'),
          },
          {
            label: 'Explain Code',
            accelerator: 'CmdOrCtrl+Shift+E',
            click: () => this.mainWindow?.webContents.send('menu:ai-explain'),
          },
          {
            label: 'Generate Code',
            accelerator: 'CmdOrCtrl+Shift+G',
            click: () => this.mainWindow?.webContents.send('menu:ai-generate'),
          },
          {
            label: 'Refactor',
            accelerator: 'CmdOrCtrl+Shift+R',
            click: () => this.mainWindow?.webContents.send('menu:ai-refactor'),
          },
          { type: 'separator' },
          {
            label: 'Generate Tests',
            click: () => this.mainWindow?.webContents.send('menu:ai-tests'),
          },
          {
            label: 'Generate Documentation',
            click: () => this.mainWindow?.webContents.send('menu:ai-docs'),
          },
          { type: 'separator' },
          {
            label: 'AI Settings',
            click: () => this.mainWindow?.webContents.send('menu:ai-settings'),
          },
        ],
      },
      {
        label: 'Help',
        submenu: [
          {
            label: 'Welcome',
            click: () => this.mainWindow?.webContents.send('menu:welcome'),
          },
          {
            label: 'Documentation',
            click: () => this.mainWindow?.webContents.send('menu:documentation'),
          },
          {
            label: 'Keyboard Shortcuts',
            accelerator: 'CmdOrCtrl+K CmdOrCtrl+S',
            click: () => this.mainWindow?.webContents.send('menu:shortcuts'),
          },
          { type: 'separator' },
          {
            label: 'Check for Updates',
            click: () => this.mainWindow?.webContents.send('menu:check-updates'),
          },
          {
            label: 'About',
            click: () => this.showAbout(),
          },
        ],
      },
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
  }

  /**
   * Open file dialog
   */
  private async openFile(): Promise<void> {
    if (!this.mainWindow) return;

    const result = await dialog.showOpenDialog(this.mainWindow, {
      properties: ['openFile'],
      filters: [
        { name: 'All Files', extensions: ['*'] },
        { name: 'Text Files', extensions: ['txt', 'md', 'json', 'js', 'ts', 'html', 'css'] },
      ],
    });

    if (!result.canceled && result.filePaths.length > 0) {
      this.mainWindow.webContents.send('file-opened', result.filePaths[0]);
    }
  }

  /**
   * Open folder dialog
   */
  private async openFolder(): Promise<void> {
    if (!this.mainWindow) return;

    const result = await dialog.showOpenDialog(this.mainWindow, {
      properties: ['openDirectory'],
    });

    if (!result.canceled && result.filePaths.length > 0) {
      this.mainWindow.webContents.send('folder-opened', result.filePaths[0]);
    }
  }

  /**
   * Show about dialog
   */
  private showAbout(): void {
    if (!this.mainWindow) return;

    dialog.showMessageBox(this.mainWindow, {
      type: 'info',
      title: 'About Modern AI IDE',
      message: 'Modern AI IDE',
      detail: `Version: 1.0.0\nElectron: ${process.versions.electron}\nChrome: ${process.versions.chrome}\nNode: ${process.versions.node}`,
    });
  }

  /**
   * Cleanup services before quit
   */
  private async cleanup(): Promise<void> {
    console.log('Cleaning up services...');
    
    try {
      await this.databaseService.dispose();
      await this.extensionService.dispose();
      await this.projectService.dispose();
      await this.searchService.dispose();
      this.settingsService.dispose();
      this.aiService.dispose();
      
      console.log('Cleanup complete');
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }
}

// Initialize the IDE
new EnhancedIDE();
