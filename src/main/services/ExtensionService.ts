import * as fs from 'fs/promises';
import * as path from 'path';
import { EventEmitter } from 'events';
import { app } from 'electron';

export interface ExtensionManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  main: string;
  icon?: string;
  engines: {
    ide: string;
  };
  activationEvents?: string[];
  contributes?: {
    commands?: ExtensionCommand[];
    menus?: ExtensionMenu[];
    themes?: ExtensionTheme[];
    languages?: ExtensionLanguage[];
    keybindings?: ExtensionKeybinding[];
  };
  dependencies?: Record<string, string>;
}

export interface ExtensionCommand {
  command: string;
  title: string;
  category?: string;
  icon?: string;
}

export interface ExtensionMenu {
  commandId: string;
  group?: string;
  when?: string;
}

export interface ExtensionTheme {
  id: string;
  label: string;
  uiTheme: 'vs' | 'vs-dark' | 'hc-black';
  path: string;
}

export interface ExtensionLanguage {
  id: string;
  extensions: string[];
  aliases?: string[];
  configuration?: string;
}

export interface ExtensionKeybinding {
  command: string;
  key: string;
  when?: string;
}

export interface ExtensionContext {
  extensionPath: string;
  globalState: ExtensionState;
  workspaceState: ExtensionState;
  subscriptions: Disposable[];
  registerCommand: (command: string, handler: (...args: any[]) => any) => Disposable;
  registerPanel: (id: string, config: any) => Disposable;
  registerTheme: (theme: ExtensionTheme) => Disposable;
}

export interface ExtensionState {
  get<T>(key: string): T | undefined;
  update(key: string, value: any): Promise<void>;
}

export interface Disposable {
  dispose(): void;
}

export interface LoadedExtension {
  manifest: ExtensionManifest;
  context: ExtensionContext;
  instance: any;
  isActive: boolean;
}

export class ExtensionService extends EventEmitter {
  private extensions: Map<string, LoadedExtension> = new Map();
  private extensionsPath: string;
  private commands: Map<string, (...args: any[]) => any> = new Map();
  private panels: Map<string, any> = new Map();
  private themes: Map<string, ExtensionTheme> = new Map();

  constructor() {
    super();
    this.extensionsPath = path.join(app.getPath('userData'), 'extensions');
  }

  /**
   * Initialize extension service
   */
  async initialize(): Promise<void> {
    try {
      // Ensure extensions directory exists
      await fs.mkdir(this.extensionsPath, { recursive: true });
      
      // Load all extensions
      await this.loadExtensions();
      
      this.emit('initialized');
    } catch (error) {
      this.emit('error', error);
      throw new Error(`Failed to initialize extension service: ${error.message}`);
    }
  }

  /**
   * Load all extensions from extensions directory
   */
  async loadExtensions(): Promise<void> {
    try {
      const extensionDirs = await fs.readdir(this.extensionsPath, { withFileTypes: true });
      
      for (const dir of extensionDirs) {
        if (dir.isDirectory()) {
          try {
            await this.loadExtension(path.join(this.extensionsPath, dir.name));
          } catch (error) {
            console.error(`Failed to load extension ${dir.name}:`, error);
            this.emit('extension-load-error', { name: dir.name, error });
          }
        }
      }
      
      this.emit('extensions-loaded', Array.from(this.extensions.values()));
    } catch (error) {
      throw new Error(`Failed to load extensions: ${error.message}`);
    }
  }

