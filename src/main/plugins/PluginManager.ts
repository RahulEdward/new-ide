import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { VM } from 'vm2';

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  category: 'language' | 'tool' | 'ai' | 'theme' | 'workflow' | 'agent';
  main: string;
  icon?: string;
  homepage?: string;
  repository?: string;
  license?: string;
  keywords?: string[];
  engines: {
    ide: string;
  };
  dependencies?: Record<string, string>;
  permissions?: string[];
  contributes?: {
    commands?: Command[];
    languages?: Language[];
    themes?: Theme[];
    menus?: Menu[];
    keybindings?: Keybinding[];
  };
}

export interface Command {
  id: string;
  title: string;
  category?: string;
  icon?: string;
}

export interface Language {
  id: string;
  extensions: string[];
  aliases?: string[];
  configuration?: string;
}

export interface Theme {
  id: string;
  label: string;
  uiTheme: 'vs' | 'vs-dark' | 'hc-black';
  path: string;
}

export interface Menu {
  commandId: string;
  when?: string;
  group?: string;
}

export interface Keybinding {
  command: string;
  key: string;
  when?: string;
}

export interface LoadedPlugin {
  manifest: PluginManifest;
  instance: any;
  context: PluginContext;
  enabled: boolean;
  loaded: Date;
}

export interface PluginContext {
  subscriptions: Array<() => void>;
  extensionPath: string;
  globalState: Map<string, any>;
  workspaceState: Map<string, any>;
}

export class PluginManager extends EventEmitter {
  private plugins: Map<string, LoadedPlugin> = new Map();
  private pluginsPath: string;
  private watchers: Map<string, any> = new Map();

