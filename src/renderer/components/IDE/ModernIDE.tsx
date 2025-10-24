import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { LayoutManager } from '../Layout/LayoutManager';
import { DockablePanel } from '../Layout/DockablePanel';
import { MenuSystem, defaultMenuItems } from '../Menu/MenuSystem';
import { ContextToolbar } from '../Toolbar/ContextToolbar';
import { SmartStatusBar } from '../StatusBar/SmartStatusBar';
import { ThemeProvider, ThemeSelector } from '../Theme/ThemeProvider';
import { KeyboardShortcutsProvider, ShortcutDisplay } from '../Shortcuts/KeyboardShortcuts';

interface ModernIDEProps {
  onAction?: (actionId: string) => void;
}

const IDEContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  background: var(--surface-primary);
  color: var(--text-primary);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
  overflow: hidden;
`;

const TitleBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 32px;
  background: var(--surface-primary);
  border-bottom: 1px solid var(--border-primary);
  padding: 0 var(--spacing-sm);
  user-select: none;
  -webkit-app-region: drag;
`;

const TitleBarLeft = styled.div`
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
`;

const AppIcon = styled.div`
  width: 20px;
  height: 20px;
  background: var(--accent-primary);
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: var(--text-on-accent);
  font-weight: bold;
`;

const AppTitle = styled.span`
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--text-primary);
`;

const WindowControls = styled.div`
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  -webkit-app-region: no-drag;
`;

const WindowButton = styled.button<{ type: 'minimize' | 'maximize' | 'close' }>`
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all var(--transition-fast);
  color: var(--text-secondary);

  &:hover {
    background: ${props => {
      switch (props.type) {
        case 'close': return 'var(--status-error)';
        case 'maximize': return 'var(--surface-secondary)';
        case 'minimize': return 'var(--surface-secondary)';
        default: return 'var(--surface-secondary)';
      }
    }};
    color: ${props => props.type === 'close' ? 'white' : 'var(--text-primary)'};
  }
`;

const MenuBarContainer = styled.div`
  flex-shrink: 0;
`;

const ToolbarContainer = styled.div`
  flex-shrink: 0;
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  min-height: 0;
`;

const StatusBarContainer = styled.div`
  flex-shrink: 0;
`;

const WelcomeScreen = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  background: var(--surface-primary);
  padding: var(--spacing-xl);
  text-align: center;
`;

const WelcomeTitle = styled.h1`
  font-size: var(--font-size-xl);
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 var(--spacing-md) 0;
`;

const WelcomeSubtitle = styled.p`
  font-size: var(--font-size-md);
  color: var(--text-secondary);
  margin: 0 0 var(--spacing-xl) 0;
  max-width: 600px;
  line-height: 1.6;
`;

const QuickActions = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--spacing-md);
  max-width: 800px;
  width: 100%;
`;

const QuickActionCard = styled.button`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-lg);
  background: var(--surface-elevated);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: all var(--transition-fast);
  color: var(--text-primary);
  font-family: inherit;

  &:hover {
    background: var(--surface-secondary);
    border-color: var(--accent-primary);
    transform: translateY(-2px);
    box-shadow: var(--shadow-lg);
  }

  .icon {
    font-size: 32px;
    margin-bottom: var(--spacing-xs);
  }

  .title {
    font-size: var(--font-size-md);
    font-weight: 600;
    margin-bottom: var(--spacing-xs);
  }

  .description {
    font-size: var(--font-size-sm);
    color: var(--text-secondary);
    text-align: center;
  }
`;

const SettingsPanel = styled.div<{ visible: boolean }>`
  position: fixed;
  top: 0;
  right: ${props => props.visible ? '0' : '-400px'};
  width: 400px;
  height: 100vh;
  background: var(--surface-elevated);
  border-left: 1px solid var(--border-primary);
  box-shadow: var(--shadow-xl);
  transition: right var(--transition-normal);
  z-index: 10000;
  display: flex;
  flex-direction: column;
`;

const SettingsHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-md);
  border-bottom: 1px solid var(--border-primary);
`;

const SettingsTitle = styled.h2`
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--text-primary);
`;

const CloseButton = styled.button`
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
  color: var(--text-secondary);
  transition: all var(--transition-fast);

  &:hover {
    background: var(--surface-secondary);
    color: var(--text-primary);
  }
`;

const SettingsContent = styled.div`
  flex: 1;
  padding: var(--spacing-md);
  overflow-y: auto;
`;

const SettingsSection = styled.div`
  margin-bottom: var(--spacing-xl);
`;

const SectionTitle = styled.h3`
  margin: 0 0 var(--spacing-md) 0;
  font-size: var(--font-size-md);
  font-weight: 600;
  color: var(--text-primary);
