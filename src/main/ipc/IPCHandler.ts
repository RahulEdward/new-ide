import { ipcMain, IpcMainInvokeEvent } from 'electron';
import { FileSystemService } from '../services/FileSystemService';
import { ProjectService } from '../services/ProjectService';
import { AIService } from '../services/AIService';
import { EnhancedDatabaseService } from '../services/EnhancedDatabaseService';
import { ExtensionService } from '../services/ExtensionService';
import { SettingsService } from '../services/SettingsService';
import { SearchService } from '../services/SearchService';
import { TerminalService } from '../services/TerminalService';
import { GitService } from '../services/GitService';

export class IPCHandler {
  constructor(
    private fileSystemService: FileSystemService,
    private projectService: ProjectService,
    private aiService: AIService,
    private databaseService: EnhancedDatabaseService,
    private extensionService: ExtensionService,
    private settingsService: SettingsService,
    private searchService: SearchService,
    private terminalService: TerminalService,
    private gitService: GitService
  ) {
    this.registerHandlers();
  }

  private registerHandlers(): void {
    // File System Handlers
    this.registerFileSystemHandlers();
    
    // Project Handlers
    this.registerProjectHandlers();
    
    // AI Handlers
    this.registerAIHandlers();
    
    // Database Handlers
    this.registerDatabaseHandlers();
    
    // Extension Handlers
    this.registerExtensionHandlers();
    
    // Settings Handlers
    this.registerSettingsHandlers();
    
    // Search Handlers
    this.registerSearchHandlers();
    
    // Terminal Handlers
    this.registerTerminalHandlers();
    
    // Git Handlers
    this.registerGitHandlers();
  }

  private registerFileSystemHandlers(): void {
    ipcMain.handle('fs:readFile', async (_, filePath: string) => {
      return this.fileSystemService.readFile(filePath);
    });

    ipcMain.handle('fs:writeFile', async (_, filePath: string, content: string) => {
      return this.fileSystemService.writeFile(filePath, content);
    });

    ipcMain.handle('fs:readDirectory', async (_, dirPath: string) => {
      return this.fileSystemService.readDirectory(dirPath);
    });

    ipcMain.handle('fs:createFile', async (_, filePath: string, content: string) => {
      return this.fileSystemService.createFile(filePath, content);
    });

    ipcMain.handle('fs:createDirectory', async (_, dirPath: string) => {
      return this.fileSystemService.createDirectory(dirPath);
    });

    ipcMain.handle('fs:deleteFile', async (_, filePath: string) => {
      return this.fileSystemService.deleteFile(filePath);
    });

    ipcMain.handle('fs:deleteDirectory', async (_, dirPath: string) => {
      return this.fileSystemService.deleteDirectory(dirPath);
    });

    ipcMain.handle('fs:renameItem', async (_, oldPath: string, newPath: string) => {
      return this.fileSystemService.renameItem(oldPath, newPath);
    });

    ipcMain.handle('fs:watchDirectory', async (_, dirPath: string) => {
      return this.fileSystemService.watchDirectory(dirPath);
    });

    ipcMain.handle('fs:stopWatching', async (_, dirPath: string) => {
      return this.fileSystemService.stopWatching(dirPath);
    });
  }

