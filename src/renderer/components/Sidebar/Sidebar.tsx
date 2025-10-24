import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import FileTree from './FileTree';
import AIPanel from '../AI/AIPanel';
import styled from 'styled-components';

const SidebarContainer = styled.div<{ theme: any; width: number }>`
  display: flex;
  width: ${props => props.width}px;
  height: 100%;
  background: ${props => props.theme.colors.surface};
  border-right: 1px solid ${props => props.theme.colors.border};
`;

const SidebarTabs = styled.div<{ theme: any }>`
  display: flex;
  flex-direction: column;
  width: 48px;
  background: ${props => props.theme.colors.surfaceSecondary};
  border-right: 1px solid ${props => props.theme.colors.border};
`;

const SidebarTab = styled.button<{ isActive: boolean; theme: any }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background: ${props => props.isActive ? props.theme.colors.primary + '20' : 'transparent'};
  border: none;
  border-left: ${props => props.isActive ? `2px solid ${props.theme.colors.primary}` : '2px solid transparent'};
  cursor: pointer;
  color: ${props => props.isActive ? props.theme.colors.primary : props.theme.colors.textSecondary};
  transition: all 0.2s;
  font-size: 10px;
  font-weight: 500;
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    color: ${props => props.theme.colors.text};
  }
`;

const SidebarContent = styled.div<{ theme: any }>`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const SidebarHeader = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid ${props => props.theme.colors.border};
  font-size: 13px;
  font-weight: 500;
  color: ${props => props.theme.colors.text};
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const SidebarBody = styled.div`
  flex: 1;
  overflow: hidden;
`;

const HeaderActions = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const HeaderAction = styled.button<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  background: none;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  color: ${props => props.theme.colors.textSecondary};
  font-size: 12px;
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    color: ${props => props.theme.colors.text};
  }
`;

const EmptyPanel = styled.div<{ theme: any }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 20px;
  text-align: center;
  color: ${props => props.theme.colors.textSecondary};
  font-size: 13px;
`;

type SidebarPanel = 
  | 'explorer' 
  | 'search' 
  | 'git' 
  | 'debug' 
  | 'extensions' 
  | 'database' 
  | 'terminal' 
  | 'ai';

