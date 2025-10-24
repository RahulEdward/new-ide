import * as fs from 'fs/promises';
import * as path from 'path';
import { EventEmitter } from 'events';
import * as chokidar from 'chokidar';

export interface Project {
  id: string;
  name: string;
  path: string;
  type: 'node' | 'python' | 'java' | 'web' | 'other';
  createdAt: Date;
  lastOpened: Date;
  settings: ProjectSettings;
}

export interface ProjectSettings {
  language?: string;
  framework?: string;
  buildCommand?: string;
  runCommand?: string;
  testCommand?: string;
  excludedPaths?: string[];
  includedExtensions?: string[];
  formatter?: string;
  linter?: string;
}

export interface Workspace {
  id: string;
  name: string;
  projects: Project[];
  activeProject: string | null;
  settings: WorkspaceSettings;
}

export interface WorkspaceSettings {
  theme?: string;
  fontSize?: number;
  tabSize?: number;
  autoSave?: boolean;
  autoSaveDelay?: number;
}

export interface ProjectFile {
  path: string;
  name: string;
  type: 'file' | 'directory';
  size?: number;
  modified?: Date;
  extension?: string;
}

export class ProjectService extends EventEmitter {
  private workspaces: Map<string, Workspace> = new Map();
  private activeWorkspace: string | null = null;
  private watchers: Map<string, chokidar.FSWatcher> = new Map();
  private recentProjects: Project[] = [];
  private maxRecentProjects = 10;

  constructor() {
    super();
  }

  /**
   * Create a new workspace
   */
  async createWorkspace(name: string): Promise<Workspace> {
    const workspace: Workspace = {
      id: this.generateId(),
      name,
      projects: [],
      activeProject: null,
      settings: {
        theme: 'dark',
        fontSize: 14,
        tabSize: 2,
        autoSave: true,
        autoSaveDelay: 1000,
      },
    };

    this.workspaces.set(workspace.id, workspace);
    this.emit('workspace-created', workspace);

    return workspace;
  }

  /**
   * Open an existing workspace
   */
  async openWorkspace(workspaceId: string): Promise<Workspace> {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      throw new Error(`Workspace not found: ${workspaceId}`);
    }

    this.activeWorkspace = workspaceId;
    this.emit('workspace-opened', workspace);

