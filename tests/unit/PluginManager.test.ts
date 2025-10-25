import { PluginManager } from '../../src/main/plugins/PluginManager';
import * as fs from 'fs/promises';
import * as path from 'path';

describe.skip('PluginManager', () => {
  let pluginManager: PluginManager;
  const testPluginsPath = path.join(__dirname, '../fixtures/plugins');

  beforeEach(() => {
    pluginManager = new PluginManager(testPluginsPath);
  });

  afterEach(async () => {
    // Cleanup
    const plugins = pluginManager.getAllPlugins();
    for (const plugin of plugins) {
      await pluginManager.unloadPlugin(plugin.manifest.id);
    }
  });

  describe('initialization', () => {
    it('should initialize successfully', async () => {
      await expect(pluginManager.initialize()).resolves.not.toThrow();
    });

    it('should create plugins directory if not exists', async () => {
      await pluginManager.initialize();
      const exists = await fs.access(testPluginsPath).then(() => true).catch(() => false);
      expect(exists).toBe(true);
    });

    it('should emit initialized event', async () => {
      const initSpy = jest.fn();
      pluginManager.on('initialized', initSpy);
      
      await pluginManager.initialize();
      
      expect(initSpy).toHaveBeenCalled();
    });
  });

  describe('plugin loading', () => {
    it('should load valid plugin', async () => {
      const pluginPath = path.join(testPluginsPath, 'test-plugin');
      const plugin = await pluginManager.loadPlugin(pluginPath);
      
      expect(plugin).not.toBeNull();
      expect(plugin?.manifest.id).toBe('test-plugin');
      expect(plugin?.enabled).toBe(true);
    });

    it('should reject invalid manifest', async () => {
      const pluginPath = path.join(testPluginsPath, 'invalid-plugin');
      const plugin = await pluginManager.loadPlugin(pluginPath);
      
      expect(plugin).toBeNull();
    });

    it('should handle missing dependencies', async () => {
      const pluginPath = path.join(testPluginsPath, 'plugin-with-deps');
      const plugin = await pluginManager.loadPlugin(pluginPath);
      
      expect(plugin).toBeNull();
    });

    it('should emit plugin-loaded event', async () => {
      const loadSpy = jest.fn();
      pluginManager.on('plugin-loaded', loadSpy);
      
      const pluginPath = path.join(testPluginsPath, 'test-plugin');
      await pluginManager.loadPlugin(pluginPath);
      
      expect(loadSpy).toHaveBeenCalled();
    });

    it('should track plugin load time', async () => {
      const pluginPath = path.join(testPluginsPath, 'test-plugin');
      const plugin = await pluginManager.loadPlugin(pluginPath);
      
      expect(plugin?.loaded).toBeInstanceOf(Date);
    });
  });

  describe('plugin management', () => {
    beforeEach(async () => {
      const pluginPath = path.join(testPluginsPath, 'test-plugin');
      await pluginManager.loadPlugin(pluginPath);
    });

    it('should get plugin by id', () => {
      const plugin = pluginManager.getPlugin('test-plugin');
      
      expect(plugin).not.toBeUndefined();
      expect(plugin?.manifest.name).toBe('Test Plugin');
    });

    it('should get all plugins', () => {
      const plugins = pluginManager.getAllPlugins();
      
      expect(plugins.length).toBeGreaterThan(0);
      expect(plugins[0].manifest.id).toBe('test-plugin');
    });

    it('should enable plugin', async () => {
      await pluginManager.disablePlugin('test-plugin');
      await pluginManager.enablePlugin('test-plugin');
      
      const plugin = pluginManager.getPlugin('test-plugin');
      expect(plugin?.enabled).toBe(true);
    });

    it('should disable plugin', async () => {
      await pluginManager.disablePlugin('test-plugin');
      
      const plugin = pluginManager.getPlugin('test-plugin');
      expect(plugin?.enabled).toBe(false);
    });

    it('should unload plugin', async () => {
      await pluginManager.unloadPlugin('test-plugin');
      
      const plugin = pluginManager.getPlugin('test-plugin');
      expect(plugin).toBeUndefined();
    });

    it('should get plugins by category', () => {
      const toolPlugins = pluginManager.getPluginsByCategory('tool');
      
      expect(toolPlugins.length).toBeGreaterThan(0);
      expect(toolPlugins[0].manifest.category).toBe('tool');
    });
  });

  describe('plugin sandbox', () => {
    it('should execute plugin in sandbox', async () => {
      const pluginPath = path.join(testPluginsPath, 'test-plugin');
      const plugin = await pluginManager.loadPlugin(pluginPath);
      
      expect(plugin?.instance).toBeDefined();
    });

    it('should provide plugin API', async () => {
      const pluginPath = path.join(testPluginsPath, 'test-plugin');
      const plugin = await pluginManager.loadPlugin(pluginPath);
      
      expect(plugin?.context).toBeDefined();
      expect(plugin?.context.subscriptions).toBeInstanceOf(Array);
    });

    it('should isolate plugin errors', async () => {
      const pluginPath = path.join(testPluginsPath, 'error-plugin');
      const plugin = await pluginManager.loadPlugin(pluginPath);
      
      expect(plugin).toBeNull();
    });
  });

  describe('hot reload', () => {
    it('should reload plugin', async () => {
      const pluginPath = path.join(testPluginsPath, 'test-plugin');
      await pluginManager.loadPlugin(pluginPath);
      
      await expect(pluginManager.reloadPlugin('test-plugin')).resolves.not.toThrow();
    });

    it('should emit plugin-reloaded event', async () => {
      const reloadSpy = jest.fn();
      pluginManager.on('plugin-reloaded', reloadSpy);
      
      const pluginPath = path.join(testPluginsPath, 'test-plugin');
      await pluginManager.loadPlugin(pluginPath);
      await pluginManager.reloadPlugin('test-plugin');
      
      expect(reloadSpy).toHaveBeenCalledWith('test-plugin');
    });
  });
});
