import React, { useState, useRef, useEffect } from 'react';
import './ModernMenu.css';

export interface MenuItem {
  id: string;
  label: string;
  icon?: string;
  shortcut?: string;
  action?: () => void;
  submenu?: MenuItem[];
  separator?: boolean;
  disabled?: boolean;
  badge?: string;
  aiFeature?: boolean;
}

export interface MenuBarItem {
  id: string;
  label: string;
  items: MenuItem[];
}

interface ModernMenuProps {
  items: MenuBarItem[];
  onAction?: (actionId: string) => void;
}

export const ModernMenu: React.FC<ModernMenuProps> = ({ items, onAction }) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenu(null);
        setOpenSubmenu(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveMenu(null);
        setOpenSubmenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleMenuClick = (menuId: string) => {
    setActiveMenu(activeMenu === menuId ? null : menuId);
    setOpenSubmenu(null);
  };

  const handleItemClick = (item: MenuItem) => {
    if (item.disabled) return;
    
    if (item.submenu) {
      setOpenSubmenu(openSubmenu === item.id ? null : item.id);
    } else {
      item.action?.();
      onAction?.(item.id);
      setActiveMenu(null);
      setOpenSubmenu(null);
    }
  };

  const renderMenuItem = (item: MenuItem, depth: number = 0) => {
    if (item.separator) {
      return <div key={item.id} className="menu-separator" />;
    }

    const hasSubmenu = item.submenu && item.submenu.length > 0;
    const isSubmenuOpen = openSubmenu === item.id;

    return (
      <div
        key={item.id}
        className={`menu-item ${item.disabled ? 'disabled' : ''} ${
          item.aiFeature ? 'ai-feature' : ''
        } ${hasSubmenu ? 'has-submenu' : ''}`}
        onClick={() => handleItemClick(item)}
        onMouseEnter={() => hasSubmenu && setOpenSubmenu(item.id)}
      >
        <div className="menu-item-content">
          {item.icon && <span className="menu-item-icon">{item.icon}</span>}
          <span className="menu-item-label">{item.label}</span>
          {item.badge && <span className="menu-item-badge">{item.badge}</span>}
          {item.shortcut && <span className="menu-item-shortcut">{item.shortcut}</span>}
          {hasSubmenu && <span className="menu-item-arrow">▶</span>}
        </div>

        {hasSubmenu && isSubmenuOpen && (
          <div className="menu-dropdown submenu" style={{ left: '100%', top: 0 }}>
            {item.submenu!.map((subItem) => renderMenuItem(subItem, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div ref={menuRef} className="modern-menu">
      <div className="menu-bar">
        {items.map((menuItem) => (
          <div key={menuItem.id} className="menu-bar-item-container">
            <button
              className={`menu-bar-item ${activeMenu === menuItem.id ? 'active' : ''}`}
              onClick={() => handleMenuClick(menuItem.id)}
            >
              {menuItem.label}
            </button>

            {activeMenu === menuItem.id && (
              <div className="menu-dropdown">
                {menuItem.items.map((item) => renderMenuItem(item))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// Predefined AI-optimized menu structure
export const createAIOptimizedMenu = (): MenuBarItem[] => [
  {
    id: 'file',
    label: 'File',
    items: [
      { id: 'new-file', label: 'New File', icon: '📄', shortcut: 'Ctrl+N' },
      { id: 'new-folder', label: 'New Folder', icon: '📁', shortcut: 'Ctrl+Shift+N' },
      { id: 'open', label: 'Open...', icon: '📂', shortcut: 'Ctrl+O' },
      { id: 'open-recent', label: 'Open Recent', icon: '🕐', submenu: [] },
      { id: 'sep1', label: '', separator: true },
      { id: 'save', label: 'Save', icon: '💾', shortcut: 'Ctrl+S' },
      { id: 'save-as', label: 'Save As...', icon: '💾', shortcut: 'Ctrl+Shift+S' },
      { id: 'save-all', label: 'Save All', icon: '💾', shortcut: 'Ctrl+K S' },
      { id: 'sep2', label: '', separator: true },
      { id: 'close', label: 'Close Editor', icon: '✕', shortcut: 'Ctrl+W' },
      { id: 'close-folder', label: 'Close Folder', icon: '✕' },
      { id: 'sep3', label: '', separator: true },
      { id: 'preferences', label: 'Preferences', icon: '⚙️', shortcut: 'Ctrl+,' },
      { id: 'exit', label: 'Exit', icon: '🚪', shortcut: 'Alt+F4' },
    ],
  },
  {
    id: 'edit',
    label: 'Edit',
    items: [
      { id: 'undo', label: 'Undo', icon: '↶', shortcut: 'Ctrl+Z' },
      { id: 'redo', label: 'Redo', icon: '↷', shortcut: 'Ctrl+Y' },
      { id: 'sep1', label: '', separator: true },
      { id: 'cut', label: 'Cut', icon: '✂️', shortcut: 'Ctrl+X' },
      { id: 'copy', label: 'Copy', icon: '📋', shortcut: 'Ctrl+C' },
      { id: 'paste', label: 'Paste', icon: '📋', shortcut: 'Ctrl+V' },
      { id: 'sep2', label: '', separator: true },
      { id: 'find', label: 'Find', icon: '🔍', shortcut: 'Ctrl+F' },
      { id: 'replace', label: 'Replace', icon: '🔄', shortcut: 'Ctrl+H' },
      { id: 'find-in-files', label: 'Find in Files', icon: '🔍', shortcut: 'Ctrl+Shift+F' },
    ],
  },
  {
    id: 'view',
    label: 'View',
    items: [
      { id: 'command-palette', label: 'Command Palette', icon: '⌘', shortcut: 'Ctrl+Shift+P' },
      { id: 'sep1', label: '', separator: true },
      { id: 'explorer', label: 'Explorer', icon: '📁', shortcut: 'Ctrl+Shift+E' },
      { id: 'search', label: 'Search', icon: '🔍', shortcut: 'Ctrl+Shift+F' },
      { id: 'git', label: 'Source Control', icon: '🌿', shortcut: 'Ctrl+Shift+G' },
      { id: 'debug', label: 'Debug', icon: '🐛', shortcut: 'Ctrl+Shift+D' },
      { id: 'extensions', label: 'Extensions', icon: '🧩', shortcut: 'Ctrl+Shift+X' },
      { id: 'sep2', label: '', separator: true },
      { id: 'terminal', label: 'Terminal', icon: '💻', shortcut: 'Ctrl+`' },
      { id: 'output', label: 'Output', icon: '📤' },
      { id: 'problems', label: 'Problems', icon: '⚠️', shortcut: 'Ctrl+Shift+M' },
      { id: 'sep3', label: '', separator: true },
      { id: 'toggle-sidebar', label: 'Toggle Sidebar', icon: '⬅️', shortcut: 'Ctrl+B' },
      { id: 'toggle-panel', label: 'Toggle Panel', icon: '⬇️', shortcut: 'Ctrl+J' },
      { id: 'zen-mode', label: 'Zen Mode', icon: '🧘', shortcut: 'Ctrl+K Z' },
    ],
  },
  {
    id: 'ai',
    label: 'AI',
    items: [
      { id: 'ai-chat', label: 'AI Chat', icon: '💬', shortcut: 'Ctrl+Shift+A', aiFeature: true },
      { id: 'ai-explain', label: 'Explain Code', icon: '💡', shortcut: 'Ctrl+Shift+E', aiFeature: true },
      { id: 'ai-generate', label: 'Generate Code', icon: '✨', shortcut: 'Ctrl+Shift+G', aiFeature: true },
      { id: 'ai-refactor', label: 'Refactor', icon: '🔧', shortcut: 'Ctrl+Shift+R', aiFeature: true },
      { id: 'ai-fix', label: 'Fix Issues', icon: '🔨', shortcut: 'Ctrl+Shift+F', aiFeature: true },
      { id: 'sep1', label: '', separator: true },
      { id: 'ai-test', label: 'Generate Tests', icon: '🧪', aiFeature: true },
      { id: 'ai-docs', label: 'Generate Documentation', icon: '📚', aiFeature: true },
      { id: 'ai-commit', label: 'Generate Commit Message', icon: '📝', aiFeature: true },
      { id: 'sep2', label: '', separator: true },
      { id: 'ai-settings', label: 'AI Settings', icon: '⚙️', aiFeature: true },
    ],
  },
  {
    id: 'run',
    label: 'Run',
    items: [
      { id: 'run', label: 'Run', icon: '▶️', shortcut: 'F5' },
      { id: 'run-without-debug', label: 'Run Without Debugging', icon: '▶️', shortcut: 'Ctrl+F5' },
      { id: 'stop', label: 'Stop', icon: '⏹️', shortcut: 'Shift+F5' },
      { id: 'restart', label: 'Restart', icon: '🔄', shortcut: 'Ctrl+Shift+F5' },
      { id: 'sep1', label: '', separator: true },
      { id: 'debug', label: 'Start Debugging', icon: '🐛', shortcut: 'F5' },
      { id: 'toggle-breakpoint', label: 'Toggle Breakpoint', icon: '🔴', shortcut: 'F9' },
    ],
  },
  {
    id: 'help',
    label: 'Help',
    items: [
      { id: 'welcome', label: 'Welcome', icon: '👋' },
      { id: 'docs', label: 'Documentation', icon: '📖' },
      { id: 'shortcuts', label: 'Keyboard Shortcuts', icon: '⌨️', shortcut: 'Ctrl+K Ctrl+S' },
      { id: 'sep1', label: '', separator: true },
      { id: 'check-updates', label: 'Check for Updates', icon: '🔄' },
      { id: 'about', label: 'About', icon: 'ℹ️' },
    ],
  },
];
