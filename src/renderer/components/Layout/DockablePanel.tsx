import React, { useState, useRef, useEffect, useCallback } from 'react';
import styled from 'styled-components';

export interface PanelConfig {
  id: string;
  title: string;
  icon?: string;
  component: React.ComponentType<any>;
  minWidth?: number;
  minHeight?: number;
  defaultWidth?: number;
  defaultHeight?: number;
  closable?: boolean;
  resizable?: boolean;
}

export interface DockPosition {
  zone: 'left' | 'right' | 'top' | 'bottom' | 'center';
  index?: number;
}

interface DockablePanelProps {
  config: PanelConfig;
  position: DockPosition;
  width?: number;
  height?: number;
  isActive?: boolean;
  isDragging?: boolean;
  onDragStart?: (panelId: string, event: React.DragEvent) => void;
  onDragEnd?: (panelId: string) => void;
  onResize?: (panelId: string, width: number, height: number) => void;
  onClose?: (panelId: string) => void;
  onActivate?: (panelId: string) => void;
  children?: React.ReactNode;
}

const PanelContainer = styled.div<{
  $width?: number;
  $height?: number;
  $isActive?: boolean;
  $isDragging?: boolean;
  $position: DockPosition;
}>`
  display: flex;
  flex-direction: column;
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  overflow: hidden;
  position: relative;
  transition: var(--transition-fast);
  
  ${props => props.$width && `width: ${props.$width}px;`}
  ${props => props.$height && `height: ${props.$height}px;`}
  
  ${props => props.$isActive && `
    border-color: var(--color-primary);
    box-shadow: 0 0 0 1px var(--color-primary);
  `}
  
  ${props => props.$isDragging && `
    opacity: 0.8;
    transform: rotate(2deg);
    z-index: var(--z-modal);
    box-shadow: var(--shadow-xl);
  `}
  
  &:hover {
    border-color: var(--border-hover);
  }
`;

const PanelHeader = styled.div<{ $isDraggable?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-2) var(--space-3);
  background: var(--bg-tertiary);
  border-bottom: 1px solid var(--border-primary);
  min-height: 36px;
  user-select: none;
  
  ${props => props.$isDraggable && `
    cursor: grab;
    
    &:active {
      cursor: grabbing;
    }
  `}
`;

const PanelTitle = styled.div`
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
`;

const PanelIcon = styled.span`
  font-size: var(--font-size-base);
  opacity: 0.8;
`;

const PanelActions = styled.div`
  display: flex;
  align-items: center;
  gap: var(--space-1);
`;

const ActionButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: none;
  border: none;
  border-radius: var(--radius-sm);
  color: var(--text-tertiary);
  cursor: pointer;
  transition: var(--transition-fast);
  
  &:hover {
    background: var(--bg-surface);
    color: var(--text-primary);
  }
  
  &:active {
    transform: scale(0.95);
  }
`;

const PanelContent = styled.div`
  flex: 1;
  overflow: hidden;
  position: relative;
`;

const ResizeHandle = styled.div<{ $direction: 'horizontal' | 'vertical' | 'corner' }>`
  position: absolute;
  background: transparent;
  z-index: var(--z-sticky);
  
  ${props => {
    switch (props.$direction) {
      case 'horizontal':
        return `
          right: -4px;
          top: 0;
          bottom: 0;
          width: 8px;
          cursor: ew-resize;
        `;
      case 'vertical':
        return `
          bottom: -4px;
          left: 0;
          right: 0;
          height: 8px;
          cursor: ns-resize;
        `;
      case 'corner':
        return `
          right: -4px;
          bottom: -4px;
          width: 12px;
          height: 12px;
          cursor: nw-resize;
        `;
      default:
        return '';
    }
  }}
  
  &:hover {
    background: var(--color-primary);
    opacity: 0.3;
  }
`;

const DragPreview = styled.div`
  position: fixed;
  pointer-events: none;
  z-index: var(--z-modal);
  background: var(--bg-overlay);
  border: 2px dashed var(--color-primary);
  border-radius: var(--radius-md);
  opacity: 0.8;
`;