`;

export const ModernIDE: React.FC<ModernIDEProps> = ({ onAction }) => {
  const [currentContext, setCurrentContext] = useState<'file' | 'editor' | 'debug' | 'git' | 'ai' | 'terminal'>('file');
  const [showSettings, setShowSettings] = useState(false);
  const [hasOpenFiles, setHasOpenFiles] = useState(false);

  // Handle window controls
  const handleMinimize = () => {
    if (window.electronAPI) {
      window.electronAPI.minimize();
    }
  };

  const handleMaximize = () => {
    if (window.electronAPI) {
      window.electronAPI.maximize();
    }
  };

  const handleClose = () => {
    if (window.electronAPI) {
      window.electronAPI.close();
    }
  };

  // Handle menu actions
  const handleMenuAction = (actionId: string) => {
    console.log('Menu action:', actionId);
    
    switch (actionId) {
      case 'new-file':
        setHasOpenFiles(true);
        setCurrentContext('editor');
        break;
      case 'open-file':
        setHasOpenFiles(true);
        setCurrentContext('editor');
        break;
      case 'preferences':
        setShowSettings(true);
        break;
      case 'ai-chat':
        setCurrentContext('ai');
        break;
      default:
        if (onAction) {
          onAction(actionId);
        }
    }
  };

  // Handle toolbar actions
  const handleToolbarAction = (actionId: string) => {
    console.log('Toolbar action:', actionId);
    handleMenuAction(actionId);
  };

  // Handle status bar actions
  const handleStatusBarAction = (actionId: string) => {
    console.log('Status bar action:', actionId);
    
    switch (actionId) {
      case 'ai-status':
        setCurrentContext('ai');
        break;
      case 'git-branch':
        setCurrentContext('git');
        break;
      default:
        if (onAction) {
          onAction(actionId);
        }
    }
  };

  // Quick action handlers
  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'new-project':
        setHasOpenFiles(true);
        setCurrentContext('file');
        break;
      case 'open-folder':
        setHasOpenFiles(true);
        setCurrentContext('file');
        break;
      case 'ai-assistant':
        setCurrentContext('ai');
        break;
      case 'settings':
        setShowSettings(true);
        break;
    }
  };

  // Responsive design handling
  useEffect(() => {
    const handleResize = () => {
      // Handle responsive layout changes
      const width = window.innerWidth;
      if (width < 768) {
        // Mobile layout adjustments
        console.log('Mobile layout');
      } else if (width < 1024) {
        // Tablet layout adjustments
        console.log('Tablet layout');
      } else {
        // Desktop layout
        console.log('Desktop layout');
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize(); // Initial call

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <ThemeProvider>
      <KeyboardShortcutsProvider>
        <IDEContainer>
          {/* Title Bar */}
          <TitleBar>
            <TitleBarLeft>
              <AppIcon>AI</AppIcon>
              <AppTitle>Modern AI IDE</AppTitle>
            </TitleBarLeft>
            <WindowControls>
              <WindowButton type="minimize" onClick={handleMinimize}>
                -
              </WindowButton>
              <WindowButton type="maximize" onClick={handleMaximize}>
                □
              </WindowButton>
              <WindowButton type="close" onClick={handleClose}>
                ×
              </WindowButton>
            </WindowControls>
          </TitleBar>

          {/* Menu Bar */}
          <MenuBarContainer>
            <MenuSystem 
              items={defaultMenuItems} 
              onAction={handleMenuAction}
            />
          </MenuBarContainer>

          {/* Context Toolbar */}
          <ToolbarContainer>
            <ContextToolbar
              context={currentContext}
              onAction={handleToolbarAction}
            />
          </ToolbarContainer>

          {/* Main Content */}
          <MainContent>
            {hasOpenFiles ? (
              <LayoutManager
                onContextChange={setCurrentContext}
                onAction={handleMenuAction}
              />
            ) : (
              <WelcomeScreen>
                <WelcomeTitle>Welcome to Modern AI IDE</WelcomeTitle>
                <WelcomeSubtitle>
                  A next-generation development environment powered by AI, 
                  featuring modern design, intelligent assistance, and 
                  customizable workflows tailored for modern development.
                </WelcomeSubtitle>
                
                <QuickActions>
                  <QuickActionCard onClick={() => handleQuickAction('new-project')}>
                    <div className="icon">NEW</div>
                    <div className="title">New Project</div>
                    <div className="description">
                      Create a new project with AI-powered templates
                    </div>
                  </QuickActionCard>
                  
                  <QuickActionCard onClick={() => handleQuickAction('open-folder')}>
                    <div className="icon">OPEN</div>
                    <div className="title">Open Folder</div>
                    <div className="description">
                      Open an existing project or folder
                    </div>
                  </QuickActionCard>
                  
                  <QuickActionCard onClick={() => handleQuickAction('ai-assistant')}>
                    <div className="icon">AI</div>
                    <div className="title">AI Assistant</div>
                    <div className="description">
                      Start coding with AI-powered assistance
                    </div>
                  </QuickActionCard>
                  
                  <QuickActionCard onClick={() => handleQuickAction('settings')}>
                    <div className="icon">SET</div>
                    <div className="title">Settings</div>
                    <div className="description">
                      Customize your IDE experience
                    </div>
                  </QuickActionCard>
                </QuickActions>
              </WelcomeScreen>
            )}
          </MainContent>

          {/* Status Bar */}
          <StatusBarContainer>
            <SmartStatusBar onItemClick={handleStatusBarAction} />
          </StatusBarContainer>

          {/* Settings Panel */}
          <SettingsPanel visible={showSettings}>
            <SettingsHeader>
              <SettingsTitle>Settings</SettingsTitle>
              <CloseButton onClick={() => setShowSettings(false)}>
                ×
              </CloseButton>
            </SettingsHeader>
            <SettingsContent>
              <SettingsSection>
                <SectionTitle>Theme</SectionTitle>
                <ThemeSelector />
              </SettingsSection>
              
              <SettingsSection>
                <SectionTitle>Keyboard Shortcuts</SectionTitle>
                <ShortcutDisplay />
              </SettingsSection>
            </SettingsContent>
          </SettingsPanel>
        </IDEContainer>
      </KeyboardShortcutsProvider>
    </ThemeProvider>
  );
};

export default ModernIDE;