import React, { useState, useEffect } from 'react';
import './AIStatusBar.css';

export interface StatusBarItem {
  id: string;
  icon?: string;
  text: string;
  tooltip?: string;
  onClick?: () => void;
  priority?: number;
  color?: string;
  pulse?: boolean;
}

export interface AIStatus {
  active: boolean;
  model?: string;
  status?: 'idle' | 'thinking' | 'generating' | 'error';
  tokensUsed?: number;
  tokensLimit?: number;
}

export interface EditorStatus {
  language?: string;
  encoding?: string;
  lineEnding?: string;
  cursorPosition?: { line: number; column: number };
  selection?: { lines: number; chars: number };
  indentation?: string;
}

export interface ProjectStatus {
  branch?: string;
  changes?: number;
  errors?: number;
  warnings?: number;
  notifications?: number;
}

interface AIStatusBarProps {
  aiStatus: AIStatus;
  editorStatus: EditorStatus;
  projectStatus: ProjectStatus;
  customItems?: StatusBarItem[];
  onItemClick?: (itemId: string) => void;
}

export const AIStatusBar: React.FC<AIStatusBarProps> = ({
  aiStatus,
  editorStatus,
  projectStatus,
  customItems = [],
  onItemClick,
}) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const getAIStatusText = () => {
    if (!aiStatus.active) return 'AI: Inactive';
    
    switch (aiStatus.status) {
      case 'thinking':
        return 'AI: Thinking...';
      case 'generating':
        return 'AI: Generating...';
      case 'error':
        return 'AI: Error';
      default:
        return `AI: ${aiStatus.model || 'Ready'}`;
    }
  };

  const getAIStatusColor = () => {
    if (!aiStatus.active) return 'var(--color-text-tertiary)';
    
    switch (aiStatus.status) {
      case 'thinking':
      case 'generating':
        return 'var(--color-ai-primary)';
      case 'error':
        return 'var(--color-error)';
      default:
        return 'var(--color-success)';
    }
  };

  const leftItems: StatusBarItem[] = [
    // AI Status
    {
      id: 'ai-status',
      icon: '✨',
      text: getAIStatusText(),
      tooltip: aiStatus.active
        ? `AI Model: ${aiStatus.model || 'Unknown'}\nTokens: ${aiStatus.tokensUsed || 0}/${aiStatus.tokensLimit || 'unlimited'}`
        : 'AI Assistant is inactive',
      color: getAIStatusColor(),
      pulse: aiStatus.status === 'thinking' || aiStatus.status === 'generating',
      priority: 1,
    },
    // Git Branch
    ...(projectStatus.branch
      ? [
          {
            id: 'git-branch',
            icon: '🌿',
            text: projectStatus.branch,
            tooltip: `Current branch: ${projectStatus.branch}`,
            priority: 2,
          },
        ]
      : []),
    // Changes
    ...(projectStatus.changes && projectStatus.changes > 0
      ? [
          {
            id: 'git-changes',
            icon: '●',
            text: `${projectStatus.changes}`,
            tooltip: `${projectStatus.changes} uncommitted changes`,
            color: 'var(--color-warning)',
            priority: 3,
          },
        ]
      : []),
  ];

  const centerItems: StatusBarItem[] = [
    // Errors
    ...(projectStatus.errors !== undefined && projectStatus.errors > 0
      ? [
          {
            id: 'errors',
            icon: '✕',
            text: `${projectStatus.errors}`,
            tooltip: `${projectStatus.errors} errors`,
            color: 'var(--color-error)',
            priority: 1,
          },
        ]
      : []),
    // Warnings
    ...(projectStatus.warnings !== undefined && projectStatus.warnings > 0
      ? [
          {
            id: 'warnings',
            icon: '⚠',
            text: `${projectStatus.warnings}`,
            tooltip: `${projectStatus.warnings} warnings`,
            color: 'var(--color-warning)',
            priority: 2,
          },
        ]
      : []),
    // Notifications
    ...(projectStatus.notifications && projectStatus.notifications > 0
      ? [
          {
            id: 'notifications',
            icon: '🔔',
            text: `${projectStatus.notifications}`,
            tooltip: `${projectStatus.notifications} notifications`,
            priority: 3,
          },
        ]
      : []),
  ];

  const rightItems: StatusBarItem[] = [
    // Language
    ...(editorStatus.language
      ? [
          {
            id: 'language',
            text: editorStatus.language.toUpperCase(),
            tooltip: `Language: ${editorStatus.language}`,
            priority: 1,
          },
        ]
      : []),
    // Encoding
    ...(editorStatus.encoding
      ? [
          {
            id: 'encoding',
            text: editorStatus.encoding,
            tooltip: `Encoding: ${editorStatus.encoding}`,
            priority: 2,
          },
        ]
      : []),
    // Line Ending
    ...(editorStatus.lineEnding
      ? [
          {
            id: 'line-ending',
            text: editorStatus.lineEnding,
            tooltip: `Line ending: ${editorStatus.lineEnding}`,
            priority: 3,
          },
        ]
      : []),
    // Indentation
    ...(editorStatus.indentation
      ? [
          {
            id: 'indentation',
            text: editorStatus.indentation,
            tooltip: `Indentation: ${editorStatus.indentation}`,
            priority: 4,
          },
        ]
      : []),
    // Cursor Position
    ...(editorStatus.cursorPosition
      ? [
          {
            id: 'cursor-position',
            text: `Ln ${editorStatus.cursorPosition.line}, Col ${editorStatus.cursorPosition.column}`,
            tooltip: 'Cursor position',
            priority: 5,
          },
        ]
      : []),
    // Selection
    ...(editorStatus.selection
      ? [
          {
            id: 'selection',
            text: `${editorStatus.selection.lines} lines, ${editorStatus.selection.chars} chars`,
            tooltip: 'Selection',
            priority: 6,
          },
        ]
      : []),
    // Time
    {
      id: 'time',
      icon: '🕐',
      text: currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      tooltip: currentTime.toLocaleString(),
      priority: 7,
    },
  ];

  const allItems = [...leftItems, ...customItems, ...centerItems, ...rightItems].sort(
    (a, b) => (a.priority || 999) - (b.priority || 999)
  );

  const renderItem = (item: StatusBarItem) => {
    return (
      <button
        key={item.id}
        className={`status-bar-item ${item.pulse ? 'pulse' : ''}`}
        onClick={() => {
          item.onClick?.();
          onItemClick?.(item.id);
        }}
        title={item.tooltip}
        style={{ color: item.color }}
      >
        {item.icon && <span className="status-bar-item-icon">{item.icon}</span>}
        <span className="status-bar-item-text">{item.text}</span>
      </button>
    );
  };

  return (
    <div className="ai-status-bar">
      <div className="status-bar-section status-bar-left">
        {leftItems.map(renderItem)}
      </div>
      
      <div className="status-bar-section status-bar-center">
        {centerItems.map(renderItem)}
      </div>
      
      <div className="status-bar-section status-bar-right">
        {rightItems.map(renderItem)}
      </div>
    </div>
  );
};
