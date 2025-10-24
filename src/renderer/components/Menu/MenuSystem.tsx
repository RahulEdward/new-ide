import React, { useState, useRef, useEffect } from 'react';
import styled from 'styled-components';

interface MenuItem {
  id: string;
  label: string;
  icon?: string;
  shortcut?: string;
  action?: () => void;
  submenu?: MenuItem[];
  separator?: boolean;
  disabled?: boolean;
  aiContext?: boolean;
}

interface MenuSystemProps {
  items: MenuItem[];
  onAction?: (actionId: string) => void;
}

const MenuContainer = styled.div`
  display: flex;
  align-items: center;
  height: var(--menu-height, 32px);
  background: var(--surface-primary);
  border-bottom: 1px solid var(--border-primary);
  font-size: var(--font-size-sm);
  user-select: none;
  z-index: 1000;
`;

const MenuButton = styled.button<{ active?: boolean }>`
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs) var(--spacing-sm);
  background: ${props => props.active ? 'var(--surface-secondary)' : 'transparent'};
  border: none;
  color: var(--text-primary);
  cursor: pointer;
  font-size: inherit;
  font-family: inherit;
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);

  &:hover {
    background: var(--surface-secondary);
  }

  &:focus {
    outline: 2px solid var(--accent-primary);
    outline-offset: -2px;
  }

  .icon {
    width: 16px;
    height: 16px;
    opacity: 0.8;
  }
`;

const DropdownMenu = styled.div<{ visible?: boolean; x?: number; y?: number }>`
  position: fixed;
  top: ${props => props.y || 0}px;
  left: ${props => props.x || 0}px;
  min-width: 200px;
  max-width: 300px;
  background: var(--surface-elevated);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  padding: var(--spacing-xs);
  display: ${props => props.visible ? 'block' : 'none'};
  z-index: 10000;
  animation: ${props => props.visible ? 'menuSlideIn' : 'menuSlideOut'} var(--transition-fast);

  @keyframes menuSlideIn {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes menuSlideOut {
    from {
      opacity: 1;
      transform: translateY(0);
    }
    to {
      opacity: 0;
      transform: translateY(-4px);
    }
  }
`;

