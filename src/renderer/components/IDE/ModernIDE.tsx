import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { SimpleMonacoEditor } from '../Editor/SimpleMonacoEditor';

import { MenuSystem, defaultMenuItems } from '../Menu/MenuSystem';
import { ContextToolbar } from '../Toolbar/ContextToolbar';
import { SmartStatusBar } from '../StatusBar/SmartStatusBar';
import { ThemeProvider, ThemeSelector } from '../Theme/ThemeProvider';
import { KeyboardShortcutsProvider, ShortcutDisplay } from '../Shortcuts/KeyboardShortcuts';
import { SimpleAIChat } from '../AIChat/SimpleAIChat';
import { SettingsPanel } from '../Settings/SettingsPanel';
import { ContextMenu } from '../ContextMenu/ContextMenu';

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
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-primary);
  
  svg {
    display: block;
  }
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
  width: 46px;
  height: 32px;
  border: none;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background var(--transition-fast);
  color: var(--text-primary);

  svg {
    display: block;
  }

  &:hover {
    background: ${props => {
    switch (props.type) {
      case 'close': return '#e81123';
      case 'maximize': return 'rgba(255, 255, 255, 0.1)';
      case 'minimize': return 'rgba(255, 255, 255, 0.1)';
      default: return 'rgba(255, 255, 255, 0.1)';
    }
  }};
    color: ${props => props.type === 'close' ? 'white' : 'var(--text-primary)'};
  }
`;

const MenuBarContainer = styled.div`
  flex-shrink: 0;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
  height: 35px;
  display: flex;
  align-items: center;
  -webkit-app-region: no-drag;
  padding: 0;
  font-size: var(--font-size-sm);
  color: var(--text-primary);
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

// VS Code Layout Components
const VSCodeLayout = styled.div`
  display: flex;
  height: 100%;
  width: 100%;
  position: relative;
`;

const ActivityBar = styled.div`
  width: 48px;
  background: var(--surface-secondary);
  border-right: 1px solid var(--border-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--spacing-sm) 0;
  gap: var(--spacing-xs);
`;

const ActivityBarItem = styled.button<{ $active?: boolean }>`
  width: 48px;
  height: 48px;
  border: none;
  background: transparent;
  border-left: ${props => props.$active ? '2px solid var(--color-primary)' : '2px solid transparent'};
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--transition-fast);
  color: ${props => props.$active ? 'var(--text-primary)' : 'var(--text-secondary)'};
  position: relative;

  &:hover {
    color: var(--text-primary);
  }

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 2px;
    background: var(--color-primary);
    opacity: ${props => props.$active ? '1' : '0'};
    transition: opacity var(--transition-fast);
  }
`;

const ActivityIcon = styled.span`
  font-size: 20px;
  
  svg {
    display: block;
  }
`;

const Sidebar = styled.div`
  width: 300px;
  background: var(--surface-primary);
  border-right: 1px solid var(--border-primary);
  display: flex;
  flex-direction: column;
`;

const SidebarHeader = styled.div`
  padding: var(--spacing-sm) var(--spacing-md);
  border-bottom: 1px solid var(--border-primary);
  background: var(--surface-secondary);
`;

const SidebarTitle = styled.h3`
  margin: 0;
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const SidebarContent = styled.div`
  flex: 1;
  overflow-y: auto;
`;

const FileExplorer = styled.div`
  padding: var(--spacing-sm);
`;

const ExplorerSection = styled.div`
  margin-bottom: var(--spacing-md);
`;

const ExplorerSectionHeader = styled.div`
  padding: var(--spacing-xs) 0;
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const FileTree = styled.div`
  margin-top: var(--spacing-xs);
`;

const FileItem = styled.div`
  padding: var(--spacing-xs) var(--spacing-sm);
  cursor: pointer;
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  color: var(--text-primary);
  transition: background var(--transition-fast);

  &:hover {
    background: var(--surface-secondary);
  }
`;

