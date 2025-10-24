import React, { useState, useCallback, useEffect } from 'react';
import { DockablePanel, PanelConfig, PanelPosition } from './DockablePanel';
import './DockManager.css';

export interface DockLayout {
  panels: Map<string, PanelPosition>;
  activePanel: string | null;
}

interface DockManagerProps {
  panels: PanelConfig[];
  initialLayout?: DockLayout;
  onLayoutChange?: (layout: DockLayout) => void;
}

export const DockManager: React.FC<DockManagerProps> = ({
  panels,
  initialLayout,
  onLayoutChange,
}) => {
  const [panelPositions, setPanelPositions] = useState<Map<string, PanelPosition>>(() => {
    if (initialLayout?.panels) {
      return initialLayout.panels;
    }
    
    // Default layout
    const positions = new Map<string, PanelPosition>();
    panels.forEach((panel, index) => {
      positions.set(panel.id, {
        x: 100 + index * 30,
        y: 100 + index * 30,
        width: panel.defaultWidth || 400,
        height: panel.defaultHeight || 300,
        isDocked: false,
        zIndex: index + 1,
      });
    });
    return positions;
  });

  const [activePanel, setActivePanel] = useState<string | null>(
    initialLayout?.activePanel || (panels.length > 0 ? panels[0].id : null)
  );

  const [maxZIndex, setMaxZIndex] = useState(panels.length);

  useEffect(() => {
    onLayoutChange?.({
      panels: panelPositions,
      activePanel,
    });
  }, [panelPositions, activePanel, onLayoutChange]);

  const handlePositionChange = useCallback(
    (id: string, position: PanelPosition) => {
      setPanelPositions((prev) => {
        const newPositions = new Map(prev);
        newPositions.set(id, position);
        return newPositions;
      });
    },
    []
  );

  const handlePanelFocus = useCallback((id: string) => {
    setActivePanel(id);
    setMaxZIndex((prev) => {
      const newZIndex = prev + 1;
      setPanelPositions((positions) => {
        const newPositions = new Map(positions);
        const position = newPositions.get(id);
        if (position) {
          newPositions.set(id, { ...position, zIndex: newZIndex });
        }
        return newPositions;
      });
      return newZIndex;
    });
  }, []);

  const handlePanelClose = useCallback((id: string) => {
    setPanelPositions((prev) => {
      const newPositions = new Map(prev);
      newPositions.delete(id);
      return newPositions;
    });
    
    if (activePanel === id) {
      const remainingPanels = Array.from(panelPositions.keys()).filter((pid) => pid !== id);
      setActivePanel(remainingPanels.length > 0 ? remainingPanels[0] : null);
    }
  }, [activePanel, panelPositions]);

  const handleDock = useCallback(
    (id: string, dockPosition: 'left' | 'right' | 'top' | 'bottom' | 'center') => {
      setPanelPositions((prev) => {
        const newPositions = new Map(prev);
        const position = newPositions.get(id);
        if (position) {
          newPositions.set(id, {
            ...position,
            isDocked: true,
            dockPosition,
          });
        }
        return newPositions;
      });
    },
    []
  );

  const renderDockedPanels = (position: 'left' | 'right' | 'top' | 'bottom') => {
    const dockedPanels = panels.filter((panel) => {
      const pos = panelPositions.get(panel.id);
      return pos?.isDocked && pos.dockPosition === position;
    });

    if (dockedPanels.length === 0) return null;

    return (
      <div className={`dock-area dock-${position}`}>
        {dockedPanels.map((panel) => {
          const position = panelPositions.get(panel.id);
          if (!position) return null;

          return (
            <DockablePanel
              key={panel.id}
              config={panel}
              position={position}
              onPositionChange={handlePositionChange}
              onClose={panel.closable ? handlePanelClose : undefined}
              onDock={handleDock}
              isActive={activePanel === panel.id}
              onFocus={handlePanelFocus}
            />
          );
        })}
      </div>
    );
  };

  const renderFloatingPanels = () => {
    return panels
      .filter((panel) => {
        const pos = panelPositions.get(panel.id);
        return pos && !pos.isDocked;
      })
      .map((panel) => {
        const position = panelPositions.get(panel.id);
        if (!position) return null;

        return (
          <DockablePanel
            key={panel.id}
            config={panel}
            position={position}
            onPositionChange={handlePositionChange}
            onClose={panel.closable ? handlePanelClose : undefined}
            onDock={handleDock}
            isActive={activePanel === panel.id}
            onFocus={handlePanelFocus}
          />
        );
      });
  };

  return (
    <div className="dock-manager">
      {renderDockedPanels('left')}
      
      <div className="dock-center-container">
        {renderDockedPanels('top')}
        
        <div className="dock-main-area">
          {renderDockedPanels('center')}
          {renderFloatingPanels()}
        </div>
        
        {renderDockedPanels('bottom')}
      </div>
      
      {renderDockedPanels('right')}
    </div>
  );
};