  private registerProjectHandlers(): void {
    ipcMain.handle('project:createWorkspace', async (_, name: string) => {
      return this.projectService.createWorkspace(name);
    });

    ipcMain.handle('project:openWorkspace', async (_, workspaceId: string) => {
      return this.projectService.openWorkspace(workspaceId);
    });

    ipcMain.handle('project:closeWorkspace', async (_, workspaceId: string) => {
      return this.projectService.closeWorkspace(workspaceId);
    });

    ipcMain.handle('project:addProject', async (_, workspaceId: string, projectPath: string) => {
      return this.projectService.addProjectToWorkspace(workspaceId, projectPath);
    });

    ipcMain.handle('project:removeProject', async (_, workspaceId: string, projectId: string) => {
      return this.projectService.removeProjectFromWorkspace(workspaceId, projectId);
    });

    ipcMain.handle('project:setActiveProject', async (_, workspaceId: string, projectId: string) => {
      return this.projectService.setActiveProject(workspaceId, projectId);
    });

    ipcMain.handle('project:getStructure', async (_, projectId: string) => {
      return this.projectService.getProjectStructure(projectId);
    });

    ipcMain.handle('project:saveSettings', async (_, projectId: string, settings: any) => {
      return this.projectService.saveProjectSettings(projectId, settings);
    });

    ipcMain.handle('project:getRecentProjects', async () => {
      return this.projectService.getRecentProjects();
    });

    ipcMain.handle('project:getActiveWorkspace', async () => {
      return this.projectService.getActiveWorkspace();
    });

    ipcMain.handle('project:getAllWorkspaces', async () => {
      return this.projectService.getAllWorkspaces();
    });
  }

  private registerAIHandlers(): void {
    ipcMain.handle('ai:initialize', async (_, apiKey: string) => {
      return this.aiService.initialize(apiKey);
    });

    ipcMain.handle('ai:sendMessage', async (_, conversationId: string, message: string, options: any) => {
      return this.aiService.sendMessage(conversationId, message, options);
    });

    ipcMain.handle('ai:explainCode', async (_, code: string, language: string) => {
      return this.aiService.explainCode(code, language);
    });

    ipcMain.handle('ai:analyzeCode', async (_, code: string, language: string) => {
      return this.aiService.analyzeCode(code, language);
    });

    ipcMain.handle('ai:refactorCode', async (_, code: string, language: string, instructions?: string) => {
      return this.aiService.refactorCode(code, language, instructions);
    });

    ipcMain.handle('ai:generateCode', async (_, description: string, language: string) => {
      return this.aiService.generateCode(description, language);
    });

    ipcMain.handle('ai:generateTests', async (_, code: string, language: string, framework?: string) => {
      return this.aiService.generateTests(code, language, framework);
    });

    ipcMain.handle('ai:generateDocumentation', async (_, code: string, language: string) => {
      return this.aiService.generateDocumentation(code, language);
    });

    ipcMain.handle('ai:generateCommitMessage', async (_, diff: string) => {
      return this.aiService.generateCommitMessage(diff);
    });

    ipcMain.handle('ai:fixCode', async (_, code: string, language: string, issue: string) => {
      return this.aiService.fixCode(code, language, issue);
    });

    ipcMain.handle('ai:clearConversation', async (_, conversationId: string) => {
      return this.aiService.clearConversation(conversationId);
    });

    ipcMain.handle('ai:getConversationHistory', async (_, conversationId: string) => {
      return this.aiService.getConversationHistory(conversationId);
    });

    ipcMain.handle('ai:isReady', async () => {
      return this.aiService.isReady();
    });
  }

  private registerDatabaseHandlers(): void {
    ipcMain.handle('db:connect', async (_, name: string, type: string, connectionString: string) => {
      return this.databaseService.connect(name, type as any, connectionString);
    });

    ipcMain.handle('db:disconnect', async (_, connectionId: string) => {
      return this.databaseService.disconnect(connectionId);
    });

    ipcMain.handle('db:executeQuery', async (_, connectionId: string, query: string, params: any[]) => {
      return this.databaseService.executeQuery(connectionId, query, params);
    });

    ipcMain.handle('db:getSchema', async (_, connectionId: string) => {
      return this.databaseService.getSchema(connectionId);
    });

    ipcMain.handle('db:getTableData', async (_, connectionId: string, tableName: string, limit: number, offset: number) => {
      return this.databaseService.getTableData(connectionId, tableName, limit, offset);
    });

    ipcMain.handle('db:getConnections', async () => {
      return this.databaseService.getConnections();
    });

    ipcMain.handle('db:setActiveConnection', async (_, connectionId: string) => {
      return this.databaseService.setActiveConnection(connectionId);
    });

    ipcMain.handle('db:getActiveConnection', async () => {
      return this.databaseService.getActiveConnection();
    });
  }