    return workspace;
  }

  /**
   * Close workspace
   */
  async closeWorkspace(workspaceId: string): Promise<void> {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      throw new Error(`Workspace not found: ${workspaceId}`);
    }

    // Stop watching all projects in workspace
    for (const project of workspace.projects) {
      await this.stopWatchingProject(project.id);
    }

    if (this.activeWorkspace === workspaceId) {
      this.activeWorkspace = null;
    }

    this.emit('workspace-closed', workspace);
  }

  /**
   * Add project to workspace
   */
  async addProjectToWorkspace(workspaceId: string, projectPath: string): Promise<Project> {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      throw new Error(`Workspace not found: ${workspaceId}`);
    }

    // Detect project type
    const projectType = await this.detectProjectType(projectPath);
    const projectName = path.basename(projectPath);

    const project: Project = {
      id: this.generateId(),
      name: projectName,
      path: projectPath,
      type: projectType,
      createdAt: new Date(),
      lastOpened: new Date(),
      settings: await this.loadProjectSettings(projectPath),
    };

    workspace.projects.push(project);
    
    // Set as active if it's the first project
    if (!workspace.activeProject) {
      workspace.activeProject = project.id;
    }

    // Add to recent projects
    this.addToRecentProjects(project);

    // Start watching project
    await this.watchProject(project);

    this.emit('project-added', { workspace, project });

    return project;
  }

  /**
   * Remove project from workspace
   */
  async removeProjectFromWorkspace(workspaceId: string, projectId: string): Promise<void> {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      throw new Error(`Workspace not found: ${workspaceId}`);
    }

    const projectIndex = workspace.projects.findIndex(p => p.id === projectId);
    if (projectIndex === -1) {
      throw new Error(`Project not found: ${projectId}`);
    }

    const project = workspace.projects[projectIndex];
    
    // Stop watching
    await this.stopWatchingProject(projectId);

    // Remove from workspace
    workspace.projects.splice(projectIndex, 1);

    // Update active project if needed
    if (workspace.activeProject === projectId) {
      workspace.activeProject = workspace.projects.length > 0 ? workspace.projects[0].id : null;
    }

    this.emit('project-removed', { workspace, project });
  }

  /**
   * Set active project in workspace
   */
  async setActiveProject(workspaceId: string, projectId: string): Promise<void> {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      throw new Error(`Workspace not found: ${workspaceId}`);
    }

    const project = workspace.projects.find(p => p.id === projectId);
    if (!project) {
      throw new Error(`Project not found: ${projectId}`);
    }

    workspace.activeProject = projectId;
    project.lastOpened = new Date();

    this.emit('active-project-changed', { workspace, project });
  }

  /**
   * Get project structure
   */
  async getProjectStructure(projectId: string): Promise<ProjectFile[]> {
    const project = this.findProject(projectId);
    if (!project) {
      throw new Error(`Project not found: ${projectId}`);
    }

    return this.readProjectDirectory(project.path, project.settings.excludedPaths || []);
  }

  /**
   * Read project directory recursively
   */
  private async readProjectDirectory(
    dirPath: string,
    excludedPaths: string[],
    depth: number = 0,
    maxDepth: number = 10
  ): Promise<ProjectFile[]> {
    if (depth > maxDepth) return [];

    try {
      const items = await fs.readdir(dirPath, { withFileTypes: true });
      const files: ProjectFile[] = [];

      for (const item of items) {
        const itemPath = path.join(dirPath, item.name);
        
        // Skip excluded paths
        if (this.isExcluded(itemPath, excludedPaths)) {
          continue;
        }

        const stats = await fs.stat(itemPath);
        
        const file: ProjectFile = {
          path: itemPath,
          name: item.name,
          type: item.isDirectory() ? 'directory' : 'file',
          size: stats.size,
          modified: stats.mtime,
          extension: item.isFile() ? path.extname(item.name) : undefined,
        };

        files.push(file);
      }

      return files.sort((a, b) => {
        if (a.type !== b.type) {
          return a.type === 'directory' ? -1 : 1;
        }
        return a.name.localeCompare(b.name);
      });
    } catch (error) {
      throw new Error(`Failed to read directory: ${error.message}`);
    }
  }

  /**
   * Watch project for changes
   */
  private async watchProject(project: Project): Promise<void> {
    const watcher = chokidar.watch(project.path, {
      ignored: /(^|[\/\\])\../, // ignore dotfiles
      persistent: true,
      ignoreInitial: true,
      depth: 10,
    });

    watcher
      .on('add', (filePath) => {
        this.emit('file-added', { projectId: project.id, filePath });
      })
      .on('change', (filePath) => {
        this.emit('file-changed', { projectId: project.id, filePath });
      })
      .on('unlink', (filePath) => {
        this.emit('file-deleted', { projectId: project.id, filePath });
      })
      .on('addDir', (dirPath) => {
        this.emit('directory-added', { projectId: project.id, dirPath });
      })
      .on('unlinkDir', (dirPath) => {
        this.emit('directory-deleted', { projectId: project.id, dirPath });
      });

    this.watchers.set(project.id, watcher);
  }

  /**
   * Stop watching project
   */
  private async stopWatchingProject(projectId: string): Promise<void> {
    const watcher = this.watchers.get(projectId);
    if (watcher) {
      await watcher.close();
      this.watchers.delete(projectId);
    }
  }

  /**
   * Detect project type
   */
  private async detectProjectType(projectPath: string): Promise<Project['type']> {
    try {
      const files = await fs.readdir(projectPath);
      
      if (files.includes('package.json')) {
        return 'node';
      } else if (files.includes('requirements.txt') || files.includes('setup.py')) {
        return 'python';
      } else if (files.includes('pom.xml') || files.includes('build.gradle')) {
        return 'java';
      } else if (files.includes('index.html') || files.includes('index.htm')) {
        return 'web';
      }
      
      return 'other';
    } catch (error) {
      return 'other';
    }
  }

  /**
   * Load project settings
   */
  private async loadProjectSettings(projectPath: string): Promise<ProjectSettings> {
    const settingsPath = path.join(projectPath, '.ide', 'settings.json');
    
    try {
      const content = await fs.readFile(settingsPath, 'utf-8');
      return JSON.parse(content);
    } catch (error) {
      // Return default settings if file doesn't exist
      return {
        excludedPaths: ['node_modules', '.git', 'dist', 'build', '__pycache__'],
        includedExtensions: ['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.css', '.html'],
      };
    }
  }

  /**
   * Save project settings
   */
  async saveProjectSettings(projectId: string, settings: ProjectSettings): Promise<void> {
    const project = this.findProject(projectId);
    if (!project) {
      throw new Error(`Project not found: ${projectId}`);
    }

    project.settings = { ...project.settings, ...settings };

    const settingsDir = path.join(project.path, '.ide');
    const settingsPath = path.join(settingsDir, 'settings.json');

    try {
      await fs.mkdir(settingsDir, { recursive: true });
      await fs.writeFile(settingsPath, JSON.stringify(settings, null, 2));
      this.emit('project-settings-saved', { project, settings });
    } catch (error) {
      throw new Error(`Failed to save project settings: ${error.message}`);
    }
  }

  /**
   * Get recent projects
   */
  getRecentProjects(): Project[] {
    return this.recentProjects;
  }

  /**
   * Add to recent projects
   */
  private addToRecentProjects(project: Project): void {
    // Remove if already exists
    this.recentProjects = this.recentProjects.filter(p => p.id !== project.id);
    
    // Add to beginning
    this.recentProjects.unshift(project);
    
    // Keep only max recent projects
    if (this.recentProjects.length > this.maxRecentProjects) {
      this.recentProjects = this.recentProjects.slice(0, this.maxRecentProjects);
    }
  }

  /**
   * Find project by ID
   */
  private findProject(projectId: string): Project | null {
    for (const workspace of this.workspaces.values()) {
      const project = workspace.projects.find(p => p.id === projectId);
      if (project) return project;
    }
    return null;
  }

  /**
   * Check if path is excluded
   */
  private isExcluded(itemPath: string, excludedPaths: string[]): boolean {
    return excludedPaths.some(excluded => itemPath.includes(excluded));
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get active workspace
   */
  getActiveWorkspace(): Workspace | null {
    return this.activeWorkspace ? this.workspaces.get(this.activeWorkspace) || null : null;
  }

  /**
   * Get all workspaces
   */
  getAllWorkspaces(): Workspace[] {
    return Array.from(this.workspaces.values());
  }

  /**
   * Dispose service
   */
  async dispose(): Promise<void> {
    // Close all watchers
    for (const watcher of this.watchers.values()) {
      await watcher.close();
    }
    this.watchers.clear();
    this.workspaces.clear();
    this.recentProjects = [];
    this.emit('disposed');
  }
}