const GitPanel = styled.div`
  height: 100%;
`;

const DebugPanel = styled.div`
  height: 100%;
`;

const AIPanel = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const TerminalPanel = styled.div`
  height: 100%;
`;

const RightSidebar = styled.div<{ $visible: boolean }>`
  width: ${props => props.$visible ? '350px' : '0'};
  height: 100%;
  background: var(--bg-primary);
  border-left: ${props => props.$visible ? '1px solid var(--border-primary)' : 'none'};
  transition: width 0.2s ease;
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

const EditorArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  background: var(--surface-primary);
`;

const EditorContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const TabBar = styled.div`
  display: flex;
  background: var(--surface-secondary);
  border-bottom: 1px solid var(--border-primary);
  min-height: 35px;
`;

const Tab = styled.div<{ $active?: boolean }>`
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: 0 var(--spacing-md);
  background: ${props => props.$active ? 'var(--bg-primary)' : 'transparent'};
  border-right: 1px solid var(--border-primary);
  border-top: ${props => props.$active ? '2px solid var(--color-primary)' : '2px solid transparent'};
  cursor: pointer;
  font-size: var(--font-size-sm);
  color: ${props => props.$active ? 'var(--text-primary)' : 'var(--text-secondary)'};
  min-width: 120px;
  height: 35px;

  &:hover {
    background: ${props => props.$active ? 'var(--bg-primary)' : 'var(--bg-elevated)'};
    color: var(--text-primary);
  }
`;

const TabIcon = styled.span`
  font-size: 14px;
`;

const TabLabel = styled.span`
  flex: 1;
`;

const TabClose = styled.span`
  opacity: 0.6;
  font-size: 16px;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 3px;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &:hover {
    opacity: 1;
    background: rgba(255, 255, 255, 0.1);
  }
`;

const EditorContent = styled.div`
  flex: 1;
`;

const WelcomeEditor = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: var(--spacing-xl);
`;

const WelcomeContent = styled.div`
  max-width: 600px;
  width: 100%;
`;

const WelcomeActions = styled.div`
  margin: var(--spacing-xl) 0;
`;

const WelcomeActionItem = styled.div`
  padding: var(--spacing-sm) var(--spacing-md);
  margin-bottom: var(--spacing-xs);
  cursor: pointer;
  border-radius: 0;
  font-size: var(--font-size-sm);
  color: var(--color-primary);
  transition: background var(--transition-fast);

  &:hover {
    background: rgba(255, 255, 255, 0.05);
  }
`;

const RecentSection = styled.div`
  margin-top: var(--spacing-xl);
`;

const RecentTitle = styled.h3`
  margin: 0 0 var(--spacing-md) 0;
  font-size: var(--font-size-md);
  font-weight: 600;
  color: var(--text-primary);
