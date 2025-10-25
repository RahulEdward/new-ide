import { EventEmitter } from 'events';
import { performanceManager } from './PerformanceManager';

export interface PluginPriority {
  id: string;
  priority: 'critical' | 'high' | 'normal' | 'low';
  loadOnStartup: boolean;
  dependencies?: string[];
}

export interface LazyLoadConfig {
  enabled: boolean;
  maxConcurrent: number;
  delayBetweenLoads: number; // milliseconds
}

export class LazyPluginLoader extends EventEmitter {
  private loadQueue: Map<string, PluginPriority> = new Map();
  private loadedPlugins: Set<string> = new Set();
  private loadingPlugins: Set<string> = new Set();
  private config: LazyLoadConfig;
  private pluginLoader: any; // Reference to actual plugin manager

  constructor(config?: Partial<LazyLoadConfig>) {
    super();
    this.config = {
      enabled: true,
      maxConcurrent: 3,
      delayBetweenLoads: 100,
      ...config,
    };
  }

  setPluginLoader(loader: any): void {
    this.pluginLoader = loader;
  }

  registerPlugin(priority: PluginPriority): void {
    this.loadQueue.set(priority.id, priority);
  }

  async loadPlugins(): Promise<void> {
    if (!this.config.enabled) {
      // Load all plugins immediately
      await this.loadAllPlugins();
      return;
    }

    // Phase 1: Load critical plugins immediately
    await this.loadPluginsByPriority('critical');
    
    // Phase 2: Load high priority plugins
    await this.loadPluginsByPriority('high');
    
    // Phase 3: Load normal priority plugins in background
    setTimeout(() => this.loadPluginsByPriority('normal'), 1000);
    
    // Phase 4: Load low priority plugins when idle
    setTimeout(() => this.loadPluginsByPriority('low'), 5000);
  }

  private async loadPluginsByPriority(priority: string): Promise<void> {
    const plugins = Array.from(this.loadQueue.values())
      .filter(p => p.priority === priority);

    console.log(`📦 Loading ${plugins.length} ${priority} priority plugins...`);

    // Load in batches
    for (let i = 0; i < plugins.length; i += this.config.maxConcurrent) {
      const batch = plugins.slice(i, i + this.config.maxConcurrent);
      
      await Promise.all(
        batch.map(plugin => this.loadPlugin(plugin.id))
      );

      // Delay between batches
      if (i + this.config.maxConcurrent < plugins.length) {
        await this.delay(this.config.delayBetweenLoads);
      }
    }
  }

  private async loadPlugin(pluginId: string): Promise<void> {
    if (this.loadedPlugins.has(pluginId) || this.loadingPlugins.has(pluginId)) {
      return;
    }

    const plugin = this.loadQueue.get(pluginId);
    if (!plugin) return;

    // Check dependencies
    if (plugin.dependencies) {
      for (const depId of plugin.dependencies) {
        if (!this.loadedPlugins.has(depId)) {
          await this.loadPlugin(depId);
        }
      }
    }

    this.loadingPlugins.add(pluginId);
    const startTime = Date.now();

    try {
      // Actual plugin loading (delegated to plugin manager)
      if (this.pluginLoader && typeof this.pluginLoader.loadPlugin === 'function') {
        await this.pluginLoader.loadPlugin(pluginId);
      }

      const loadTime = Date.now() - startTime;
      performanceManager.trackPluginLoad(pluginId, loadTime);

      this.loadedPlugins.add(pluginId);
      this.loadingPlugins.delete(pluginId);
      this.loadQueue.delete(pluginId);

      this.emit('plugin-loaded', { pluginId, loadTime });
      
      console.log(`✅ Loaded plugin: ${pluginId} (${loadTime}ms)`);
    } catch (error) {
      console.error(`❌ Failed to load plugin: ${pluginId}`, error);
      this.loadingPlugins.delete(pluginId);
      this.emit('plugin-error', { pluginId, error });
    }
  }

  private async loadAllPlugins(): Promise<void> {
    const plugins = Array.from(this.loadQueue.values());
    
    for (const plugin of plugins) {
      await this.loadPlugin(plugin.id);
    }
  }

  async loadPluginOnDemand(pluginId: string): Promise<void> {
    if (this.loadedPlugins.has(pluginId)) {
      return;
    }

    console.log(`📦 Loading plugin on demand: ${pluginId}`);
    await this.loadPlugin(pluginId);
  }

  isPluginLoaded(pluginId: string): boolean {
    return this.loadedPlugins.has(pluginId);
  }

  getLoadedPlugins(): string[] {
    return Array.from(this.loadedPlugins);
  }

  getQueuedPlugins(): string[] {
    return Array.from(this.loadQueue.keys());
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Auto-detect plugin priority based on usage patterns
  autoDetectPriority(pluginId: string, usageCount: number): 'critical' | 'high' | 'normal' | 'low' {
    if (usageCount > 100) return 'critical';
    if (usageCount > 50) return 'high';
    if (usageCount > 10) return 'normal';
    return 'low';
  }

  getStats(): {
    loaded: number;
    loading: number;
    queued: number;
    total: number;
  } {
    return {
      loaded: this.loadedPlugins.size,
      loading: this.loadingPlugins.size,
      queued: this.loadQueue.size,
      total: this.loadedPlugins.size + this.loadingPlugins.size + this.loadQueue.size,
    };
  }
}

export const lazyPluginLoader = new LazyPluginLoader();
