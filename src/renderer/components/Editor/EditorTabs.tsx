import React, { useState, useRef, useEffect } from 'react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useTheme } from '../../contexts/ThemeContext';
import styled from 'styled-components';

const TabsContainer = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  background: ${props => props.theme.colors.surface};
  border-bottom: 1px solid ${props => props.theme.colors.border};
  height: 35px;
  overflow: hidden;
  position: relative;
`;

const TabsScrollContainer = styled.div`
  display: flex;
  align-items: center;
  flex: 1;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
  
  &::-webkit-scrollbar {
    display: none;
  }
`;

const Tab = styled.div<{ isActive: boolean; isDirty: boolean; theme: any }>`
  display: flex;
  align-items: center;
  padding: 0 12px;
  height: 35px;
  min-width: 120px;
  max-width: 200px;
  background: ${props => props.isActive ? props.theme.colors.background : 'transparent'};
  border-right: 1px solid ${props => props.theme.colors.border};
  cursor: pointer;
  user-select: none;
  position: relative;
  
  &:hover {
    background: ${props => props.isActive ? props.theme.colors.background : props.theme.colors.hover};
  }
  
  &:hover .tab-close {
    opacity: 1;
  }
  
  ${props => props.isActive && `
    border-bottom: 2px solid ${props.theme.colors.primary};
  `}
`;

const TabTitle = styled.span<{ isDirty: boolean }>`
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  color: ${props => props.theme.colors.text};
  
  ${props => props.isDirty && `
    font-style: italic;
  `}
`;

const TabClose = styled.button<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-left: 8px;
  background: none;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s, background-color 0.2s;
  color: ${props => props.theme.colors.textSecondary};
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    color: ${props => props.theme.colors.text};
  }
`;

const DirtyIndicator = styled.div<{ theme: any }>`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${props => props.theme.colors.warning};
  margin-left: 8px;
`;

const TabActions = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  padding: 0 8px;
  border-left: 1px solid ${props => props.theme.colors.border};
`;

const ActionButton = styled.button<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: none;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  color: ${props => props.theme.colors.textSecondary};
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    color: ${props => props.theme.colors.text};
  }
`;

const ContextMenu = styled.div<{ theme: any; x: number; y: number }>`
  position: fixed;
  top: ${props => props.y}px;
  left: ${props => props.x}px;
  background: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 4px;
  box-shadow: ${props => props.theme.shadows.medium};
  z-index: 1000;
  min-width: 150px;
  padding: 4px 0;
`;

const ContextMenuItem = styled.div<{ theme: any }>`
  padding: 8px 12px;
  font-size: 13px;
  color: ${props => props.theme.colors.text};
  cursor: pointer;
  
  &:hover {
    background: ${props => props.theme.colors.hover};
  }
  
  &.disabled {
    color: ${props => props.theme.colors.textSecondary};
    cursor: not-allowed;
  }
`;

export const EditorTabs: React.FC = () => {
  const { workspace, setActiveFile, closeFile, saveFile } = useWorkspace();
  const { theme } = useTheme();
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; filePath: string } | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (contextMenu) {
        setContextMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [contextMenu]);

  const handleTabClick = (filePath: string) => {
    setActiveFile(filePath);
  };

  const handleTabClose = (e: React.MouseEvent, filePath: string) => {
    e.stopPropagation();
    closeFile(filePath);
  };

  const handleTabContextMenu = (e: React.MouseEvent, filePath: string) => {
    e.preventDefault();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      filePath
    });
  };

  const handleContextMenuAction = (action: string, filePath: string) => {
    setContextMenu(null);
    
    switch (action) {
      case 'close':
        closeFile(filePath);
        break;
      case 'closeOthers':
        workspace.openFiles.forEach(file => {
          if (file.path !== filePath) {
            closeFile(file.path);
          }
        });
        break;
      case 'closeAll':
        workspace.openFiles.forEach(file => {
          closeFile(file.path);
        });
        break;
      case 'closeToRight':
        const currentIndex = workspace.openFiles.findIndex(f => f.path === filePath);
        workspace.openFiles.slice(currentIndex + 1).forEach(file => {
          closeFile(file.path);
        });
        break;
      case 'save':
        saveFile(filePath);
        break;
      case 'copyPath':
        navigator.clipboard.writeText(filePath);
        break;
    }
  };

  const scrollTabs = (direction: 'left' | 'right') => {
    if (tabsRef.current) {
      const scrollAmount = 120;
      const currentScroll = tabsRef.current.scrollLeft;
      const newScroll = direction === 'left' 
        ? currentScroll - scrollAmount 
        : currentScroll + scrollAmount;
      
      tabsRef.current.scrollTo({
        left: newScroll,
        behavior: 'smooth'
      });
    }
  };

  if (workspace.openFiles.length === 0) {
    return null;
  }

  return (
    <>
      <TabsContainer theme={theme}>
        <TabsScrollContainer ref={tabsRef}>
          {workspace.openFiles.map((file) => (
            <Tab
              key={file.path}
              isActive={file.path === workspace.activeFile}
              isDirty={file.isDirty}
              theme={theme}
              onClick={() => handleTabClick(file.path)}
              onContextMenu={(e) => handleTabContextMenu(e, file.path)}
              title={file.path}
            >
              <TabTitle isDirty={file.isDirty} theme={theme}>
                {file.name}
              </TabTitle>
              
              {file.isDirty ? (
                <DirtyIndicator theme={theme} />
              ) : (
                <TabClose
                    className="tab-close"
                    theme={theme}
                    onClick={(e) => handleTabClose(e, file.path)}
                    title="Close"
                  >
                    ×
                  </TabClose>
              )}
            </Tab>
          ))}
        </TabsScrollContainer>
        
        <TabActions theme={theme}>
          <ActionButton
            theme={theme}
            onClick={() => {/* Show tab menu */}}
            title="More actions"
          >
            ⋯
          </ActionButton>
        </TabActions>
      </TabsContainer>

      {contextMenu && (
        <ContextMenu theme={theme} x={contextMenu.x} y={contextMenu.y}>
          <ContextMenuItem
            theme={theme}
            onClick={() => handleContextMenuAction('close', contextMenu.filePath)}
          >
            Close
          </ContextMenuItem>
          <ContextMenuItem
            theme={theme}
            onClick={() => handleContextMenuAction('closeOthers', contextMenu.filePath)}
            className={workspace.openFiles.length <= 1 ? 'disabled' : ''}
          >
            Close Others
          </ContextMenuItem>
          <ContextMenuItem
            theme={theme}
            onClick={() => handleContextMenuAction('closeToRight', contextMenu.filePath)}
          >
            Close to the Right
          </ContextMenuItem>
          <ContextMenuItem
            theme={theme}
            onClick={() => handleContextMenuAction('closeAll', contextMenu.filePath)}
          >
            Close All
          </ContextMenuItem>
          <hr style={{ margin: '4px 0', border: 'none', borderTop: `1px solid ${theme.colors.border}` }} />
          <ContextMenuItem
            theme={theme}
            onClick={() => handleContextMenuAction('save', contextMenu.filePath)}
          >
            Save
          </ContextMenuItem>
          <ContextMenuItem
            theme={theme}
            onClick={() => handleContextMenuAction('copyPath', contextMenu.filePath)}
          >
            Copy Path
          </ContextMenuItem>
        </ContextMenu>
      )}
    </>
  );
};

export default EditorTabs;