  /**
   * Load a single extension
   */
  async loadExtension(extensionPath: string): Promise<LoadedExtension> {
    try {
      // Read manifest
      const manifestPath = path.join(extensionPath, 'package.json');
      const manifestContent = await fs.readFile(manifestPath, 'utf-8');
      const manifest: ExtensionManifest = JSON.parse(manifestContent);

      // Validate manifest
      this.validateManifest(manifest);

      // Check if already loaded
      if (this.extensions.has(manifest.id)) {
        throw new Error(`Extension ${manifest.id} is already loaded`);
      }

      // Create extension context
      const context = this.createExtensionContext(extensionPath, manifest);

      // Load extension main file
      const mainPath = path.join(extensionPath, manifest.main);
      const extensionModule = require(mainPath);

      // Create loaded extension object
      const loadedExtension: LoadedExtension = {
        manifest,
        context,
        instance: extensionModule,
        isActive: false,
      };

      this.extensions.set(manifest.id, loadedExtension);

      // Check if should activate immediately
      if (this.shouldActivate(manifest)) {
        await this.activateExtension(manifest.id);
      }

      this.emit('extension-loaded', loadedExtension);

      return loadedExtension;
    } catch (error) {
      throw new Error(`Failed to load extension: ${error.message}`);
    }
  }

  /**
   * Activate an extension
   */
  async activateExtension(extensionId: string): Promise<void> {
    const extension = this.extensions.get(extensionId);
    if (!extension) {
      throw new Error(`Extension not found: ${extensionId}`);
    }

    if (extension.isActive) {
      return; // Already active
    }

    try {
      // Call activate function if exists
      if (typeof extension.instance.activate === 'function') {
        await extension.instance.activate(extension.context);
      }

      extension.isActive = true;

      this.emit('extension-activated', extension);
    } catch (error) {
      this.emit('extension-activation-error', { extension, error });
      throw new Error(`Failed to activate extension ${extensionId}: ${error.message}`);
    }
  }

  /**
   * Deactivate an extension
   */
  async deactivateExtension(extensionId: string): Promise<void> {
    const extension = this.extensions.get(extensionId);
    if (!extension) {
      throw new Error(`Extension not found: ${extensionId}`);
    }

    if (!extension.isActive) {
      return; // Already inactive
    }

    try {
      // Call deactivate function if exists
      if (typeof extension.instance.deactivate === 'function') {
        await extension.instance.deactivate();
      }

      // Dispose all subscriptions
      for (const subscription of extension.context.subscriptions) {
        subscription.dispose();
      }
      extension.context.subscriptions = [];

      extension.isActive = false;

      this.emit('extension-deactivated', extension);
    } catch (error) {
      this.emit('extension-deactivation-error', { extension, error });
      throw new Error(`Failed to deactivate extension ${extensionId}: ${error.message}`);
    }
  }

  /**
   * Install extension from path
   */
  async installExtension(sourcePath: string): Promise<LoadedExtension> {
    try {
      // Read manifest to get extension ID
      const manifestPath = path.join(sourcePath, 'package.json');
      const manifestContent = await fs.readFile(manifestPath, 'utf-8');
      const manifest: ExtensionManifest = JSON.parse(manifestContent);

      // Copy extension to extensions directory
      const targetPath = path.join(this.extensionsPath, manifest.id);
      await this.copyDirectory(sourcePath, targetPath);

      // Load the extension
      const extension = await this.loadExtension(targetPath);

      this.emit('extension-installed', extension);

      return extension;
    } catch (error) {
      throw new Error(`Failed to install extension: ${error.message}`);
    }
  }

  /**
   * Uninstall extension
   */
  async uninstallExtension(extensionId: string): Promise<void> {
    const extension = this.extensions.get(extensionId);
    if (!extension) {
      throw new Error(`Extension not found: ${extensionId}`);
    }

    try {
      // Deactivate if active
      if (extension.isActive) {
        await this.deactivateExtension(extensionId);
      }

      // Remove from loaded extensions
      this.extensions.delete(extensionId);

      // Delete extension directory
      const extensionPath = path.join(this.extensionsPath, extensionId);
      await fs.rm(extensionPath, { recursive: true, force: true });

      this.emit('extension-uninstalled', extension);
    } catch (error) {
      throw new Error(`Failed to uninstall extension: ${error.message}`);
    }
  }

  /**
   * Execute extension command
   */
  async executeCommand(command: string, ...args: any[]): Promise<any> {
    const handler = this.commands.get(command);
    if (!handler) {
      throw new Error(`Command not found: ${command}`);
    }

    try {
      return await handler(...args);
    } catch (error) {
      throw new Error(`Failed to execute command ${command}: ${error.message}`);
    }
  }