  constructor(pluginsPath: string) {
    super();
    this.pluginsPath = pluginsPath;
  }

  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.pluginsPath, { recursive: true });
      await this.loadAllPlugins();
      this.emit('initialized');
    } catch (error) {
      console.error('Failed to initialize plugin manager:', error);
      throw error;
    }
  }

  async loadAllPlugins(): Promise<void> {
    try {
      const entries = await fs.readdir(this.pluginsPath, { withFileTypes: true });
      
      for (const entry of entries) {
        if (entry.isDirectory()) {
          const pluginPath = path.join(this.pluginsPath, entry.name);
          await this.loadPlugin(pluginPath);
        }
      }

      this.emit('plugins-loaded', Array.from(this.plugins.values()));
    } catch (error) {
      console.error('Failed to load plugins:', error);
    }
  }

  async loadPlugin(pluginPath: string): Promise<LoadedPlugin | null> {
    try {
      // Read manifest
      const manifestPath = path.join(pluginPath, 'plugin.json');
      const manifestContent = await fs.readFile(manifestPath, 'utf-8');
      const manifest: PluginManifest = JSON.parse(manifestContent);

      // Validate manifest
      this.validateManifest(manifest);

      // Check if already loaded
      if (this.plugins.has(manifest.id)) {
        console.warn(`Plugin ${manifest.id} is already loaded`);
        return null;
      }

      // Check dependencies
      await this.checkDependencies(manifest);

      // Create plugin context
      const context: PluginContext = {
        subscriptions: [],
        extensionPath: pluginPath,
        globalState: new Map(),
        workspaceState: new Map(),
      };

      // Load plugin code
      const mainPath = path.join(pluginPath, manifest.main);
      const pluginCode = await fs.readFile(mainPath, 'utf-8');

      // Create secure sandbox
      const sandbox = this.createSandbox(manifest, context);

      // Execute plugin in sandbox
      const vm = new VM({
        timeout: 5000,
        sandbox,
        eval: false,
        wasm: false,
      });

      const pluginModule = vm.run(pluginCode);
      
      // Activate plugin
      let instance = null;
      if (typeof pluginModule.activate === 'function') {
        instance = await pluginModule.activate(context);
      }

      const loadedPlugin: LoadedPlugin = {
        manifest,
        instance,
        context,
        enabled: true,
        loaded: new Date(),
      };

      this.plugins.set(manifest.id, loadedPlugin);

      // Setup hot reload in development
      if (process.env.NODE_ENV === 'development') {
        this.setupHotReload(pluginPath, manifest.id);
      }

      this.emit('plugin-loaded', loadedPlugin);
      console.log(`✅ Plugin loaded: ${manifest.name} v${manifest.version}`);

      return loadedPlugin;
    } catch (error: any) {
      console.error(`Failed to load plugin from ${pluginPath}:`, error);
      this.emit('plugin-error', { path: pluginPath, error });
      return null;
    }
  }

  private validateManifest(manifest: PluginManifest): void {
    const required = ['id', 'name', 'version', 'main', 'category', 'engines'];
    
    for (const field of required) {
      if (!(field in manifest)) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    // Validate version format
    if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) {
      throw new Error('Invalid version format. Use semver (e.g., 1.0.0)');
    }

    // Validate category
    const validCategories = ['language', 'tool', 'ai', 'theme', 'workflow', 'agent'];
    if (!validCategories.includes(manifest.category)) {
      throw new Error(`Invalid category: ${manifest.category}`);
    }
  }

  private async checkDependencies(manifest: PluginManifest): Promise<void> {
    if (!manifest.dependencies) return;

    for (const [depId, depVersion] of Object.entries(manifest.dependencies)) {
      const dep = this.plugins.get(depId);
      
      if (!dep) {
        throw new Error(`Missing dependency: ${depId}`);
      }

      if (!this.isVersionCompatible(dep.manifest.version, depVersion)) {
        throw new Error(`Incompatible dependency version: ${depId}@${depVersion}`);
      }
    }
  }

  private isVersionCompatible(installed: string, required: string): boolean {
    // Simple version check (can be enhanced with semver)
    const [iMajor, iMinor] = installed.split('.').map(Number);
    const [rMajor, rMinor] = required.replace(/[^0-9.]/g, '').split('.').map(Number);
    
    return iMajor === rMajor && iMinor >= rMinor;
  }

  private createSandbox(manifest: PluginManifest, context: PluginContext): any {
    const api = this.createPluginAPI(manifest, context);

    return {
      console: {
        log: (...args: any[]) => console.log(`[${manifest.id}]`, ...args),
        error: (...args: any[]) => console.error(`[${manifest.id}]`, ...args),
        warn: (...args: any[]) => console.warn(`[${manifest.id}]`, ...args),
      },
      setTimeout,
      setInterval,
      clearTimeout,
      clearInterval,
      Promise,
      JSON,
      Math,
      Date,
      Array,
      Object,
      String,
      Number,
      Boolean,
      ide: api,
      module: { exports: {} },
      exports: {},
    };
  }

  private createPluginAPI(manifest: PluginManifest, context: PluginContext): any {
    return {
      // Commands API
      commands: {
        registerCommand: (id: string, callback: Function) => {
          this.emit('command-registered', { pluginId: manifest.id, commandId: id, callback });
          context.subscriptions.push(() => {
            this.emit('command-unregistered', { pluginId: manifest.id, commandId: id });
          });
        },
        executeCommand: (id: string, ...args: any[]) => {
          this.emit('execute-command', { commandId: id, args });
        },
      },

      // Window API
      window: {
        showInformationMessage: (message: string) => {
          this.emit('show-message', { type: 'info', message });
        },
        showWarningMessage: (message: string) => {
          this.emit('show-message', { type: 'warning', message });
        },
        showErrorMessage: (message: string) => {
          this.emit('show-message', { type: 'error', message });
        },
      },

      // Workspace API
      workspace: {
        getConfiguration: (section?: string) => {
          return this.emit('get-configuration', { pluginId: manifest.id, section });
        },
        onDidChangeConfiguration: (callback: Function) => {
          this.on('configuration-changed', callback);
          context.subscriptions.push(() => {
            this.off('configuration-changed', callback);
          });
        },
      },

      // Languages API
      languages: {
        registerLanguage: (config: Language) => {
          this.emit('language-registered', { pluginId: manifest.id, config });
        },
      },

      // AI API (if plugin has AI permission)
      ai: manifest.permissions?.includes('ai') ? {
        analyze: (code: string) => {
          return this.emit('ai-analyze', { pluginId: manifest.id, code });
        },
        generate: (prompt: string) => {
          return this.emit('ai-generate', { pluginId: manifest.id, prompt });
        },
      } : undefined,
    };
  }

  private setupHotReload(pluginPath: string, pluginId: string): void {
    const chokidar = require('chokidar');
    
    const watcher = chokidar.watch(pluginPath, {
      ignored: /(^|[\/\\])\../,
      persistent: true,
    });

    watcher.on('change', async (filePath: string) => {
      console.log(`🔄 Hot reloading plugin: ${pluginId}`);
      await this.reloadPlugin(pluginId);
    });

    this.watchers.set(pluginId, watcher);
  }

  async reloadPlugin(pluginId: string): Promise<void> {
    try {
      const plugin = this.plugins.get(pluginId);
      if (!plugin) return;

      // Deactivate old plugin
      await this.unloadPlugin(pluginId);

      // Load new version
      const pluginPath = plugin.context.extensionPath;
      await this.loadPlugin(pluginPath);

      this.emit('plugin-reloaded', pluginId);
    } catch (error) {
      console.error(`Failed to reload plugin ${pluginId}:`, error);
    }
  }

  async unloadPlugin(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) return;

    try {
      // Call deactivate if exists
      if (plugin.instance && typeof plugin.instance.deactivate === 'function') {
        await plugin.instance.deactivate();
      }

      // Clean up subscriptions
      for (const dispose of plugin.context.subscriptions) {
        dispose();
      }

      // Stop hot reload watcher
      const watcher = this.watchers.get(pluginId);
      if (watcher) {
        await watcher.close();
        this.watchers.delete(pluginId);
      }

      this.plugins.delete(pluginId);
      this.emit('plugin-unloaded', pluginId);
      
      console.log(`❌ Plugin unloaded: ${plugin.manifest.name}`);
    } catch (error) {
      console.error(`Failed to unload plugin ${pluginId}:`, error);
    }
  }

  async enablePlugin(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (plugin) {
      plugin.enabled = true;
      this.emit('plugin-enabled', pluginId);
    }
  }

  async disablePlugin(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (plugin) {
      plugin.enabled = false;
      this.emit('plugin-disabled', pluginId);
    }
  }

  getPlugin(pluginId: string): LoadedPlugin | undefined {
    return this.plugins.get(pluginId);
  }

  getAllPlugins(): LoadedPlugin[] {
    return Array.from(this.plugins.values());
  }

  getPluginsByCategory(category: string): LoadedPlugin[] {
    return Array.from(this.plugins.values()).filter(
      p => p.manifest.category === category
    );
  }

  async installPlugin(pluginUrl: string): Promise<void> {
    // Download and install plugin from marketplace
    this.emit('plugin-installing', pluginUrl);
    // Implementation for downloading and extracting plugin
  }

  async uninstallPlugin(pluginId: string): Promise<void> {
    await this.unloadPlugin(pluginId);
    
    const plugin = this.plugins.get(pluginId);
    if (plugin) {
      // Delete plugin directory
      await fs.rm(plugin.context.extensionPath, { recursive: true, force: true });
      this.emit('plugin-uninstalled', pluginId);
    }
  }
}
