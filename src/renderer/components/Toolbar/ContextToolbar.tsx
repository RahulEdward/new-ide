import React, { useState, useEffect } from 'react';
import styled from 'styled-components';

interface ToolbarAction {
  id: string;
  label: string;
  icon: string;
  tooltip?: string;
  shortcut?: string;
  action?: () => void;
  disabled?: boolean;
  active?: boolean;
  separator?: boolean;
  dropdown?: ToolbarAction[];
  aiPowered?: boolean;
}

interface ContextToolbarProps {
  context: 'file' | 'editor' | 'debug' | 'git' | 'ai' | 'terminal';
  fileType?: string;
  actions?: ToolbarAction[];
  onAction?: (actionId: string) => void;
  compact?: boolean;
}

const ToolbarContainer = styled.div<{ compact?: boolean }>`
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: ${props => props.compact ? 'var(--spacing-xs)' : 'var(--spacing-sm)'};
  background: var(--surface-primary);
  border-bottom: 1px solid var(--border-primary);
  min-height: ${props => props.compact ? '32px' : '40px'};
  user-select: none;
  overflow-x: auto;
  scrollbar-width: none;
  
  &::-webkit-scrollbar {
    display: none;
  }
`;

const ToolbarGroup = styled.div`
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  
  &:not(:last-child)::after {
    content: '';
    width: 1px;
    height: 20px;
    background: var(--border-primary);
    margin: 0 var(--spacing-sm);
  }
`;

const ToolbarButton = styled.button<{ 
  active?: boolean; 
  disabled?: boolean; 
  aiPowered?: boolean;
  compact?: boolean;
}>`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-xs);
  padding: ${props => props.compact ? 'var(--spacing-xs)' : 'var(--spacing-xs) var(--spacing-sm)'};
  background: ${props => props.active ? 'var(--accent-primary)' : 'transparent'};
  border: none;
  border-radius: var(--radius-sm);
  color: ${props => {
    if (props.disabled) return 'var(--text-disabled)';
    if (props.active) return 'var(--text-on-accent)';
    return 'var(--text-primary)';
  }};
  cursor: ${props => props.disabled ? 'not-allowed' : 'pointer'};
  font-size: var(--font-size-sm);
  font-family: inherit;
  transition: all var(--transition-fast);
  position: relative;
  min-width: ${props => props.compact ? '28px' : '32px'};
  height: ${props => props.compact ? '28px' : '32px'};

  &:hover:not(:disabled) {
    background: ${props => props.active ? 'var(--accent-secondary)' : 'var(--surface-secondary)'};
  }

  &:focus {
    outline: 2px solid var(--accent-primary);
    outline-offset: -2px;
  }

  ${props => props.aiPowered && `
    &::after {
      content: '';
      position: absolute;
      top: 2px;
      right: 2px;
      width: 6px;
      height: 6px;
      background: var(--accent-ai, #00d4ff);
      border-radius: 50%;
      animation: aiPulse 2s infinite;
    }

    @keyframes aiPulse {
      0%, 100% { opacity: 0.6; transform: scale(1); }
      50% { opacity: 1; transform: scale(1.2); }
    }
  `}

  .icon {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  .label {
    white-space: nowrap;
    display: ${props => props.compact ? 'none' : 'inline'};
  }
`;

const DropdownContainer = styled.div`
  position: relative;
`;

const DropdownMenu = styled.div<{ visible?: boolean }>`
  position: absolute;
  top: 100%;
  left: 0;
  min-width: 180px;
  background: var(--surface-elevated);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  padding: var(--spacing-xs);
  display: ${props => props.visible ? 'block' : 'none'};
  z-index: 1000;
  animation: ${props => props.visible ? 'dropdownSlideIn' : 'dropdownSlideOut'} var(--transition-fast);

  @keyframes dropdownSlideIn {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const DropdownItem = styled.button<{ disabled?: boolean; aiPowered?: boolean }>`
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

  ${props => props.aiPowered && `
    &::before {
      content: 'AI';
      margin-right: var(--spacing-xs);
      font-size: 12px;
    }
  `}

  .left-content {
    display: flex;
    align-items: center;
    gap: var(--spacing-xs);
  }

  .shortcut {
    font-size: var(--font-size-xs);
    color: var(--text-secondary);
    opacity: 0.7;
  }
`;

const StatusIndicator = styled.div<{ type: 'success' | 'warning' | 'error' | 'info' }>`
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-xs);
  background: ${props => {
    switch (props.type) {
      case 'success': return 'var(--status-success-bg, rgba(34, 197, 94, 0.1))';
      case 'warning': return 'var(--status-warning-bg, rgba(251, 191, 36, 0.1))';
      case 'error': return 'var(--status-error-bg, rgba(239, 68, 68, 0.1))';
      default: return 'var(--status-info-bg, rgba(59, 130, 246, 0.1))';
    }
  }};
  color: ${props => {
    switch (props.type) {
      case 'success': return 'var(--status-success, #22c55e)';
      case 'warning': return 'var(--status-warning, #fbbf24)';
      case 'error': return 'var(--status-error, #ef4444)';
      default: return 'var(--status-info, #3b82f6)';
    }
  }};

  .indicator {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }
