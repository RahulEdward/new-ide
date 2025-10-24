import Store from 'electron-store';
import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface IDESettings {
  editor: EditorSettings;
  appearance: AppearanceSettings;
  terminal: TerminalSettings;
  ai: AISettings;
  git: GitSettings;
  search: SearchSettings;
  extensions: ExtensionSettings;
  keybindings: KeybindingSettings;
}

export interface EditorSettings {
  fontSize: number;
  fontFamily: string;
  tabSize: number;
  insertSpaces: boolean;
  wordWrap: 'off' | 'on' | 'wordWrapColumn' | 'bounded';
  lineNumbers: 'on' | 'off' | 'relative';
  minimap: boolean;
  formatOnSave: boolean;
  formatOnPaste: boolean;
  autoSave: 'off' | 'afterDelay' | 'onFocusChange' | 'onWindowChange';
  autoSaveDelay: number;
  rulers: number[];
  renderWhitespace: 'none' | 'boundary' | 'selection' | 'all';
}

export interface AppearanceSettings {
  theme: 'light' | 'dark' | 'high-contrast';
  colorTheme: string;
  iconTheme: string;
  zoomLevel: number;
  sidebarPosition: 'left' | 'right';
  activityBarPosition: 'side' | 'top' | 'hidden';
}

export interface TerminalSettings {
  shell: string;
  fontSize: number;
  fontFamily: string;
  cursorStyle: 'block' | 'underline' | 'bar';
  cursorBlink: boolean;
  scrollback: number;
}

export interface AISettings {
  enabled: boolean;
  provider: 'anthropic' | 'openai' | 'custom';
  apiKey: string;
  model: string;
  maxTokens: number;
  temperature: number;
  autoSuggest: boolean;
  inlineCompletions: boolean;
}

export interface GitSettings {
  enabled: boolean;
  autoFetch: boolean;
  autoFetchInterval: number;
  confirmSync: boolean;
  defaultBranch: string;
  showInlineChanges: boolean;
}

export interface SearchSettings {
  exclude: string[];
  include: string[];
  useIgnoreFiles: boolean;
  followSymlinks: boolean;
  maxResults: number;
  smartCase: boolean;
}

export interface ExtensionSettings {
  autoUpdate: boolean;
  autoCheckUpdates: boolean;
  checkUpdateInterval: number;
  trustedExtensions: string[];
}

export interface KeybindingSettings {
  preset: 'default' | 'vim' | 'emacs' | 'sublime';
  customBindings: Record<string, string>;
}

export class SettingsService extends EventEmitter {
  private store: Store<IDESettings>;
  private watchers: Map<string, (value: any) => void> = new Map();
  private defaultSettings: IDESettings;

  constructor() {
    super();

    this.defaultSettings = this.getDefaultSettings();

    this.store = new Store<IDESettings>({
      name: 'ide-settings',
      defaults: this.defaultSettings,
      watch: true,
    });

    // Listen for store changes
    this.store.onDidAnyChange((newValue, oldValue) => {
      this.emit('settings-changed', { newValue, oldValue });
    });
  }

  /**
   * Get all settings
   */
  getAllSettings(): IDESettings {
    return this.store.store;
  }

  /**
   * Get specific setting
   */
  getSetting<K extends keyof IDESettings>(key: K): IDESettings[K] {
    return this.store.get(key);
  }

  /**
   * Get nested setting
   */
  getNestedSetting<T = any>(path: string): T {
    return this.store.get(path) as T;
  }

  /**
   * Set specific setting
   */
  setSetting<K extends keyof IDESettings>(key: K, value: IDESettings[K]): void {
    this.store.set(key, value);
    this.emit('setting-changed', { key, value });
  }

  /**
   * Set nested setting
   */
  setNestedSetting(path: string, value: any): void {
    this.store.set(path, value);
    this.emit('setting-changed', { path, value });
  }

  /**
   * Update settings (merge with existing)
   */
  updateSettings(settings: Partial<IDESettings>): void {
    for (const [key, value] of Object.entries(settings)) {
      this.store.set(key as keyof IDESettings, value);
    }
    this.emit('settings-updated', settings);
  }

  /**
   * Reset all settings to defaults
   */
  resetAllSettings(): void {
    this.store.clear();
    this.emit('settings-reset');
  }

  /**
   * Reset specific setting to default
   */
  resetSetting<K extends keyof IDESettings>(key: K): void {
    this.store.set(key, this.defaultSettings[key]);
    this.emit('setting-reset', key);
  }

