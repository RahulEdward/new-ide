import React, { useState, useRef, useEffect, CSSProperties } from 'react';
import './DockablePanel.css';

export interface PanelConfig {
  id: string;
  title: string;
  icon?: string;
  content: React.ReactNode;
  minWidth?: number;
  minHeight?: number;
  defaultWidth?: number;
  defaultHeight?: number;
  closable?: boolean;
  collapsible?: boolean;
}

export interface PanelPosition {
  x: number;
  y: number;
  width: number;
  height: number;
  isDocked: boolean;
  dockPosition?: 'left' | 'right' | 'top' | 'bottom' | 'center';
  isCollapsed?: boolean;
  zIndex?: number;
}

interface DockablePanelProps {
  config: PanelConfig;
  position: PanelPosition;
  onPositionChange: (id: string, position: PanelPosition) => void;
  onClose?: (id: string) => void;
  onDock?: (id: string, position: 'left' | 'right' | 'top' | 'bottom' | 'center') => void;
  isActive?: boolean;
  onFocus?: (id: string) => void;
}

export const DockablePanel: React.FC<DockablePanelProps> = ({
  config,
  position,
  onPositionChange,
  onClose,
  onDock,
  isActive,
  onFocus,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState<string>('');
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  
  const panelRef = useRef<HTMLDivElement>(null);
  const startPos = useRef({ x: 0, y: 0 });
  const startSize = useRef({ width: 0, height: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.panel-header') && !position.isDocked) {
      setIsDragging(true);
      setDragOffset({
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      });
      onFocus?.(config.id);
    }
  };

  const handleResizeStart = (e: React.MouseEvent, direction: string) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeDirection(direction);
    startPos.current = { x: e.clientX, y: e.clientY };
    startSize.current = { width: position.width, height: position.height };
    onFocus?.(config.id);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const newX = e.clientX - dragOffset.x;
        const newY = e.clientY - dragOffset.y;
        
        onPositionChange(config.id, {
          ...position,
          x: newX,
          y: newY,
        });
      } else if (isResizing) {
        const deltaX = e.clientX - startPos.current.x;
        const deltaY = e.clientY - startPos.current.y;
        
        let newWidth = startSize.current.width;
        let newHeight = startSize.current.height;
        let newX = position.x;
        let newY = position.y;

        if (resizeDirection.includes('e')) {
          newWidth = Math.max(config.minWidth || 200, startSize.current.width + deltaX);
        }
        if (resizeDirection.includes('w')) {
          newWidth = Math.max(config.minWidth || 200, startSize.current.width - deltaX);
          newX = position.x + (startSize.current.width - newWidth);
        }
        if (resizeDirection.includes('s')) {
          newHeight = Math.max(config.minHeight || 150, startSize.current.height + deltaY);
        }
        if (resizeDirection.includes('n')) {
          newHeight = Math.max(config.minHeight || 150, startSize.current.height - deltaY);
          newY = position.y + (startSize.current.height - newHeight);
        }

        onPositionChange(config.id, {
          ...position,
          x: newX,
          y: newY,
          width: newWidth,
          height: newHeight,
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
      setResizeDirection('');
    };

    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.classList.add('dragging');
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.classList.remove('dragging');
    };
  }, [isDragging, isResizing, dragOffset, config.id, position, onPositionChange, resizeDirection, config.minWidth, config.minHeight]);

  const handleCollapse = () => {
    onPositionChange(config.id, {
      ...position,
      isCollapsed: !position.isCollapsed,
    });
  };

  const panelStyle: CSSProperties = position.isDocked
    ? {}
    : {
        position: 'absolute',
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: `${position.width}px`,
        height: position.isCollapsed ? 'auto' : `${position.height}px`,
        zIndex: position.zIndex || 1,
      };

  return (
    <div
      ref={panelRef}
      className={`dockable-panel ${position.isDocked ? 'docked' : 'floating'} ${
        isActive ? 'active' : ''
      } ${position.isCollapsed ? 'collapsed' : ''}`}
      style={panelStyle}
      onMouseDown={() => onFocus?.(config.id)}
    >
      <div className="panel-header" onMouseDown={handleMouseDown}>
        <div className="panel-title">
          {config.icon && <span className="panel-icon">{config.icon}</span>}
          <span>{config.title}</span>
        </div>
        <div className="panel-actions">
          {config.collapsible && (
            <button
              className="panel-action-btn"
              onClick={handleCollapse}
              title={position.isCollapsed ? 'Expand' : 'Collapse'}
            >
              {position.isCollapsed ? '▼' : '▲'}
            </button>
          )}
          {config.closable && (
            <button
              className="panel-action-btn close"
              onClick={() => onClose?.(config.id)}
              title="Close"
            >
              ✕
            </button>
          )}
        </div>
      </div>
      
      {!position.isCollapsed && (
        <div className="panel-content">{config.content}</div>
      )}

      {!position.isDocked && !position.isCollapsed && (
        <>
          <div className="resize-handle n" onMouseDown={(e) => handleResizeStart(e, 'n')} />
          <div className="resize-handle s" onMouseDown={(e) => handleResizeStart(e, 's')} />
          <div className="resize-handle e" onMouseDown={(e) => handleResizeStart(e, 'e')} />
          <div className="resize-handle w" onMouseDown={(e) => handleResizeStart(e, 'w')} />
          <div className="resize-handle ne" onMouseDown={(e) => handleResizeStart(e, 'ne')} />
          <div className="resize-handle nw" onMouseDown={(e) => handleResizeStart(e, 'nw')} />
          <div className="resize-handle se" onMouseDown={(e) => handleResizeStart(e, 'se')} />
          <div className="resize-handle sw" onMouseDown={(e) => handleResizeStart(e, 'sw')} />
        </>
      )}
    </div>
  );
};
