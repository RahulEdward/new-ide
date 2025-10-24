import React, { useState, useEffect, useCallback } from 'react';
import { DockManager, DockLayout } from '../DockSystem/DockManager';
import { PanelConfig } from '../DockSystem/DockablePanel';
import { ModernMenu, createAIOptimizedMenu } from '../MenuSystem/ModernMenu';
import { ContextAwareToolbar, ToolbarContext } from '../Toolbar/ContextAwareToolbar';
import { AIStatusBar, AIStatus, EditorStatus, ProjectStatus } from '../StatusBar/AIStatusBar';
import { ShortcutManager, Shortcut, ShortcutCategory, useShortcuts } from '../Shortcuts/ShortcutManager';
import './NewModernIDE.css';

interface NewModernIDEProps {
  onAction?: (actionId: string) => void;
}

export const NewModernIDE: React.FC<NewModernIDEProps> = ({ onAction }) => {
  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark' | 'high-contrast'>('dark');
  
  // Layout state
  const [layout, setLayout] = useState<DockLayout | undefined>(undefined);
  const [showShortcuts, setShowShortcuts] = useState(false);
  
  // Context state
  const [toolbarContext, setToolbarContext] = useState<ToolbarContext>({
    fileType: 'typescript',
    hasSelection: false,
    canUndo: true,
    canRedo: false,
    isDebugging: false,
    gitStatus: 'modified',
    aiActive: true,
  });

  // AI Status
  const [aiStatus, setAiStatus] = useState<AIStatus>({
    active: true,
    model: 'GPT-4',
    status: 'idle',
    tokensUsed: 1250,
    tokensLimit: 10000,
  });

  // Editor Status
  const [editorStatus, setEditorStatus] = useState<EditorStatus>({
    language: 'typescript',
    encoding: 'UTF-8',
    lineEnding: 'LF',
    cursorPosition: { line: 42, column: 15 },
    indentation: 'Spaces: 2',
  });

  // Project Status
  const [projectStatus, setProjectStatus] = useState<ProjectStatus>({
    branch: 'main',
    changes: 3,
    errors: 0,
    warnings: 2,
    notifications: 1,
  });

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Define panels
  const panels: PanelConfig[] = [
    {
      id: 'explorer',
      title: 'Explorer',
      icon: '📁',
      content: (
        <div className="panel-placeholder">
          <h3>File Explorer</h3>
          <p>Project files and folders will appear here</p>
        </div>
      ),
      minWidth: 200,
      minHeight: 200,
      defaultWidth: 280,
      defaultHeight: 600,
      closable: true,
      collapsible: true,
    },
    {
      id: 'search',
      title: 'Search',
      icon: '🔍',
      content: (
        <div className="panel-placeholder">
          <h3>Search</h3>
          <p>Search across files</p>
        </div>
      ),
      minWidth: 200,
      minHeight: 200,
      defaultWidth: 280,
      defaultHeight: 400,
      closable: true,
      collapsible: true,
    },
    {
      id: 'ai-assistant',
      title: 'AI Assistant',
      icon: '✨',
      content: (
        <div className="panel-placeholder ai-panel">
          <h3>AI Assistant</h3>
          <p>Your AI coding companion</p>
          <div className="ai-status">
            <span className="status-indicator active"></span>
            <span>Model: {aiStatus.model}</span>
          </div>
        </div>
      ),
      minWidth: 300,
      minHeight: 300,
      defaultWidth: 400,
      defaultHeight: 500,
      closable: true,
      collapsible: true,
    },
    {
      id: 'terminal',
      title: 'Terminal',
      icon: '💻',
      content: (
        <div className="panel-placeholder">
          <h3>Integrated Terminal</h3>
          <p>Command line interface</p>
        </div>
      ),
      minWidth: 400,
      minHeight: 150,
      defaultWidth: 800,
      defaultHeight: 250,
      closable: true,
      collapsible: true,
    },
    {
      id: 'output',
      title: 'Output',
      icon: '📤',
      content: (
        <div className="panel-placeholder">
          <h3>Output</h3>
          <p>Build and runtime output</p>
        </div>
      ),
      minWidth: 400,
      minHeight: 150,
      defaultWidth: 600,
      defaultHeight: 200,
      closable: true,
      collapsible: true,
    },
  ];

  // Define shortcuts
  const shortcutCategories: ShortcutCategory[] = [
    {
      id: 'file',
      name: 'File',
      shortcuts: [
        {
          id: 'new-file',
          name: 'New File',
          description: 'Create a new file',
          category: 'file',
          defaultKeys: ['Ctrl', 'N'],
          action: () => handleAction('new-file'),
        },
        {
          id: 'open-file',
          name: 'Open File',
          description: 'Open an existing file',
          category: 'file',
          defaultKeys: ['Ctrl', 'O'],
          action: () => handleAction('open-file'),
        },
        {
          id: 'save',
          name: 'Save',
          description: 'Save current file',
          category: 'file',
          defaultKeys: ['Ctrl', 'S'],
          action: () => handleAction('save'),
        },
      ],
    },
    {
      id: 'edit',
      name: 'Edit',
      shortcuts: [
        {
          id: 'undo',
          name: 'Undo',
          description: 'Undo last action',
          category: 'edit',
          defaultKeys: ['Ctrl', 'Z'],
          action: () => handleAction('undo'),
        },
        {
          id: 'redo',
          name: 'Redo',
          description: 'Redo last undone action',
          category: 'edit',
          defaultKeys: ['Ctrl', 'Y'],
          action: () => handleAction('redo'),
        },
        {
          id: 'find',
          name: 'Find',
          description: 'Find in current file',
          category: 'edit',
          defaultKeys: ['Ctrl', 'F'],
          action: () => handleAction('find'),
        },
      ],
    },
    {
      id: 'ai',
      name: 'AI',
      shortcuts: [
        {
          id: 'ai-chat',
          name: 'AI Chat',
          description: 'Open AI chat panel',
          category: 'ai',
          defaultKeys: ['Ctrl', 'Shift', 'A'],
          action: () => handleAction('ai-chat'),
        },
        {
          id: 'ai-explain',
          name: 'Explain Code',
          description: 'Get AI explanation of selected code',
          category: 'ai',
          defaultKeys: ['Ctrl', 'Shift', 'E'],
          action: () => handleAction('ai-explain'),
        },
      ],
    },
    {
      id: 'view',
      name: 'View',
      shortcuts: [
        {
          id: 'toggle-sidebar',
          name: 'Toggle Sidebar',
          description: 'Show/hide sidebar',
          category: 'view',
          defaultKeys: ['Ctrl', 'B'],
          action: () => handleAction('toggle-sidebar'),
        },
        {
          id: 'toggle-terminal',
          name: 'Toggle Terminal',
          description: 'Show/hide terminal',
          category: 'view',
          defaultKeys: ['Ctrl', '`'],
          action: () => handleAction('toggle-terminal'),
        },
        {
          id: 'shortcuts',
          name: 'Keyboard Shortcuts',
          description: 'Show keyboard shortcuts',
          category: 'view',
          defaultKeys: ['Ctrl', 'K', 'Ctrl', 'S'],
          action: () => setShowShortcuts(true),
        },
      ],
    },
  ];

  // Flatten shortcuts for useShortcuts hook
  const allShortcuts = shortcutCategories.flatMap(cat => cat.shortcuts);
  useShortcuts(allShortcuts);

  const handleAction = useCallback((actionId: string) => {
    console.log('Action:', actionId);
    
    switch (actionId) {
      case 'ai-chat':
        setAiStatus(prev => ({ ...prev, status: 'thinking' }));
        setTimeout(() => setAiStatus(prev => ({ ...prev, status: 'idle' })), 2000);
        break;
      case 'theme-light':
        setTheme('light');
        break;
      case 'theme-dark':
        setTheme('dark');
        break;
      case 'theme-high-contrast':
        setTheme('high-contrast');
        break;
      case 'shortcuts':
        setShowShortcuts(true);
        break;
      default:
        onAction?.(actionId);
    }
  }, [onAction]);

  const handleLayoutChange = useCallback((newLayout: DockLayout) => {
    setLayout(newLayout);
    // Save layout to localStorage
    try {
      localStorage.setItem('ide-layout', JSON.stringify({
        panels: Array.from(newLayout.panels.entries()),
        activePanel: newLayout.activePanel,
      }));
    } catch (e) {
      console.error('Failed to save layout:', e);
    }
  }, []);

  const handleShortcutChange = useCallback((shortcutId: string, keys: string[]) => {
    console.log('Shortcut changed:', shortcutId, keys);
    // Update shortcut in state or save to storage
  }, []);

  const handleShortcutReset = useCallback((shortcutId: string) => {
    console.log('Shortcut reset:', shortcutId);
    // Reset shortcut to default
  }, []);

  return (
    <div className="new-modern-ide" data-theme={theme}>
      {/* Title Bar */}
      <div className="ide-titlebar">
        <div className="titlebar-left">
          <div className="app-icon">
            <span className="icon-gradient">✨</span>
          </div>
          <span className="app-title">Modern AI IDE</span>
        </div>
        <div className="titlebar-center">
          <span className="project-name">my-awesome-project</span>
        </div>
        <div className="titlebar-right">
          <button className="theme-toggle" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button className="window-btn minimize">−</button>
          <button className="window-btn maximize">□</button>
          <button className="window-btn close">×</button>
        </div>
      </div>

      {/* Menu Bar */}
      <ModernMenu items={createAIOptimizedMenu()} onAction={handleAction} />

      {/* Toolbar */}
      <ContextAwareToolbar context={toolbarContext} onAction={handleAction} />

      {/* Main Content Area */}
      <div className="ide-main-content">
        <DockManager
          panels={panels}
          initialLayout={layout}
          onLayoutChange={handleLayoutChange}
        />
      </div>

      {/* Status Bar */}
      <AIStatusBar
        aiStatus={aiStatus}
        editorStatus={editorStatus}
        projectStatus={projectStatus}
        onItemClick={handleAction}
      />

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && (
        <div className="modal-overlay" onClick={() => setShowShortcuts(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <ShortcutManager
              shortcuts={shortcutCategories}
              onShortcutChange={handleShortcutChange}
              onShortcutReset={handleShortcutReset}
            />
            <button className="modal-close" onClick={() => setShowShortcuts(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NewModernIDE;
