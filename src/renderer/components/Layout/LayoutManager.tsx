import React, { useState, useCallback, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { DockablePanel, PanelConfig, DockPosition } from './DockablePanel';

export interface LayoutZone {
  id: string;
  position: DockPosition;
  panels: string[];
  width?: number;
  height?: number;
  isCollapsed?: boolean;
  minSize?: number;
  maxSize?: number;
}

export interface LayoutState {
  zones: LayoutZone[];
  activePanels: Record<string, boolean>;
  panelSizes: Record<string, { width: number; height: number }>;
  draggedPanel?: string;
  dropZone?: string;
}

interface LayoutManagerProps {
  panels: PanelConfig[];
  initialLayout?: LayoutState;
  onLayoutChange?: (layout: LayoutState) => void;
  className?: string;
}

const LayoutContainer = styled.div`
  display: flex;
  flex-direction: column;
  width: 100vw;
  height: 100vh;
  background: var(--bg-primary);
  overflow: hidden;
`;

const MainLayout = styled.div`
  display: grid;
  grid-template-areas: 
    "left-sidebar center-area right-sidebar"
    "left-sidebar bottom-panel right-sidebar";
  grid-template-columns: auto 1fr auto;
  grid-template-rows: 1fr auto;
  flex: 1;
  gap: 1px;
  background: var(--border-primary);
  min-height: 0;
`;

const LayoutZoneContainer = styled.div<{
  $area: string;
  $isCollapsed?: boolean;
  $width?: number;
  $height?: number;
}>`
  grid-area: ${props => props.$area};
  display: flex;
  background: var(--bg-primary);
  position: relative;
  transition: var(--transition-normal);
  
  ${props => props.$width && `width: ${props.$width}px;`}
  ${props => props.$height && `height: ${props.$height}px;`}
  
  ${props => props.$isCollapsed && `
    width: 0;
    height: 0;
    overflow: hidden;
  `}
`;

const PanelStack = styled.div<{ $direction: 'horizontal' | 'vertical' }>`
  display: flex;
  flex-direction: ${props => props.$direction === 'horizontal' ? 'row' : 'column'};
  width: 100%;
  height: 100%;
  gap: var(--space-1);
  padding: var(--space-1);
`;

const DropZone = styled.div<{
  $isActive?: boolean;
  $position: 'top' | 'bottom' | 'left' | 'right' | 'center';
}>`
  position: absolute;
  background: var(--color-primary);
  opacity: 0;
  border-radius: var(--radius-md);
  transition: var(--transition-fast);
  pointer-events: none;
  z-index: var(--z-dropdown);
  
  ${props => {
    switch (props.$position) {
      case 'top':
        return `top: 0; left: 0; right: 0; height: 50%;`;
      case 'bottom':
        return `bottom: 0; left: 0; right: 0; height: 50%;`;
      case 'left':
        return `top: 0; left: 0; bottom: 0; width: 50%;`;
      case 'right':
        return `top: 0; right: 0; bottom: 0; width: 50%;`;
      case 'center':
        return `top: 25%; left: 25%; right: 25%; bottom: 25%;`;
      default:
        return '';
    }
  }}
  
  ${props => props.$isActive && `
    opacity: 0.3;
    pointer-events: auto;
  `}
`;

const ResizeSplitter = styled.div<{
  $direction: 'horizontal' | 'vertical';
  $isResizing?: boolean;
}>`
  background: var(--border-primary);
  cursor: ${props => props.$direction === 'horizontal' ? 'ew-resize' : 'ns-resize'};
  transition: var(--transition-fast);
  
  ${props => props.$direction === 'horizontal' ? `
    width: 4px;
    height: 100%;
  ` : `
    width: 100%;
    height: 4px;
  `}
  
  &:hover, ${props => props.$isResizing && `&`} {
    background: var(--color-primary);
  }
`;

const CollapsedZoneIndicator = styled.div<{ $position: DockPosition['zone'] }>`
  position: absolute;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: var(--transition-fast);
  z-index: var(--z-sticky);
  
  ${props => {
    switch (props.$position) {
      case 'left':
        return `
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          width: 24px;
          height: 60px;
          writing-mode: vertical-rl;
        `;
      case 'right':
        return `
          right: 0;
          top: 50%;
          transform: translateY(-50%);
          width: 24px;
          height: 60px;
          writing-mode: vertical-rl;
        `;
      case 'bottom':
        return `
          bottom: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 60px;
          height: 24px;
        `;
      default:
        return '';
    }
  }}
  
  &:hover {
    background: var(--bg-surface);
    border-color: var(--border-hover);
  }
`;

export const LayoutManager: React.FC<LayoutManagerProps> = ({
  panels,
  initialLayout,
  onLayoutChange,
  className
}) => {
  const [layout, setLayout] = useState<LayoutState>(() => {
    if (initialLayout) return initialLayout;
    
    // Default layout
    return {
      zones: [
        {
          id: 'left-sidebar',
          position: { zone: 'left' },
          panels: [],
          width: 300,
          minSize: 200,
          maxSize: 600
        },
        {
          id: 'center-area',
          position: { zone: 'center' },
          panels: [],
        },
        {
          id: 'right-sidebar',
          position: { zone: 'right' },
          panels: [],
          width: 300,
          minSize: 200,
          maxSize: 600
        },
        {
          id: 'bottom-panel',
          position: { zone: 'bottom' },
          panels: [],
          height: 250,
          minSize: 150,
          maxSize: 400
        }
      ],
      activePanels: {},
      panelSizes: {}
    };
  });

  const layoutRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<{
    panel?: string;
    dropZone?: string;
    dropPosition?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  }>({});

  const updateLayout = useCallback((newLayout: LayoutState) => {
    setLayout(newLayout);
    onLayoutChange?.(newLayout);
  }, [onLayoutChange]);

  const handlePanelDragStart = useCallback((panelId: string, event: React.DragEvent) => {
    setDragState({ panel: panelId });
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', panelId);
  }, []);

  const handlePanelDragEnd = useCallback((panelId: string) => {
    setDragState({});
  }, []);

  const handleZoneDragOver = useCallback((event: React.DragEvent, zoneId: string) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    let dropPosition: 'top' | 'bottom' | 'left' | 'right' | 'center' = 'center';
    
    const threshold = 0.25;
    if (y < rect.height * threshold) dropPosition = 'top';
    else if (y > rect.height * (1 - threshold)) dropPosition = 'bottom';
    else if (x < rect.width * threshold) dropPosition = 'left';
    else if (x > rect.width * (1 - threshold)) dropPosition = 'right';
    
    setDragState(prev => ({ ...prev, dropZone: zoneId, dropPosition }));
  }, []);

  const handleZoneDrop = useCallback((event: React.DragEvent, zoneId: string) => {
    event.preventDefault();
    const panelId = event.dataTransfer.getData('text/plain');
    
    if (!panelId || !dragState.dropPosition) return;
    
    // Remove panel from current zone
    const newLayout = { ...layout };
    newLayout.zones = newLayout.zones.map(zone => ({
      ...zone,
      panels: zone.panels.filter(id => id !== panelId)
    }));
    
    // Add panel to target zone
    const targetZone = newLayout.zones.find(zone => zone.id === zoneId);
    if (targetZone) {
      if (dragState.dropPosition === 'center') {
        targetZone.panels.push(panelId);
      } else {
        // Create new zone or split existing zone based on drop position
        // This is a simplified implementation
        targetZone.panels.push(panelId);
      }
    }
    
    updateLayout(newLayout);
    setDragState({});
  }, [layout, dragState.dropPosition, updateLayout]);

  const handlePanelResize = useCallback((panelId: string, width: number, height: number) => {
    const newLayout = { ...layout };
    newLayout.panelSizes[panelId] = { width, height };
    updateLayout(newLayout);
  }, [layout, updateLayout]);

  const handlePanelClose = useCallback((panelId: string) => {
    const newLayout = { ...layout };
    newLayout.zones = newLayout.zones.map(zone => ({
      ...zone,
      panels: zone.panels.filter(id => id !== panelId)
    }));
    delete newLayout.activePanels[panelId];
    delete newLayout.panelSizes[panelId];
    updateLayout(newLayout);
  }, [layout, updateLayout]);

  const handlePanelActivate = useCallback((panelId: string) => {
    const newLayout = { ...layout };
    newLayout.activePanels[panelId] = true;
    updateLayout(newLayout);
  }, [layout, updateLayout]);

  const toggleZoneCollapse = useCallback((zoneId: string) => {
    const newLayout = { ...layout };
    const zone = newLayout.zones.find(z => z.id === zoneId);
    if (zone) {
      zone.isCollapsed = !zone.isCollapsed;
      updateLayout(newLayout);
    }
  }, [layout, updateLayout]);

  const renderZone = (zone: LayoutZone) => {
    const zonePanels = zone.panels
      .map(panelId => panels.find(p => p.id === panelId))
      .filter(Boolean) as PanelConfig[];

    if (zone.isCollapsed) {
      return (
        <CollapsedZoneIndicator
          $position={zone.position.zone}
          onClick={() => toggleZoneCollapse(zone.id)}
        >
          {zonePanels.length}
        </CollapsedZoneIndicator>
      );
    }

    return (
      <PanelStack
        $direction={zone.position.zone === 'left' || zone.position.zone === 'right' ? 'vertical' : 'horizontal'}
        onDragOver={(e) => handleZoneDragOver(e, zone.id)}
        onDrop={(e) => handleZoneDrop(e, zone.id)}
      >
        {zonePanels.map(panel => (
          <DockablePanel
            key={panel.id}
            config={panel}
            position={zone.position}
            width={layout.panelSizes[panel.id]?.width || panel.defaultWidth}
            height={layout.panelSizes[panel.id]?.height || panel.defaultHeight}
            isActive={layout.activePanels[panel.id]}
            isDragging={dragState.panel === panel.id}
            onDragStart={handlePanelDragStart}
            onDragEnd={handlePanelDragEnd}
            onResize={handlePanelResize}
            onClose={handlePanelClose}
            onActivate={handlePanelActivate}
          />
        ))}
        
        {/* Drop zones */}
        {dragState.panel && dragState.dropZone === zone.id && (
          <>
            <DropZone $position="top" $isActive={dragState.dropPosition === 'top'} />
            <DropZone $position="bottom" $isActive={dragState.dropPosition === 'bottom'} />
            <DropZone $position="left" $isActive={dragState.dropPosition === 'left'} />
            <DropZone $position="right" $isActive={dragState.dropPosition === 'right'} />
            <DropZone $position="center" $isActive={dragState.dropPosition === 'center'} />
          </>
        )}
      </PanelStack>
    );
  };

  const getZoneGridArea = (zone: LayoutZone): string => {
    switch (zone.position.zone) {
      case 'left': return 'left-sidebar';
      case 'right': return 'right-sidebar';
      case 'bottom': return 'bottom-panel';
      case 'center': return 'center-area';
      default: return 'center-area';
    }
  };

  return (
    <LayoutContainer ref={layoutRef} className={className}>
      <MainLayout>
        {layout.zones.map(zone => (
          <LayoutZoneContainer
            key={zone.id}
            $area={getZoneGridArea(zone)}
            $isCollapsed={zone.isCollapsed}
            $width={zone.width}
            $height={zone.height}
          >
            {renderZone(zone)}
          </LayoutZoneContainer>
        ))}
      </MainLayout>
    </LayoutContainer>
  );
};

export default LayoutManager;