`;

export const ContextToolbar: React.FC<ContextToolbarProps> = ({
  context,
  fileType,
  actions = [],
  onAction,
  compact = false
}) => {
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  useEffect(() => {
    const handleClickOutside = () => setActiveDropdown(null);
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveDropdown(null);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const getContextActions = (): ToolbarAction[] => {
    const baseActions = actions.length > 0 ? actions : getDefaultActions(context, fileType);
    return baseActions;
  };

  const handleActionClick = (action: ToolbarAction, event: React.MouseEvent) => {
    if (action.disabled) return;

    if (action.dropdown) {
      event.stopPropagation();
      setActiveDropdown(activeDropdown === action.id ? null : action.id);
    } else {
      if (action.action) {
        action.action();
      } else if (onAction) {
        onAction(action.id);
      }
      setActiveDropdown(null);
    }
  };

  const renderAction = (action: ToolbarAction) => {
    if (action.separator) {
      return <div key={`separator-${Math.random()}`} />;
    }

    if (action.dropdown) {
      return (
        <DropdownContainer key={action.id}>
          <ToolbarButton
            active={action.active}
            disabled={action.disabled}
            aiPowered={action.aiPowered}
            compact={compact}
            onClick={(e) => handleActionClick(action, e)}
            title={action.tooltip || action.label}
          >
            <span className="icon">{action.icon}</span>
            {!compact && <span className="label">{action.label}</span>}
            <span className="icon">▼</span>
          </ToolbarButton>
          <DropdownMenu visible={activeDropdown === action.id}>
            {action.dropdown.map(dropdownAction => (
              <DropdownItem
                key={dropdownAction.id}
                disabled={dropdownAction.disabled}
                aiPowered={dropdownAction.aiPowered}
                onClick={() => {
                  if (dropdownAction.action) {
                    dropdownAction.action();
                  } else if (onAction) {
                    onAction(dropdownAction.id);
                  }
                  setActiveDropdown(null);
                }}
              >
                <div className="left-content">
                  <span className="icon">{dropdownAction.icon}</span>
                  <span>{dropdownAction.label}</span>
                </div>
                {dropdownAction.shortcut && (
                  <span className="shortcut">{dropdownAction.shortcut}</span>
                )}
              </DropdownItem>
            ))}
          </DropdownMenu>
        </DropdownContainer>
      );
    }

    return (
      <ToolbarButton
        key={action.id}
        active={action.active}
        disabled={action.disabled}
        aiPowered={action.aiPowered}
        compact={compact}
        onClick={(e) => handleActionClick(action, e)}
        title={action.tooltip || action.label}
      >
        <span className="icon">{action.icon}</span>
        {!compact && <span className="label">{action.label}</span>}
      </ToolbarButton>
    );
  };

  const contextActions = getContextActions();
  const groupedActions = groupActions(contextActions);

  return (
    <ToolbarContainer compact={compact}>
      {groupedActions.map((group, index) => (
        <ToolbarGroup key={index}>
          {group.map(renderAction)}
        </ToolbarGroup>
      ))}
      
      {context === 'ai' && (
        <StatusIndicator type="info">
          <div className="indicator" />
          <span>AI Ready</span>
        </StatusIndicator>
      )}
    </ToolbarContainer>
  );
};

// Helper function to group actions by separators
const groupActions = (actions: ToolbarAction[]): ToolbarAction[][] => {
  const groups: ToolbarAction[][] = [];
  let currentGroup: ToolbarAction[] = [];

  actions.forEach(action => {
    if (action.separator) {
      if (currentGroup.length > 0) {
        groups.push(currentGroup);
        currentGroup = [];
      }
    } else {
      currentGroup.push(action);
    }
  });

  if (currentGroup.length > 0) {
    groups.push(currentGroup);
  }

  return groups;
};

// Default actions for different contexts
const getDefaultActions = (context: string, fileType?: string): ToolbarAction[] => {
  switch (context) {
    case 'editor':
      return getEditorActions(fileType);
    case 'debug':
      return getDebugActions();
    case 'git':
      return getGitActions();
    case 'ai':
      return getAIActions();
    case 'terminal':
      return getTerminalActions();
    default:
      return getFileActions();
  }
};

const getEditorActions = (fileType?: string): ToolbarAction[] => {
  const baseActions: ToolbarAction[] = [
    { id: 'save', label: 'Save', icon: '💾', tooltip: 'Save file', shortcut: 'Ctrl+S' },
    { id: 'undo', label: 'Undo', icon: '↶', tooltip: 'Undo', shortcut: 'Ctrl+Z' },
    { id: 'redo', label: 'Redo', icon: '↷', tooltip: 'Redo', shortcut: 'Ctrl+Y' },
    { separator: true },
    { id: 'find', label: 'Find', icon: '🔍', tooltip: 'Find', shortcut: 'Ctrl+F' },
    { id: 'replace', label: 'Replace', icon: '🔄', tooltip: 'Replace', shortcut: 'Ctrl+H' },
    { separator: true },
    { id: 'format', label: 'Format', icon: '📐', tooltip: 'Format document', shortcut: 'Shift+Alt+F' },
  ];

  // Add language-specific actions
  if (fileType === 'javascript' || fileType === 'typescript') {
    baseActions.push(
      { separator: true },
      { id: 'run', label: 'Run', icon: '▶️', tooltip: 'Run file', shortcut: 'F5' },
      { id: 'debug', label: 'Debug', icon: '🐛', tooltip: 'Debug file', shortcut: 'F9' }
    );
  }

  // Add AI-powered actions
  baseActions.push(
    { separator: true },
    { id: 'ai-explain', label: 'Explain', icon: '💡', tooltip: 'AI Explain Code', aiPowered: true },
    { id: 'ai-refactor', label: 'Refactor', icon: '🔧', tooltip: 'AI Refactor', aiPowered: true }
  );

  return baseActions;
};

const getDebugActions = (): ToolbarAction[] => [
  { id: 'start-debug', label: 'Start', icon: 'START', tooltip: 'Start debugging', shortcut: 'F5' },
  { id: 'stop-debug', label: 'Stop', icon: 'STOP', tooltip: 'Stop debugging', shortcut: 'Shift+F5' },
  { id: 'restart-debug', label: 'Restart', icon: 'RESTART', tooltip: 'Restart debugging', shortcut: 'Ctrl+Shift+F5' },
  { separator: true },
  { id: 'step-over', label: 'Step Over', icon: 'OVER', tooltip: 'Step over', shortcut: 'F10' },
  { id: 'step-into', label: 'Step Into', icon: 'INTO', tooltip: 'Step into', shortcut: 'F11' },
  { id: 'step-out', label: 'Step Out', icon: 'OUT', tooltip: 'Step out', shortcut: 'Shift+F11' },
  { separator: true },
  { id: 'toggle-breakpoint', label: 'Breakpoint', icon: 'BP', tooltip: 'Toggle breakpoint', shortcut: 'F9' },
];

const getGitActions = (): ToolbarAction[] => [
  { id: 'git-status', label: 'Status', icon: 'STATUS', tooltip: 'Git status' },
  { id: 'git-add', label: 'Stage', icon: 'ADD', tooltip: 'Stage changes' },
  { id: 'git-commit', label: 'Commit', icon: 'COMMIT', tooltip: 'Commit changes', shortcut: 'Ctrl+Enter' },
  { separator: true },
  { id: 'git-pull', label: 'Pull', icon: 'PULL', tooltip: 'Pull changes' },
  { id: 'git-push', label: 'Push', icon: 'PUSH', tooltip: 'Push changes' },
  { separator: true },
  { id: 'git-branch', label: 'Branch', icon: 'BRANCH', tooltip: 'Manage branches', dropdown: [
    { id: 'new-branch', label: 'New Branch', icon: 'NEW' },
    { id: 'switch-branch', label: 'Switch Branch', icon: 'SWITCH' },
    { id: 'merge-branch', label: 'Merge Branch', icon: 'MERGE' },
  ]},
];

const getAIActions = (): ToolbarAction[] => [
  { id: 'ai-chat', label: 'Chat', icon: 'CHAT', tooltip: 'Open AI Chat', aiPowered: true },
  { id: 'ai-generate', label: 'Generate', icon: 'GEN', tooltip: 'Generate Code', aiPowered: true },
  { id: 'ai-review', label: 'Review', icon: 'REV', tooltip: 'Code Review', aiPowered: true },
  { separator: true },
  { id: 'ai-optimize', label: 'Optimize', icon: 'OPT', tooltip: 'Optimize Code', aiPowered: true },
  { id: 'ai-test', label: 'Test', icon: 'TEST', tooltip: 'Generate Tests', aiPowered: true },
  { separator: true },
  { id: 'ai-models', label: 'Models', icon: 'MODEL', tooltip: 'AI Models', dropdown: [
    { id: 'gpt-4', label: 'GPT-4', icon: 'GPT4', aiPowered: true },
    { id: 'claude', label: 'Claude', icon: 'CLAUDE', aiPowered: true },
    { id: 'codex', label: 'Codex', icon: 'CODEX', aiPowered: true },
  ]},
];

const getTerminalActions = (): ToolbarAction[] => [
  { id: 'new-terminal', label: 'New', icon: 'NEW', tooltip: 'New terminal', shortcut: 'Ctrl+Shift+`' },
  { id: 'split-terminal', label: 'Split', icon: 'SPLIT', tooltip: 'Split terminal' },
  { id: 'clear-terminal', label: 'Clear', icon: 'CLEAR', tooltip: 'Clear terminal' },
  { separator: true },
  { id: 'terminal-ai', label: 'AI Help', icon: 'AI', tooltip: 'AI Terminal Assistant', aiPowered: true },
];

const getFileActions = (): ToolbarAction[] => [
  { id: 'new-file', label: 'New File', icon: 'FILE', tooltip: 'New file', shortcut: 'Ctrl+N' },
  { id: 'new-folder', label: 'New Folder', icon: 'FOLDER', tooltip: 'New folder' },
  { separator: true },
  { id: 'refresh', label: 'Refresh', icon: 'REFRESH', tooltip: 'Refresh explorer' },
  { id: 'collapse-all', label: 'Collapse', icon: 'COLLAPSE', tooltip: 'Collapse all folders' },
];

export default ContextToolbar;