export const DockablePanel: React.FC<DockablePanelProps> = ({
  config,
  position,
  width,
  height,
  isActive = false,
  isDragging = false,
  onDragStart,
  onDragEnd,
  onResize,
  onClose,
  onActivate,
  children
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState<'horizontal' | 'vertical' | 'corner' | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const handleDragStart = useCallback((event: React.DragEvent) => {
    if (!panelRef.current) return;
    
    const rect = panelRef.current.getBoundingClientRect();
    setDragOffset({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    });
    
    // Create drag image
    const dragImage = panelRef.current.cloneNode(true) as HTMLElement;
    dragImage.style.transform = 'rotate(2deg)';
    dragImage.style.opacity = '0.8';
    document.body.appendChild(dragImage);
    event.dataTransfer.setDragImage(dragImage, dragOffset.x, dragOffset.y);
    
    // Clean up drag image after a short delay
    setTimeout(() => {
      document.body.removeChild(dragImage);
    }, 0);
    
    onDragStart?.(config.id, event);
  }, [config.id, onDragStart, dragOffset]);

  const handleDragEnd = useCallback(() => {
    onDragEnd?.(config.id);
  }, [config.id, onDragEnd]);

  const handleResizeStart = useCallback((direction: 'horizontal' | 'vertical' | 'corner', event: React.MouseEvent) => {
    event.preventDefault();
    setIsResizing(true);
    setResizeDirection(direction);
    
    const startX = event.clientX;
    const startY = event.clientY;
    const startWidth = width || 300;
    const startHeight = height || 200;
    
    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      
      let newWidth = startWidth;
      let newHeight = startHeight;
      
      if (direction === 'horizontal' || direction === 'corner') {
        newWidth = Math.max(config.minWidth || 200, startWidth + deltaX);
      }
      
      if (direction === 'vertical' || direction === 'corner') {
        newHeight = Math.max(config.minHeight || 150, startHeight + deltaY);
      }
      
      onResize?.(config.id, newWidth, newHeight);
    };
    
    const handleMouseUp = () => {
      setIsResizing(false);
      setResizeDirection(null);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [config.id, config.minWidth, config.minHeight, width, height, onResize]);

  const handleActivate = useCallback(() => {
    onActivate?.(config.id);
  }, [config.id, onActivate]);

  const handleClose = useCallback(() => {
    onClose?.(config.id);
  }, [config.id, onClose]);

  return (
    <PanelContainer
      ref={panelRef}
      $width={width}
      $height={height}
      $isActive={isActive}
      $isDragging={isDragging}
      $position={position}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={handleActivate}
    >
      <PanelHeader $isDraggable>
        <PanelTitle>
          {config.icon && <PanelIcon>{config.icon}</PanelIcon>}
          <span>{config.title}</span>
        </PanelTitle>
        
        <PanelActions>
          <ActionButton
            onClick={(e) => {
              e.stopPropagation();
              // Add maximize/minimize functionality
            }}
            title="Maximize"
          >
            ⬜
          </ActionButton>
          
          {config.closable !== false && (
            <ActionButton
              onClick={(e) => {
                e.stopPropagation();
                handleClose();
              }}
              title="Close"
            >
              ✕
            </ActionButton>
          )}
        </PanelActions>
      </PanelHeader>
      
      <PanelContent>
        {children || <config.component />}
      </PanelContent>
      
      {config.resizable !== false && !isDragging && (
        <>
          <ResizeHandle
            $direction="horizontal"
            onMouseDown={(e) => handleResizeStart('horizontal', e)}
          />
          <ResizeHandle
            $direction="vertical"
            onMouseDown={(e) => handleResizeStart('vertical', e)}
          />
          <ResizeHandle
            $direction="corner"
            onMouseDown={(e) => handleResizeStart('corner', e)}
          />
        </>
      )}
    </PanelContainer>
  );
};

export default DockablePanel;