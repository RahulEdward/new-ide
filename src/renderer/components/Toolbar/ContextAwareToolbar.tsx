import React, { useState, useEffect } from 'react';
import './ContextAwareToolbar.css';

export interface ToolbarAction {
  id: string;
  icon: string;
  label: string;
  tooltip?: string;
  action: () => void;
  disabled?: boolean;
  active?: boolean;
  badge?: string | number;
  separator?: boolean;
  dropdown?: ToolbarAction[];
}

export interface ToolbarContext {
  fileType?: string;
  hasSelection?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  isDebugging?: boolean;
  gitStatus?: 'clean' | 'modified' | 'conflict';
  aiActive?: boolean;
}

interface ContextAwareToolbarProps {
  context: ToolbarContext;
  onAction?: (actionId: string) => void;
}

export const ContextAwareToolbar: React.FC<ContextAwareToolbarProps> = ({
  context,
  onAction,
}) => {
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  const getContextualActions = (): ToolbarAction[] => {
    const baseActions: ToolbarAction[] = [
      {
        id: 'new-file',
        icon: '📄',
        label: 'New File',
        tooltip: 'Create new file (Ctrl+N)',
        action: () => onAction?.('new-file'),
      },
      {
        id: 'save',
        icon: '💾',
        label: 'Save',
        tooltip: 'Save file (Ctrl+S)',
        action: () => onAction?.('save'),
      },
      {
        id: 'save-all',
        icon: '💾',
        label: 'Save All',
        tooltip: 'Save all files (Ctrl+K S)',
        action: () => onAction?.('save-all'),
      },
      { id: 'sep1', icon: '', label: '', separator: true, action: () => {} },
      {
        id: 'undo',
        icon: '↶',
        label: 'Undo',
        tooltip: 'Undo (Ctrl+Z)',
        action: () => onAction?.('undo'),
        disabled: !context.canUndo,
      },
      {
        id: 'redo',
        icon: '↷',
        label: 'Redo',
        tooltip: 'Redo (Ctrl+Y)',
        action: () => onAction?.('redo'),
        disabled: !context.canRedo,
      },
      { id: 'sep2', icon: '', label: '', separator: true, action: () => {} },
      {
        id: 'find',
        icon: '🔍',
        label: 'Find',
        tooltip: 'Find (Ctrl+F)',
        action: () => onAction?.('find'),
      },
      {
        id: 'replace',
        icon: '🔄',
        label: 'Replace',
        tooltip: 'Replace (Ctrl+H)',
        action: () => onAction?.('replace'),
      },
    ];

    // Add AI actions if AI is active
    if (context.aiActive) {
      baseActions.push(
        { id: 'sep-ai', icon: '', label: '', separator: true, action: () => {} },
        {
          id: 'ai-assist',
          icon: '✨',
          label: 'AI Assist',
          tooltip: 'Open AI Assistant (Ctrl+Shift+A)',
          action: () => onAction?.('ai-assist'),
          active: true,
        },
        {
          id: 'ai-explain',
          icon: '💡',
          label: 'Explain',
          tooltip: 'Explain selected code',
          action: () => onAction?.('ai-explain'),
          disabled: !context.hasSelection,
        },
        {
          id: 'ai-refactor',
          icon: '🔧',
          label: 'Refactor',
          tooltip: 'AI-powered refactoring',
          action: () => onAction?.('ai-refactor'),
          disabled: !context.hasSelection,
        }
      );
    }

    // Add file-type specific actions
    if (context.fileType) {
      baseActions.push({ id: 'sep-file', icon: '', label: '', separator: true, action: () => {} });

      switch (context.fileType) {
        case 'javascript':
        case 'typescript':
          baseActions.push(
            {
              id: 'format',
              icon: '🎨',
              label: 'Format',
              tooltip: 'Format document (Shift+Alt+F)',
              action: () => onAction?.('format'),
            },
            {
              id: 'lint',
              icon: '🔍',
              label: 'Lint',
              tooltip: 'Run linter',
              action: () => onAction?.('lint'),
            }
          );
          break;
        case 'markdown':
          baseActions.push({
            id: 'preview',
            icon: '👁️',
            label: 'Preview',
            tooltip: 'Toggle preview',
            action: () => onAction?.('preview'),
          });
          break;
      }
    }

    // Add debugging actions if debugging
    if (context.isDebugging) {
      baseActions.push(
        { id: 'sep-debug', icon: '', label: '', separator: true, action: () => {} },
        {
          id: 'continue',
          icon: '▶️',
          label: 'Continue',
          tooltip: 'Continue (F5)',
          action: () => onAction?.('continue'),
        },
        {
          id: 'step-over',
          icon: '⤵️',
          label: 'Step Over',
          tooltip: 'Step Over (F10)',
          action: () => onAction?.('step-over'),
        },
        {
          id: 'step-into',
          icon: '⤴️',
          label: 'Step Into',
          tooltip: 'Step Into (F11)',
          action: () => onAction?.('step-into'),
        },
        {
          id: 'stop',
          icon: '⏹️',
          label: 'Stop',
          tooltip: 'Stop Debugging (Shift+F5)',
          action: () => onAction?.('stop'),
        }
      );
    }

    // Add git actions
    if (context.gitStatus) {
      baseActions.push(
        { id: 'sep-git', icon: '', label: '', separator: true, action: () => {} },
        {
          id: 'git-commit',
          icon: '✓',
          label: 'Commit',
          tooltip: 'Commit changes',
          action: () => onAction?.('git-commit'),
          badge: context.gitStatus === 'modified' ? '!' : undefined,
        },
        {
          id: 'git-push',
          icon: '⬆️',
          label: 'Push',
          tooltip: 'Push to remote',
          action: () => onAction?.('git-push'),
        },
        {
          id: 'git-pull',
          icon: '⬇️',
          label: 'Pull',
          tooltip: 'Pull from remote',
          action: () => onAction?.('git-pull'),
        }
      );
    }

    return baseActions;
  };

  const actions = getContextualActions();

  const handleActionClick = (action: ToolbarAction) => {
    if (action.disabled) return;

    if (action.dropdown) {
      setActiveDropdown(activeDropdown === action.id ? null : action.id);
    } else {
      action.action();
      setActiveDropdown(null);
    }
  };

  useEffect(() => {
    const handleClickOutside = () => setActiveDropdown(null);
    if (activeDropdown) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [activeDropdown]);

  return (
    <div className="context-aware-toolbar">
      <div className="toolbar-actions">
        {actions.map((action) => {
          if (action.separator) {
            return <div key={action.id} className="toolbar-separator" />;
          }

          return (
            <div key={action.id} className="toolbar-action-container">
              <button
                className={`toolbar-action ${action.disabled ? 'disabled' : ''} ${
                  action.active ? 'active' : ''
                }`}
                onClick={() => handleActionClick(action)}
                title={action.tooltip}
                disabled={action.disabled}
              >
                <span className="toolbar-action-icon">{action.icon}</span>
                {action.badge && <span className="toolbar-action-badge">{action.badge}</span>}
              </button>

              {action.dropdown && activeDropdown === action.id && (
                <div className="toolbar-dropdown">
                  {action.dropdown.map((dropdownAction) => (
                    <button
                      key={dropdownAction.id}
                      className="toolbar-dropdown-item"
                      onClick={() => {
                        dropdownAction.action();
                        setActiveDropdown(null);
                      }}
                      disabled={dropdownAction.disabled}
                    >
                      <span className="toolbar-dropdown-icon">{dropdownAction.icon}</span>
                      <span className="toolbar-dropdown-label">{dropdownAction.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