  private registerExtensionHandlers(): void {
    ipcMain.handle('extension:loadExtension', async (_, extensionPath: string) => {
      return this.extensionService.loadExtension(extensionPath);
    });

    ipcMain.handle('extension:activateExtension', async (_, extensionId: string) => {
      return this.extensionService.activateExtension(extensionId);
    });

    ipcMain.handle('extension:deactivateExtension', async (_, extensionId: string) => {
      return this.extensionService.deactivateExtension(extensionId);
    });

    ipcMain.handle('extension:installExtension', async (_, sourcePath: string) => {
      return this.extensionService.installExtension(sourcePath);
    });

    ipcMain.handle('extension:uninstallExtension', async (_, extensionId: string) => {
      return this.extensionService.uninstallExtension(extensionId);
    });

    ipcMain.handle('extension:executeCommand', async (_, command: string, ...args: any[]) => {
      return this.extensionService.executeCommand(command, ...args);
    });

    ipcMain.handle('extension:getExtensions', async () => {
      return this.extensionService.getExtensions();
    });

    ipcMain.handle('extension:getExtension', async (_, extensionId: string) => {
      return this.extensionService.getExtension(extensionId);
    });

    ipcMain.handle('extension:getCommands', async () => {
      return this.extensionService.getCommands();
    });

    ipcMain.handle('extension:getThemes', async () => {
      return this.extensionService.getThemes();
    });
  }

  private registerSettingsHandlers(): void {
    ipcMain.handle('settings:getAll', async () => {
      return this.settingsService.getAllSettings();
    });

    ipcMain.handle('settings:get', async (_, key: string) => {
      return this.settingsService.getSetting(key as any);
    });

    ipcMain.handle('settings:getNested', async (_, path: string) => {
      return this.settingsService.getNestedSetting(path);
    });

    ipcMain.handle('settings:set', async (_, key: string, value: any) => {
      return this.settingsService.setSetting(key as any, value);
    });

    ipcMain.handle('settings:setNested', async (_, path: string, value: any) => {
      return this.settingsService.setNestedSetting(path, value);
    });

    ipcMain.handle('settings:update', async (_, settings: any) => {
      return this.settingsService.updateSettings(settings);
    });

    ipcMain.handle('settings:resetAll', async () => {
      return this.settingsService.resetAllSettings();
    });

    ipcMain.handle('settings:reset', async (_, key: string) => {
      return this.settingsService.resetSetting(key as any);
    });

    ipcMain.handle('settings:export', async (_, filePath: string) => {
      return this.settingsService.exportSettings(filePath);
    });

    ipcMain.handle('settings:import', async (_, filePath: string) => {
      return this.settingsService.importSettings(filePath);
    });

    ipcMain.handle('settings:validate', async (_, settings: any) => {
      return this.settingsService.validateSettings(settings);
    });
  }

  private registerSearchHandlers(): void {
    ipcMain.handle('search:search', async (_, searchPath: string, options: any) => {
      return this.searchService.search(searchPath, options);
    });

    ipcMain.handle('search:searchWithWorker', async (_, searchPath: string, options: any) => {
      return this.searchService.searchWithWorker(searchPath, options);
    });

    ipcMain.handle('search:searchAndReplace', async (_, searchPath: string, options: any) => {
      return this.searchService.searchAndReplace(searchPath, options);
    });

    ipcMain.handle('search:cancelSearch', async (_, searchId: string) => {
      return this.searchService.cancelSearch(searchId);
    });

    ipcMain.handle('search:getActiveSearches', async () => {
      return this.searchService.getActiveSearches();
    });
  }