interface SidebarProps {
  width: number;
  onResize?: (width: number) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ width, onResize }) => {
  const { theme } = useTheme();
  const { workspace, openWorkspace } = useWorkspace();
  const [activePanel, setActivePanel] = useState<SidebarPanel>('explorer');

  const sidebarTabs = [
    { id: 'explorer' as SidebarPanel, label: 'EXP', title: 'Explorer' },
    { id: 'search' as SidebarPanel, label: 'SCH', title: 'Search' },
    { id: 'git' as SidebarPanel, label: 'GIT', title: 'Source Control' },
    { id: 'debug' as SidebarPanel, label: 'DBG', title: 'Run and Debug' },
    { id: 'extensions' as SidebarPanel, label: 'EXT', title: 'Extensions' },
    { id: 'database' as SidebarPanel, label: 'DB', title: 'Database' },
    { id: 'terminal' as SidebarPanel, label: 'TRM', title: 'Terminal' },
    { id: 'ai' as SidebarPanel, label: 'AI', title: 'AI Assistant' }
  ];

  const handleOpenFolder = async () => {
    try {
      const { electronAPI } = window;
      const result = await electronAPI.dialog.showOpenDialog({
        properties: ['openDirectory']
      });

      if (!result.canceled && result.filePaths.length > 0) {
        openWorkspace(result.filePaths[0]);
      }
    } catch (error) {
      console.error('Failed to open folder:', error);
    }
  };

  const renderPanelContent = () => {
    switch (activePanel) {
      case 'explorer':
        return (
          <>
            <SidebarHeader theme={theme}>
              Explorer
              <HeaderActions theme={theme}>
                <HeaderAction theme={theme} onClick={handleOpenFolder} title="Open Folder">
                  +
                </HeaderAction>
                <HeaderAction theme={theme} title="Refresh">
                  ↻
                </HeaderAction>
              </HeaderActions>
            </SidebarHeader>
            <SidebarBody>
              {workspace ? (
                <FileTree />
              ) : (
                <EmptyPanel theme={theme}>
                  <div style={{ marginBottom: '16px', fontSize: '24px', opacity: 0.5 }}>
                    No Folder Open
                  </div>
                  <div style={{ marginBottom: '16px' }}>
                    You have not yet opened a folder.
                  </div>
                  <button
                    onClick={handleOpenFolder}
                    style={{
                      background: theme.colors.primary,
                      color: theme.colors.background,
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '13px'
                    }}
                  >
                    Open Folder
                  </button>
                </EmptyPanel>
              )}
            </SidebarBody>
          </>
        );

      case 'search':
        return (
          <>
            <SidebarHeader theme={theme}>
              Search
              <HeaderActions theme={theme}>
                <HeaderAction theme={theme} title="Search Settings">
                  ⚙
                </HeaderAction>
              </HeaderActions>
            </SidebarHeader>
            <SidebarBody>
              <EmptyPanel theme={theme}>
                <div style={{ marginBottom: '16px', fontSize: '24px', opacity: 0.5 }}>
                  Search
                </div>
                <div>Search functionality coming soon...</div>
              </EmptyPanel>
            </SidebarBody>
          </>
        );

      case 'git':
        return (
          <>
            <SidebarHeader theme={theme}>
              Source Control
              <HeaderActions theme={theme}>
                <HeaderAction theme={theme} title="Refresh">
                  ↻
                </HeaderAction>
                <HeaderAction theme={theme} title="More Actions">
                  ⋯
                </HeaderAction>
              </HeaderActions>
            </SidebarHeader>
            <SidebarBody>
              <EmptyPanel theme={theme}>
                <div style={{ marginBottom: '16px', fontSize: '24px', opacity: 0.5 }}>
                  Git
                </div>
                <div>Git integration coming soon...</div>
              </EmptyPanel>
            </SidebarBody>
          </>
        );

      case 'debug':
        return (
          <>
            <SidebarHeader theme={theme}>
              Run and Debug
              <HeaderActions theme={theme}>
                <HeaderAction theme={theme} title="Start Debugging">
                  ▶
                </HeaderAction>
                <HeaderAction theme={theme} title="Debug Settings">
                  ⚙
                </HeaderAction>
              </HeaderActions>
            </SidebarHeader>
            <SidebarBody>
              <EmptyPanel theme={theme}>
                <div style={{ marginBottom: '16px', fontSize: '24px', opacity: 0.5 }}>
                  Debug
                </div>
                <div>Debug functionality coming soon...</div>
              </EmptyPanel>
            </SidebarBody>
          </>
        );

      case 'extensions':
        return (
          <>
            <SidebarHeader theme={theme}>
              Extensions
              <HeaderActions theme={theme}>
                <HeaderAction theme={theme} title="Install Extensions">
                  +
                </HeaderAction>
                <HeaderAction theme={theme} title="More Actions">
                  ⋯
                </HeaderAction>
              </HeaderActions>
            </SidebarHeader>
            <SidebarBody>
              <EmptyPanel theme={theme}>
                <div style={{ marginBottom: '16px', fontSize: '24px', opacity: 0.5 }}>
                  Extensions
                </div>
                <div>Extensions marketplace coming soon...</div>
              </EmptyPanel>
            </SidebarBody>
          </>
        );

      case 'database':
        return (
          <>
            <SidebarHeader theme={theme}>
              Database
              <HeaderActions theme={theme}>
                <HeaderAction theme={theme} title="Add Connection">
                  +
                </HeaderAction>
                <HeaderAction theme={theme} title="Refresh">
                  ↻
                </HeaderAction>
              </HeaderActions>
            </SidebarHeader>
            <SidebarBody>
              <EmptyPanel theme={theme}>
                <div style={{ marginBottom: '16px', fontSize: '24px', opacity: 0.5 }}>
                  Database
                </div>
                <div>Database connections coming soon...</div>
              </EmptyPanel>
            </SidebarBody>
          </>
        );

      case 'terminal':
        return (
          <>
            <SidebarHeader theme={theme}>
              Terminal
              <HeaderActions theme={theme}>
                <HeaderAction theme={theme} title="New Terminal">
                  +
                </HeaderAction>
                <HeaderAction theme={theme} title="Split Terminal">
                  ⫸
                </HeaderAction>
              </HeaderActions>
            </SidebarHeader>
            <SidebarBody>
              <EmptyPanel theme={theme}>
                <div style={{ marginBottom: '16px', fontSize: '24px', opacity: 0.5 }}>
                  Terminal
                </div>
                <div>Terminal integration coming soon...</div>
              </EmptyPanel>
            </SidebarBody>
          </>
        );

      case 'ai':
        return (
          <>
            <SidebarHeader theme={theme}>
              AI Assistant
              <HeaderActions theme={theme}>
                <HeaderAction theme={theme} title="AI Settings">
                  ⚙
                </HeaderAction>
                <HeaderAction theme={theme} title="Clear Chat">
                  ×
                </HeaderAction>
              </HeaderActions>
            </SidebarHeader>
            <SidebarBody>
              <AIPanel />
            </SidebarBody>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <SidebarContainer theme={theme} width={width}>
      <SidebarTabs theme={theme}>
        {sidebarTabs.map((tab) => (
          <SidebarTab
            key={tab.id}
            isActive={activePanel === tab.id}
            theme={theme}
            onClick={() => setActivePanel(tab.id)}
            title={tab.title}
          >
            {tab.label}
          </SidebarTab>
        ))}
      </SidebarTabs>
      
      <SidebarContent theme={theme}>
        {renderPanelContent()}
      </SidebarContent>
    </SidebarContainer>
  );
};

export default Sidebar;