  /**
   * Watch for setting changes
   */
  watchSetting<K extends keyof IDESettings>(
    key: K,
    callback: (newValue: IDESettings[K], oldValue: IDESettings[K]) => void
  ): () => void {
    const watcherId = `${key}-${Date.now()}`;
    
    const unsubscribe = this.store.onDidChange(key, callback);
    
    this.watchers.set(watcherId, unsubscribe);

    // Return unwatch function
    return () => {
      unsubscribe();
      this.watchers.delete(watcherId);
    };
  }

  /**
   * Export settings to file
   */
  async exportSettings(filePath: string): Promise<void> {
    try {
      const settings = this.getAllSettings();
      const json = JSON.stringify(settings, null, 2);
      await fs.writeFile(filePath, json, 'utf-8');
      this.emit('settings-exported', filePath);
    } catch (error) {
      throw new Error(`Failed to export settings: ${error.message}`);
    }
  }

  /**
   * Import settings from file
   */
  async importSettings(filePath: string): Promise<void> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const settings = JSON.parse(content) as Partial<IDESettings>;
      this.updateSettings(settings);
      this.emit('settings-imported', filePath);
    } catch (error) {
      throw new Error(`Failed to import settings: ${error.message}`);
    }
  }

  /**
   * Get settings file path
   */
  getSettingsPath(): string {
    return this.store.path;
  }

  /**
   * Validate settings
   */
  validateSettings(settings: Partial<IDESettings>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate editor settings
    if (settings.editor) {
      if (settings.editor.fontSize && (settings.editor.fontSize < 8 || settings.editor.fontSize > 72)) {
        errors.push('Editor font size must be between 8 and 72');
      }
      if (settings.editor.tabSize && (settings.editor.tabSize < 1 || settings.editor.tabSize > 8)) {
        errors.push('Tab size must be between 1 and 8');
      }
    }

    // Validate appearance settings
    if (settings.appearance) {
      if (settings.appearance.zoomLevel && (settings.appearance.zoomLevel < -5 || settings.appearance.zoomLevel > 5)) {
        errors.push('Zoom level must be between -5 and 5');
      }
    }

    // Validate AI settings
    if (settings.ai) {
      if (settings.ai.enabled && !settings.ai.apiKey) {
        errors.push('AI API key is required when AI is enabled');
      }
      if (settings.ai.temperature && (settings.ai.temperature < 0 || settings.ai.temperature > 2)) {
        errors.push('AI temperature must be between 0 and 2');
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get default settings
   */
  private getDefaultSettings(): IDESettings {
    return {
      editor: {
        fontSize: 14,
        fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
        tabSize: 2,
        insertSpaces: true,
        wordWrap: 'off',
        lineNumbers: 'on',
        minimap: true,
        formatOnSave: false,
        formatOnPaste: false,
        autoSave: 'afterDelay',
        autoSaveDelay: 1000,
        rulers: [],
        renderWhitespace: 'selection',
      },
      appearance: {
        theme: 'dark',
        colorTheme: 'default-dark',
        iconTheme: 'default',
        zoomLevel: 0,
        sidebarPosition: 'left',
        activityBarPosition: 'side',
      },
      terminal: {
        shell: process.platform === 'win32' ? 'powershell.exe' : '/bin/bash',
        fontSize: 14,
        fontFamily: "'Consolas', 'Monaco', monospace",
        cursorStyle: 'block',
        cursorBlink: true,
        scrollback: 1000,
      },
      ai: {
        enabled: false,
        provider: 'anthropic',
        apiKey: '',
        model: 'claude-3-5-sonnet-20241022',
        maxTokens: 4096,
        temperature: 0.7,
        autoSuggest: true,
        inlineCompletions: true,
      },
      git: {
        enabled: true,
        autoFetch: true,
        autoFetchInterval: 180,
        confirmSync: true,
        defaultBranch: 'main',
        showInlineChanges: true,
      },
      search: {
        exclude: ['**/node_modules', '**/.git', '**/dist', '**/build'],
        include: [],
        useIgnoreFiles: true,
        followSymlinks: false,
        maxResults: 1000,
        smartCase: true,
      },
      extensions: {
        autoUpdate: false,
        autoCheckUpdates: true,
        checkUpdateInterval: 86400,
        trustedExtensions: [],
      },
      keybindings: {
        preset: 'default',
        customBindings: {},
      },
    };
  }

  /**
   * Dispose service
   */
  dispose(): void {
    // Unsubscribe all watchers
    for (const unsubscribe of this.watchers.values()) {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    }
    this.watchers.clear();
    this.emit('disposed');
  }
}
