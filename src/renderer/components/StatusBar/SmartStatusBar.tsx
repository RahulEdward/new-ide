import React, { useState, useEffect } from 'react';
import styled from 'styled-components';

interface StatusItem {
  id: string;
  content: React.ReactNode;
  tooltip?: string;
  onClick?: () => void;
  priority: 'high' | 'medium' | 'low';
  position: 'left' | 'center' | 'right';
  visible?: boolean;
}

interface SmartStatusBarProps {
  items?: StatusItem[];
  onItemClick?: (itemId: string) => void;
  compact?: boolean;
}

const StatusBarContainer = styled.div<{ compact?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: ${props => props.compact ? '20px' : '24px'};
  background: var(--surface-primary);
  border-top: 1px solid var(--border-primary);
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
  user-select: none;
  padding: 0 var(--spacing-sm);
  overflow: hidden;
`;

const StatusSection = styled.div`
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  min-width: 0;
  
  &.left {
    flex: 1;
    justify-content: flex-start;
  }
  
  &.center {
    flex: 0 0 auto;
    justify-content: center;
  }
  
  &.right {
    flex: 1;
    justify-content: flex-end;
  }
`;

const StatusItemButton = styled.button<{ 
  clickable?: boolean; 
  priority?: 'high' | 'medium' | 'low';
  aiIndicator?: boolean;
}>`
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs);
  background: transparent;
  border: none;
  color: inherit;
  cursor: ${props => props.clickable ? 'pointer' : 'default'};
  font-size: inherit;
  font-family: inherit;
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
  white-space: nowrap;
  position: relative;

  ${props => props.clickable && `
    &:hover {
      background: var(--surface-secondary);
      color: var(--text-primary);
    }

    &:focus {
      outline: 1px solid var(--accent-primary);
      outline-offset: -1px;
    }
  `}

  ${props => props.priority === 'high' && `
    font-weight: 500;
    color: var(--text-primary);
  `}

  ${props => props.aiIndicator && `
    &::before {
      content: '';
      position: absolute;
      top: 2px;
      right: 2px;
      width: 4px;
      height: 4px;
      background: var(--accent-ai, #00d4ff);
      border-radius: 50%;
      animation: aiPulse 2s infinite;
    }

    @keyframes aiPulse {
      0%, 100% { opacity: 0.6; transform: scale(1); }
      50% { opacity: 1; transform: scale(1.5); }
    }
  `}

  .icon {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
  }

  .text {
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const StatusIndicator = styled.div<{ 
  type: 'success' | 'warning' | 'error' | 'info' | 'ai';
  animated?: boolean;
}>`
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-xs);
  
  .indicator {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${props => {
      switch (props.type) {
        case 'success': return 'var(--status-success, #22c55e)';
        case 'warning': return 'var(--status-warning, #fbbf24)';
        case 'error': return 'var(--status-error, #ef4444)';
        case 'ai': return 'var(--accent-ai, #00d4ff)';
        default: return 'var(--status-info, #3b82f6)';
      }
    }};
    
    ${props => props.animated && `
      animation: pulse 2s infinite;
      
      @keyframes pulse {
        0%, 100% { opacity: 0.6; transform: scale(1); }
        50% { opacity: 1; transform: scale(1.2); }
      }
    `}
  }
`;

const ProgressBar = styled.div<{ progress: number }>`
  width: 60px;
  height: 3px;
  background: var(--surface-secondary);
  border-radius: 2px;
  overflow: hidden;
  
  &::after {
    content: '';
    display: block;
    width: ${props => props.progress}%;
    height: 100%;
    background: var(--accent-primary);
    transition: width var(--transition-normal);
  }
`;

const AIStatusPanel = styled.div`
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs);
  background: rgba(0, 212, 255, 0.1);
  border-radius: var(--radius-sm);
  border: 1px solid rgba(0, 212, 255, 0.2);
`;

export const SmartStatusBar: React.FC<SmartStatusBarProps> = ({
  items = [],
  onItemClick,
  compact = false
}) => {
  const [systemStatus, setSystemStatus] = useState({
    cpu: 45,
    memory: 62,
    disk: 78,
    network: 'online'
  });

  const [aiStatus, setAiStatus] = useState({
    connected: true,
    model: 'GPT-4',
    processing: false,
    tokensUsed: 1250,
    tokensLimit: 10000
  });

  const [gitStatus, setGitStatus] = useState({
    branch: 'main',
    changes: 3,
    ahead: 2,
    behind: 0
  });

  const [editorStatus, setEditorStatus] = useState({
    line: 42,
    column: 15,
    selection: '5 chars',
    encoding: 'UTF-8',
    eol: 'LF',
    language: 'TypeScript'
  });

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setSystemStatus(prev => ({
        ...prev,
        cpu: Math.max(10, Math.min(90, prev.cpu + (Math.random() - 0.5) * 10)),
        memory: Math.max(20, Math.min(95, prev.memory + (Math.random() - 0.5) * 5))
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const handleItemClick = (item: StatusItem) => {
    if (item.onClick) {
      item.onClick();
    } else if (onItemClick) {
      onItemClick(item.id);
    }
  };

  const defaultItems: StatusItem[] = [
    // Left section - Git and file info
    {
      id: 'git-branch',
      content: (
        <>
          <span className="icon">🌿</span>
          <span className="text">{gitStatus.branch}</span>
          {gitStatus.changes > 0 && (
            <StatusIndicator type="warning">
              <div className="indicator" />
              <span>{gitStatus.changes}</span>
            </StatusIndicator>
          )}
        </>
      ),
      tooltip: `Branch: ${gitStatus.branch}, ${gitStatus.changes} changes`,
      priority: 'high',
      position: 'left',
      onClick: () => console.log('Open git panel')
    },
    {
      id: 'file-info',
      content: (
        <>
          <span className="text">{editorStatus.language}</span>
          <span className="text">•</span>
          <span className="text">{editorStatus.encoding}</span>
          <span className="text">•</span>
          <span className="text">{editorStatus.eol}</span>
        </>
      ),
      tooltip: `Language: ${editorStatus.language}, Encoding: ${editorStatus.encoding}`,
      priority: 'medium',
      position: 'left'
    },

    // Center section - AI status
    {
      id: 'ai-status',
      content: (
        <AIStatusPanel>
          <StatusIndicator type="ai" animated={aiStatus.processing}>
            <div className="indicator" />
          </StatusIndicator>
          <span className="text">{aiStatus.model}</span>
          {aiStatus.processing && <span className="text">Processing...</span>}
          <span className="text">
            {aiStatus.tokensUsed}/{aiStatus.tokensLimit}
          </span>
          <ProgressBar progress={(aiStatus.tokensUsed / aiStatus.tokensLimit) * 100} />
        </AIStatusPanel>
      ),
      tooltip: `AI Model: ${aiStatus.model}, Tokens: ${aiStatus.tokensUsed}/${aiStatus.tokensLimit}`,
      priority: 'high',
      position: 'center',
      onClick: () => console.log('Open AI settings')
    },

    // Right section - System status and cursor position
    {
      id: 'cursor-position',
      content: (
        <>
          <span className="text">Ln {editorStatus.line}, Col {editorStatus.column}</span>
          {editorStatus.selection && (
            <>
              <span className="text">•</span>
              <span className="text">{editorStatus.selection}</span>
            </>
          )}
        </>
      ),
      tooltip: `Line ${editorStatus.line}, Column ${editorStatus.column}`,
      priority: 'high',
      position: 'right',
      onClick: () => console.log('Go to line')
    },
    {
      id: 'system-status',
      content: (
        <>
          <span className="icon">💻</span>
          <span className="text">CPU {systemStatus.cpu}%</span>
          <span className="text">•</span>
          <span className="text">RAM {systemStatus.memory}%</span>
          <StatusIndicator 
            type={systemStatus.network === 'online' ? 'success' : 'error'}
          >
            <div className="indicator" />
          </StatusIndicator>
        </>
      ),
      tooltip: `CPU: ${systemStatus.cpu}%, Memory: ${systemStatus.memory}%, Network: ${systemStatus.network}`,
      priority: 'medium',
      position: 'right',
      onClick: () => console.log('Open system monitor')
    }
  ];

  const allItems = [...defaultItems, ...items];
  const leftItems = allItems.filter(item => item.position === 'left' && item.visible !== false);
  const centerItems = allItems.filter(item => item.position === 'center' && item.visible !== false);
  const rightItems = allItems.filter(item => item.position === 'right' && item.visible !== false);

  const renderStatusItem = (item: StatusItem) => (
    <StatusItemButton
      key={item.id}
      clickable={!!(item.onClick || onItemClick)}
      priority={item.priority}
      aiIndicator={item.id.includes('ai')}
      onClick={() => handleItemClick(item)}
      title={item.tooltip}
    >
      {item.content}
    </StatusItemButton>
  );

  return (
    <StatusBarContainer compact={compact}>
      <StatusSection className="left">
        {leftItems.map(renderStatusItem)}
      </StatusSection>
      
      <StatusSection className="center">
        {centerItems.map(renderStatusItem)}
      </StatusSection>
      
      <StatusSection className="right">
        {rightItems.map(renderStatusItem)}
      </StatusSection>
    </StatusBarContainer>
  );
};

// Hook for managing status bar items
export const useStatusBar = () => {
  const [items, setItems] = useState<StatusItem[]>([]);

  const addItem = (item: StatusItem) => {
    setItems(prev => [...prev.filter(i => i.id !== item.id), item]);
  };

  const removeItem = (itemId: string) => {
    setItems(prev => prev.filter(i => i.id !== itemId));
  };

  const updateItem = (itemId: string, updates: Partial<StatusItem>) => {
    setItems(prev => prev.map(item => 
      item.id === itemId ? { ...item, ...updates } : item
    ));
  };

  const clearItems = () => {
    setItems([]);
  };

  return {
    items,
    addItem,
    removeItem,
    updateItem,
    clearItems
  };
};

export default SmartStatusBar;