  private registerTerminalHandlers(): void {
    ipcMain.handle('terminal:create', async (_, options: any) => {
      return this.terminalService.createTerminal(options);
    });

    ipcMain.handle('terminal:write', async (_, terminalId: string, data: string) => {
      return this.terminalService.writeToTerminal(terminalId, data);
    });

    ipcMain.handle('terminal:resize', async (_, terminalId: string, cols: number, rows: number) => {
      return this.terminalService.resizeTerminal(terminalId, cols, rows);
    });

    ipcMain.handle('terminal:destroy', async (_, terminalId: string) => {
      return this.terminalService.killTerminal(terminalId);
    });

    ipcMain.handle('terminal:kill', async (_, terminalId: string) => {
      return this.terminalService.killTerminal(terminalId);
    });

    ipcMain.handle('terminal:executeCommand', async (_, command: string, cwd?: string) => {
      const terminalId = await this.terminalService.createTerminal({ cwd });
      await this.terminalService.writeToTerminal(terminalId, command + '\r');
      return { terminalId, command };
    });
  }

  private registerGitHandlers(): void {
    ipcMain.handle('git:status', async (_, repoPath: string) => {
      return this.gitService.getStatus(repoPath);
    });

    ipcMain.handle('git:commit', async (_, repoPath: string, message: string) => {
      return this.gitService.commit(repoPath, message);
    });

    ipcMain.handle('git:push', async (_, repoPath: string) => {
      return this.gitService.push(repoPath);
    });

    ipcMain.handle('git:pull', async (_, repoPath: string) => {
      return this.gitService.pull(repoPath);
    });

    ipcMain.handle('git:branch', async (_, repoPath: string) => {
      return this.gitService.getBranches(repoPath);
    });

    ipcMain.handle('git:checkout', async (_, repoPath: string, branch: string) => {
      return this.gitService.switchBranch(repoPath, branch);
    });

    ipcMain.handle('git:addRemote', async (_, repoPath: string, name: string, url: string) => {
      return this.gitService.addRemote(repoPath, name, url);
    });

    ipcMain.handle('git:removeRemote', async (_, repoPath: string, name: string) => {
      return this.gitService.removeRemote(repoPath, name);
    });

    ipcMain.handle('git:getCommitHistory', async (_, repoPath: string, maxCount?: number) => {
      return this.gitService.getCommitHistory(repoPath, maxCount);
    });

    ipcMain.handle('git:getDiff', async (_, repoPath: string, filePath?: string) => {
      return this.gitService.getDiff(repoPath, filePath);
    });

    ipcMain.handle('git:addFiles', async (_, repoPath: string, files: string[]) => {
      return this.gitService.addFiles(repoPath, files);
    });

    ipcMain.handle('git:getRemotes', async (_, repoPath: string) => {
      return this.gitService.getRemotes(repoPath);
    });
  }

  /**
   * Setup event forwarding from services to renderer
   */
  setupEventForwarding(webContents: Electron.WebContents): void {
    // File System events
    this.fileSystemService.on('file-added', (data) => {
      webContents.send('fs:file-added', data);
    });

    this.fileSystemService.on('file-changed', (data) => {
      webContents.send('fs:file-changed', data);
    });

    // Project events
    this.projectService.on('project-added', (data) => {
      webContents.send('project:project-added', data);
    });

    this.projectService.on('file-changed', (data) => {
      webContents.send('project:file-changed', data);
    });

    // AI events
    this.aiService.on('message-sent', (data) => {
      webContents.send('ai:message-sent', data);
    });

    // Search events
    this.searchService.on('search-progress', (data) => {
      webContents.send('search:progress', data);
    });

    this.searchService.on('search-complete', (data) => {
      webContents.send('search:complete', data);
    });

    // Extension events
    this.extensionService.on('extension-loaded', (data) => {
      webContents.send('extension:loaded', data);
    });

    // Settings events
    this.settingsService.on('settings-changed', (data) => {
      webContents.send('settings:changed', data);
    });
  }
}