  /**
   * Get all loaded extensions
   */
  getExtensions(): LoadedExtension[] {
    return Array.from(this.extensions.values());
  }

  /**
   * Get extension by ID
   */
  getExtension(extensionId: string): LoadedExtension | undefined {
    return this.extensions.get(extensionId);
  }

  /**
   * Get all registered commands
   */
  getCommands(): string[] {
    return Array.from(this.commands.keys());
  }

  /**
   * Get all registered themes
   */
  getThemes(): ExtensionTheme[] {
    return Array.from(this.themes.values());
  }

  /**
   * Create extension context
   */
  private createExtensionContext(extensionPath: string, manifest: ExtensionManifest): ExtensionContext {
    const subscriptions: Disposable[] = [];
    const globalState = this.createExtensionState(`global-${manifest.id}`);
    const workspaceState = this.createExtensionState(`workspace-${manifest.id}`);

    return {
      extensionPath,
      globalState,
      workspaceState,
      subscriptions,
      registerCommand: (command: string, handler: (...args: any[]) => any): Disposable => {
        this.commands.set(command, handler);
        const disposable = {
          dispose: () => {
            this.commands.delete(command);
          },
        };
        subscriptions.push(disposable);
        return disposable;
      },
      registerPanel: (id: string, config: any): Disposable => {
        this.panels.set(id, config);
        const disposable = {
          dispose: () => {
            this.panels.delete(id);
          },
        };
        subscriptions.push(disposable);
        return disposable;
      },
      registerTheme: (theme: ExtensionTheme): Disposable => {
        this.themes.set(theme.id, theme);
        const disposable = {
          dispose: () => {
            this.themes.delete(theme.id);
          },
        };
        subscriptions.push(disposable);
        return disposable;
      },
    };
  }

  /**
   * Create extension state
   */
  private createExtensionState(namespace: string): ExtensionState {
    const storage = new Map<string, any>();

    return {
      get<T>(key: string): T | undefined {
        return storage.get(key);
      },
      async update(key: string, value: any): Promise<void> {
        storage.set(key, value);
        // TODO: Persist to disk
      },
    };
  }

  /**
   * Validate extension manifest
   */
  private validateManifest(manifest: ExtensionManifest): void {
    if (!manifest.id) {
      throw new Error('Extension manifest must have an id');
    }
    if (!manifest.name) {
      throw new Error('Extension manifest must have a name');
    }
    if (!manifest.version) {
      throw new Error('Extension manifest must have a version');
    }
    if (!manifest.main) {
      throw new Error('Extension manifest must have a main entry point');
    }
  }

  /**
   * Check if extension should activate
   */
  private shouldActivate(manifest: ExtensionManifest): boolean {
    // Activate if no activation events specified
    if (!manifest.activationEvents || manifest.activationEvents.length === 0) {
      return true;
    }

    // Check for * activation event (activate on startup)
    if (manifest.activationEvents.includes('*')) {
      return true;
    }

    return false;
  }

  /**
   * Copy directory recursively
   */
  private async copyDirectory(source: string, target: string): Promise<void> {
    await fs.mkdir(target, { recursive: true });
    const entries = await fs.readdir(source, { withFileTypes: true });

    for (const entry of entries) {
      const sourcePath = path.join(source, entry.name);
      const targetPath = path.join(target, entry.name);

      if (entry.isDirectory()) {
        await this.copyDirectory(sourcePath, targetPath);
      } else {
        await fs.copyFile(sourcePath, targetPath);
      }
    }
  }

  /**
   * Dispose service
   */
  async dispose(): Promise<void> {
    // Deactivate all extensions
    for (const extensionId of this.extensions.keys()) {
      try {
        await this.deactivateExtension(extensionId);
      } catch (error) {
        console.error(`Failed to deactivate extension ${extensionId}:`, error);
      }
    }

    this.extensions.clear();
    this.commands.clear();
    this.panels.clear();
    this.themes.clear();

    this.emit('disposed');
  }
}