`;

const RecentItem = styled.div`
  padding: var(--spacing-sm) 0;
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
`;

export const ModernIDE: React.FC<ModernIDEProps> = ({ onAction }) => {
  const [currentContext, setCurrentContext] = useState<'file' | 'editor' | 'debug' | 'git' | 'ai' | 'terminal'>('file');
  const [showSettings, setShowSettings] = useState(false);
  const [hasOpenFiles, setHasOpenFiles] = useState(false);
  const [showAIChat, setShowAIChat] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; items: any[] } | null>(null);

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

  // Handle context menu
  const handleContextMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    
    const contextMenuItems = [
      { id: 'cut', label: 'Cut', shortcut: 'Ctrl+X' },
      { id: 'copy', label: 'Copy', shortcut: 'Ctrl+C' },
      { id: 'paste', label: 'Paste', shortcut: 'Ctrl+V' },
      { separator: true },
      { id: 'find', label: 'Find', shortcut: 'Ctrl+F' },
      { id: 'replace', label: 'Replace', shortcut: 'Ctrl+H' },
      { separator: true },
      { id: 'ai-explain', label: 'AI: Explain Code', icon: '🤖' },
      { id: 'ai-refactor', label: 'AI: Refactor', icon: '🤖' },
      { id: 'ai-review', label: 'AI: Code Review', icon: '🤖' },
    ];

    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      items: contextMenuItems
    });
  };

  // Handle menu actions
  const handleMenuAction = (actionId: string) => {
    console.log('Menu action:', actionId);

    switch (actionId) {
      // File menu
      case 'new-file':
        setHasOpenFiles(true);
        setCurrentContext('editor');
        break;
      case 'new-folder':
        console.log('Create new folder');
        break;
      case 'open':
      case 'open-file':
        setHasOpenFiles(true);
        setCurrentContext('editor');
        break;
      case 'save':
        console.log('Save file');
        break;
      case 'save-as':
        console.log('Save file as');
        break;
      case 'save-all':
        console.log('Save all files');
        break;
      case 'close':
        console.log('Close editor');
        break;
      case 'close-folder':
        setHasOpenFiles(false);
        break;
      case 'preferences':
        setShowSettings(true);
        break;
      case 'exit':
        if (window.electronAPI) {
          window.electronAPI.close();
        }
        break;

      // Edit menu
      case 'undo':
        console.log('Undo');
        break;
      case 'redo':
        console.log('Redo');
        break;
      case 'cut':
        console.log('Cut');
        break;
      case 'copy':
        console.log('Copy');
        break;
      case 'paste':
        console.log('Paste');
        break;
      case 'find':
        console.log('Find');
        break;
      case 'replace':
        console.log('Replace');
        break;
      case 'find-in-files':
        console.log('Find in files');
        break;

      // View menu
      case 'command-palette':
        console.log('Open command palette');
        break;
      case 'explorer':
        setCurrentContext('file');
        break;
      case 'search':
        console.log('Open search');
        break;
      case 'git':
        setCurrentContext('git');
        break;
      case 'debug':
        setCurrentContext('debug');
        break;
      case 'extensions':
        console.log('Open extensions');
        break;
      case 'terminal':
        setCurrentContext('terminal');
        break;
      case 'output':
        console.log('Open output');
        break;
      case 'problems':
        console.log('Open problems');
        break;
      case 'toggle-sidebar':
        console.log('Toggle sidebar');
        break;
      case 'toggle-panel':
        console.log('Toggle panel');
        break;
      case 'zen-mode':
        console.log('Toggle zen mode');
        break;

      // AI menu
      case 'ai-chat':
        setShowAIChat(true);
        break;
      case 'ai-explain':
        setShowAIChat(true);
        console.log('AI Explain Code');
        break;
      case 'ai-refactor':
        setShowAIChat(true);
        console.log('AI Refactor');
        break;
      case 'ai-generate':
        setShowAIChat(true);
        console.log('AI Generate Code');
        break;
      case 'ai-review':
        setShowAIChat(true);
        console.log('AI Code Review');
        break;
      case 'ai-optimize':
        setShowAIChat(true);
        console.log('AI Optimize Code');
        break;
      case 'ai-test':
        setShowAIChat(true);
        console.log('AI Generate Tests');
        break;
      case 'ai-settings':
        setShowSettings(true);
        console.log('AI Settings');
        break;

      // Run menu
      case 'run':
        console.log('Run');
        break;
      case 'run-without-debug':
        console.log('Run without debugging');
        break;
      case 'stop':
        console.log('Stop');
        break;
      case 'restart':
        console.log('Restart');
        break;
      case 'toggle-breakpoint':
        console.log('Toggle breakpoint');
        break;

      // Help menu
      case 'welcome':
        setHasOpenFiles(false);
        break;
      case 'docs':
        console.log('Open documentation');
        break;
      case 'shortcuts':
        console.log('Open keyboard shortcuts');
        break;
      case 'check-updates':
        console.log('Check for updates');
        break;
      case 'about':
        console.log('About R-Code');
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
              <AppIcon>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M2 2h5v5H2V2zm7 0h5v5H9V2zM2 9h5v5H2V9zm7 0h5v5H9V9z" />
                  <text x="8" y="11" fontSize="10" fontWeight="bold" textAnchor="middle" fill="currentColor">R</text>
                </svg>
              </AppIcon>
              <AppTitle>R-Code</AppTitle>
            </TitleBarLeft>
            <WindowControls>
              <WindowButton type="minimize" onClick={handleMinimize}>
                <svg width="10" height="10" viewBox="0 0 10 10">
                  <rect x="0" y="4" width="10" height="1" fill="currentColor" />
                </svg>
              </WindowButton>
              <WindowButton type="maximize" onClick={handleMaximize}>
                <svg width="10" height="10" viewBox="0 0 10 10">
                  <rect x="0" y="0" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1" />
                </svg>
              </WindowButton>
              <WindowButton type="close" onClick={handleClose}>
                <svg width="10" height="10" viewBox="0 0 10 10">
                  <path d="M0 0L10 10M10 0L0 10" stroke="currentColor" strokeWidth="1" />
                </svg>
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

          {/* Main Content */}
          <MainContent>
            <VSCodeLayout>
              {/* Activity Bar */}
              <ActivityBar>
                <ActivityBarItem $active={currentContext === 'file'} onClick={() => setCurrentContext('file')} title="Explorer">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 3h7l2 2h9v14H3V3z"/>
                  </svg>
                </ActivityBarItem>
                <ActivityBarItem $active={currentContext === 'git'} onClick={() => setCurrentContext('git')} title="Source Control">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="18" cy="18" r="3"/>
                    <circle cx="6" cy="6" r="3"/>
                    <path d="M13 6h3a2 2 0 0 1 2 2v7"/>
                    <line x1="6" y1="9" x2="6" y2="21"/>
                  </svg>
                </ActivityBarItem>
                <ActivityBarItem $active={currentContext === 'debug'} onClick={() => setCurrentContext('debug')} title="Run and Debug">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="5 3 19 12 5 21 5 3"/>
                  </svg>
                </ActivityBarItem>
                <ActivityBarItem $active={showAIChat} onClick={() => setShowAIChat(!showAIChat)} title="AI Assistant">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <circle cx="12" cy="12" r="3"/>
                    <line x1="12" y1="2" x2="12" y2="6"/>
                    <line x1="12" y1="18" x2="12" y2="22"/>
                    <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/>
                    <line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/>
                    <line x1="2" y1="12" x2="6" y2="12"/>
                    <line x1="18" y1="12" x2="22" y2="12"/>
                    <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/>
                    <line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/>
                  </svg>
                </ActivityBarItem>
                <ActivityBarItem $active={currentContext === 'terminal'} onClick={() => setCurrentContext('terminal')} title="Terminal">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="4 17 10 11 4 5"/>
                    <line x1="12" y1="19" x2="20" y2="19"/>
                  </svg>
                </ActivityBarItem>
              </ActivityBar>

              {/* Sidebar */}
              <Sidebar>
                <SidebarHeader>
                  <SidebarTitle>
                    {currentContext === 'file' && 'EXPLORER'}
                    {currentContext === 'git' && 'SOURCE CONTROL'}
                    {currentContext === 'debug' && 'RUN AND DEBUG'}
                    {currentContext === 'terminal' && 'TERMINAL'}
                  </SidebarTitle>
                </SidebarHeader>
                <SidebarContent>
                  {currentContext === 'file' && (
                    <FileExplorer>
                      <div style={{ 
                        padding: '32px 16px', 
                        textAlign: 'center',
                        color: 'var(--text-secondary)',
                        fontSize: '13px'
                      }}>
                        <div style={{ marginBottom: '16px', opacity: 0.5 }}>
                          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M3 3h8l2 2h8v14H3V3z"/>
                          </svg>
                        </div>
                        <div style={{ fontWeight: 500, marginBottom: '8px', color: 'var(--text-primary)' }}>
                          No Folder Opened
                        </div>
                        <div style={{ fontSize: '12px', marginBottom: '16px' }}>
                          You have not yet opened a folder.
                        </div>
                        <button
                          onClick={() => handleMenuAction('open')}
                          style={{
                            padding: '8px 16px',
                            background: 'var(--color-primary)',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: 500
                          }}
                        >
                          Open Folder
                        </button>
                      </div>
                    </FileExplorer>
                  )}
                  {currentContext === 'git' && (
                    <GitPanel>
                      <div style={{ padding: '16px', color: 'var(--text-secondary)' }}>
                        No source control providers registered.
                      </div>
                    </GitPanel>
                  )}
                  {currentContext === 'debug' && (
                    <DebugPanel>
                      <div style={{ padding: '16px', color: 'var(--text-secondary)' }}>
                        To customize Run and Debug create a launch.json file.
                      </div>
                    </DebugPanel>
                  )}
                  {currentContext === 'terminal' && (
                    <TerminalPanel>
                      <div style={{ padding: '16px', color: 'var(--text-secondary)' }}>
                        Terminal panel - click to open terminal.
                      </div>
                    </TerminalPanel>
                  )}
                </SidebarContent>
              </Sidebar>

              {/* Editor Area */}
              <EditorArea onContextMenu={handleContextMenu}>
                {hasOpenFiles ? (
                  <EditorContainer>
                    <TabBar>
                      <Tab $active>
                        <TabLabel>Untitled-1</TabLabel>
                        <TabClose onClick={() => setHasOpenFiles(false)}>×</TabClose>
                      </Tab>
                    </TabBar>
                    <EditorContent>
                      <SimpleMonacoEditor />
                    </EditorContent>
                  </EditorContainer>
                ) : (
                  <WelcomeEditor>
                    <WelcomeContent>
                      <WelcomeTitle>Welcome</WelcomeTitle>
                      <WelcomeActions>
                        <WelcomeActionItem onClick={() => handleQuickAction('new-project')}>
                          New file
                        </WelcomeActionItem>
                        <WelcomeActionItem onClick={() => handleQuickAction('open-folder')}>
                          Open folder
                        </WelcomeActionItem>
                        <WelcomeActionItem onClick={() => handleQuickAction('ai-assistant')}>
                          Start with AI
                        </WelcomeActionItem>
                      </WelcomeActions>

                      <RecentSection>
                        <RecentTitle>Recent</RecentTitle>
                        <RecentItem>No recent folders</RecentItem>
                      </RecentSection>
                    </WelcomeContent>
                  </WelcomeEditor>
                )}
              </EditorArea>

              {/* Right Sidebar - AI Chat */}
              <RightSidebar $visible={showAIChat}>
                <SimpleAIChat
                  onSendMessage={async (message) => {
                    // TODO: Implement AI API call
                    console.log('Sending message:', message);
                    return 'AI response will be implemented here. Connect your AI API to get started.';
                  }}
                />
              </RightSidebar>
            </VSCodeLayout>
          </MainContent>

          {/* Status Bar */}
          <StatusBarContainer>
            <SmartStatusBar onItemClick={handleStatusBarAction} />
          </StatusBarContainer>

          {/* Settings Panel */}
          <SettingsPanel visible={showSettings} onClose={() => setShowSettings(false)} />

          {/* Context Menu */}
          {contextMenu && (
            <ContextMenu
              items={contextMenu.items}
              position={{ x: contextMenu.x, y: contextMenu.y }}
              onClose={() => setContextMenu(null)}
              onItemClick={handleMenuAction}
            />
          )}
        </IDEContainer>
      </KeyboardShortcutsProvider>
    </ThemeProvider>
  );
};

export default ModernIDE;