const MenuItemButton = styled.button<{ disabled?: boolean; aiContext?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: var(--spacing-xs) var(--spacing-sm);
  background: transparent;
  border: none;
  color: ${props => props.disabled ? 'var(--text-disabled)' : 'var(--text-primary)'};
  cursor: ${props => props.disabled ? 'not-allowed' : 'pointer'};
  font-size: var(--font-size-sm);
  font-family: inherit;
  text-align: left;
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
  position: relative;

  &:hover:not(:disabled) {
    background: var(--surface-secondary);
  }

  &:focus {
    outline: 2px solid var(--accent-primary);
    outline-offset: -2px;
  }

  ${props => props.aiContext && `
    &::before {
      content: '';
      position: absolute;
      left: 2px;
      top: 50%;
      transform: translateY(-50%);
      width: 2px;
      height: 16px;
      background: var(--accent-ai, #00d4ff);
      border-radius: 1px;
    }
  `}

  .left-content {
    display: flex;
    align-items: center;
    gap: var(--spacing-xs);
  }

  .icon {
    width: 16px;
    height: 16px;
    opacity: 0.8;
  }

  .shortcut {
    font-size: var(--font-size-xs);
    color: var(--text-secondary);
    opacity: 0.7;
  }
`;

const MenuSeparator = styled.div`
  height: 1px;
  background: var(--border-primary);
  margin: var(--spacing-xs) 0;
`;

const AIIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  margin-left: auto;
  padding: 0 var(--spacing-sm);
  color: var(--accent-ai, #00d4ff);
  font-size: var(--font-size-xs);

  .ai-icon {
    width: 12px;
    height: 12px;
    animation: pulse 2s infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 0.6; }
    50% { opacity: 1; }
  }
`;

export const MenuSystem: React.FC<MenuSystemProps> = ({ items, onAction }) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenu(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleMenuClick = (item: MenuItem, event: React.MouseEvent) => {
    if (item.submenu) {
      const rect = event.currentTarget.getBoundingClientRect();
      setMenuPosition({
        x: rect.left,
        y: rect.bottom
      });
      setActiveMenu(activeMenu === item.id ? null : item.id);
    } else if (item.action) {
      item.action();
      setActiveMenu(null);
    } else if (onAction) {
      onAction(item.id);
      setActiveMenu(null);
    }
  };

  const handleMenuItemClick = (item: MenuItem) => {
    if (item.disabled) return;
    
    if (item.action) {
      item.action();
    } else if (onAction) {
      onAction(item.id);
    }
    setActiveMenu(null);
  };

  const renderMenuItem = (item: MenuItem) => {
    if (item.separator) {
      return <MenuSeparator key={`separator-${Math.random()}`} />;
    }

    return (
      <MenuItemButton
        key={item.id}
        disabled={item.disabled}
        aiContext={item.aiContext}
        onClick={() => handleMenuItemClick(item)}
      >
        <div className="left-content">
          {item.icon && <span className="icon">{item.icon}</span>}
          <span>{item.label}</span>
        </div>
        {item.shortcut && <span className="shortcut">{item.shortcut}</span>}
      </MenuItemButton>
    );
  };

  const hasAIContext = items.some(item => 
    item.submenu?.some(subItem => subItem.aiContext) || item.aiContext
  );

  return (
    <MenuContainer ref={menuRef}>
      {items.map(item => (
        <MenuButton
          key={item.id}
          active={activeMenu === item.id}
          onClick={(e) => handleMenuClick(item, e)}
        >
          {item.icon && <span className="icon">{item.icon}</span>}
          <span>{item.label}</span>
        </MenuButton>
      ))}
      
      {hasAIContext && (
        <AIIndicator>
          <span className="ai-icon">AI</span>
          <span>AI</span>
        </AIIndicator>
      )}

      {items.map(item => (
        item.submenu && (
          <DropdownMenu
            key={`dropdown-${item.id}`}
            visible={activeMenu === item.id}
            x={menuPosition.x}
            y={menuPosition.y}
          >
            {item.submenu.map(renderMenuItem)}
          </DropdownMenu>
        )
      ))}
    </MenuContainer>
  );
};

// Default menu configuration optimized for AI workflows
export const defaultMenuItems: MenuItem[] = [
  {
    id: 'file',
    label: 'File',
    submenu: [
      { id: 'new-file', label: 'New File', shortcut: 'Ctrl+N' },
      { id: 'new-folder', label: 'New Folder', shortcut: 'Ctrl+Shift+N' },
      { id: 'open-file', label: 'Open File', shortcut: 'Ctrl+O' },
      { id: 'open-folder', label: 'Open Folder', shortcut: 'Ctrl+K Ctrl+O' },
      { separator: true },
      { id: 'save', label: 'Save', shortcut: 'Ctrl+S' },
      { id: 'save-as', label: 'Save As...', shortcut: 'Ctrl+Shift+S' },
      { id: 'save-all', label: 'Save All', shortcut: 'Ctrl+K S' },
      { separator: true },
      { id: 'close-file', label: 'Close File', shortcut: 'Ctrl+W' },
      { id: 'close-folder', label: 'Close Folder', shortcut: 'Ctrl+K F' },
    ]
  },
  {
    id: 'edit',
    label: 'Edit',
    submenu: [
      { id: 'undo', label: 'Undo', shortcut: 'Ctrl+Z' },
      { id: 'redo', label: 'Redo', shortcut: 'Ctrl+Y' },
      { separator: true },
      { id: 'cut', label: 'Cut', shortcut: 'Ctrl+X' },
      { id: 'copy', label: 'Copy', shortcut: 'Ctrl+C' },
      { id: 'paste', label: 'Paste', shortcut: 'Ctrl+V' },
      { separator: true },
      { id: 'find', label: 'Find', shortcut: 'Ctrl+F' },
      { id: 'replace', label: 'Replace', shortcut: 'Ctrl+H' },
      { id: 'find-in-files', label: 'Find in Files', shortcut: 'Ctrl+Shift+F' },
    ]
  },
  {
    id: 'ai',
    label: 'AI Assistant',
    submenu: [
      { id: 'ai-chat', label: 'Open AI Chat', shortcut: 'Ctrl+Shift+A', aiContext: true },
      { id: 'ai-explain', label: 'Explain Code', shortcut: 'Ctrl+Shift+E', aiContext: true },
      { id: 'ai-refactor', label: 'AI Refactor', shortcut: 'Ctrl+Shift+R', aiContext: true },
      { id: 'ai-generate', label: 'Generate Code', shortcut: 'Ctrl+Shift+G', aiContext: true },
      { separator: true },
      { id: 'ai-review', label: 'Code Review', shortcut: 'Ctrl+Shift+V', aiContext: true },
      { id: 'ai-optimize', label: 'Optimize Code', shortcut: 'Ctrl+Shift+O', aiContext: true },
      { id: 'ai-test', label: 'Generate Tests', shortcut: 'Ctrl+Shift+T', aiContext: true },
      { separator: true },
      { id: 'ai-settings', label: 'AI Settings', aiContext: true },
    ]
  },
  {
    id: 'view',
    label: 'View',
    submenu: [
      { id: 'command-palette', label: 'Command Palette', shortcut: 'Ctrl+Shift+P' },
      { separator: true },
      { id: 'explorer', label: 'Explorer', shortcut: 'Ctrl+Shift+E' },
      { id: 'search', label: 'Search', shortcut: 'Ctrl+Shift+F' },
      { id: 'git', label: 'Source Control', shortcut: 'Ctrl+Shift+G' },
      { id: 'debug', label: 'Debug', shortcut: 'Ctrl+Shift+D' },
      { id: 'extensions', label: 'Extensions', shortcut: 'Ctrl+Shift+X' },
      { separator: true },
      { id: 'terminal', label: 'Terminal', shortcut: 'Ctrl+`' },
      { id: 'problems', label: 'Problems', shortcut: 'Ctrl+Shift+M' },
      { id: 'output', label: 'Output', shortcut: 'Ctrl+Shift+U' },
    ]
  },
  {
    id: 'tools',
    label: 'Tools',
    submenu: [
      { id: 'format-document', label: 'Format Document', shortcut: 'Shift+Alt+F' },
      { id: 'format-selection', label: 'Format Selection', shortcut: 'Ctrl+K Ctrl+F' },
      { separator: true },
      { id: 'run-task', label: 'Run Task', shortcut: 'Ctrl+Shift+P' },
      { id: 'build', label: 'Build', shortcut: 'Ctrl+Shift+B' },
      { separator: true },
      { id: 'preferences', label: 'Preferences', shortcut: 'Ctrl+,' },
      { id: 'keyboard-shortcuts', label: 'Keyboard Shortcuts', shortcut: 'Ctrl+K Ctrl+S' },
    ]
  },
  {
    id: 'help',
    label: 'Help',
    submenu: [
      { id: 'welcome', label: 'Welcome' },
      { id: 'documentation', label: 'Documentation' },
      { id: 'keyboard-reference', label: 'Keyboard Reference' },
      { separator: true },
      { id: 'about', label: 'About' },
    ]
  }
];

export default MenuSystem;