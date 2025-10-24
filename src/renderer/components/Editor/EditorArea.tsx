import React, { useEffect, useRef } from 'react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useTheme } from '../../contexts/ThemeContext';
import MonacoEditor from './MonacoEditor';
import EditorTabs from './EditorTabs';
import styled from 'styled-components';

const EditorContainer = styled.div<{ theme: any }>`
  display: flex;
  flex-direction: column;
  height: 100%;
  background: ${props => props.theme.colors.background};
`;

const EditorContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const WelcomeScreen = styled.div<{ theme: any }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 40px;
  text-align: center;
  background: ${props => props.theme.colors.background};
`;

const WelcomeTitle = styled.h1<{ theme: any }>`
  font-size: 24px;
  font-weight: 300;
  color: ${props => props.theme.colors.text};
  margin-bottom: 16px;
`;

const WelcomeSubtitle = styled.p<{ theme: any }>`
  font-size: 14px;
  color: ${props => props.theme.colors.textSecondary};
  margin-bottom: 32px;
  max-width: 400px;
  line-height: 1.5;
`;

const WelcomeActions = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 300px;
`;

const WelcomeAction = styled.button<{ theme: any }>`
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 6px;
  color: ${props => props.theme.colors.text};
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    border-color: ${props => props.theme.colors.primary};
  }
  
  .action-icon {
    margin-right: 12px;
    color: ${props => props.theme.colors.primary};
    font-size: 16px;
    width: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
`;

const RecentFiles = styled.div<{ theme: any }>`
  margin-top: 32px;
  width: 100%;
  max-width: 400px;
`;

const RecentFilesTitle = styled.h3<{ theme: any }>`
  font-size: 16px;
  font-weight: 500;
  color: ${props => props.theme.colors.text};
  margin-bottom: 12px;
`;

const RecentFileItem = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  padding: 8px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  color: ${props => props.theme.colors.textSecondary};
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    color: ${props => props.theme.colors.text};
  }
  
  .file-icon {
    margin-right: 8px;
    color: ${props => props.theme.colors.primary};
    font-size: 14px;
    width: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
`;

const EditorWrapper = styled.div`
  flex: 1;
  position: relative;
`;

export const EditorArea: React.FC = () => {
  const { theme } = useTheme();
  const { 
    openFiles, 
    activeFile, 
    setActiveFile, 
    closeFile, 
    openFile,
    recentFiles,
    workspace 
  } = useWorkspace();
  const editorRef = useRef<any>(null);

  useEffect(() => {
    // Auto-focus editor when active file changes
    if (activeFile && editorRef.current) {
      editorRef.current.focus();
    }
  }, [activeFile]);

  const handleOpenFolder = () => {
    // This would typically open a folder picker dialog
    console.log('Open folder clicked');
  };

  const handleNewFile = () => {
    // Create a new untitled file
    const newFileName = `Untitled-${Date.now()}.txt`;
    openFile(newFileName, '');
  };

  const handleOpenTerminal = () => {
    // This would open the terminal panel
    console.log('Open terminal clicked');
  };

  const handleCloneRepository = () => {
    // This would open a git clone dialog
    console.log('Clone repository clicked');
  };

  const handleOpenRecentFile = (filePath: string) => {
    openFile(filePath);
  };

  const renderWelcomeScreen = () => (
    <WelcomeScreen theme={theme}>
      <WelcomeTitle theme={theme}>
        Welcome to Modern IDE
      </WelcomeTitle>
      <WelcomeSubtitle theme={theme}>
        Start by opening a folder or creating a new file to begin coding.
        Your workspace will appear here once you have files open.
      </WelcomeSubtitle>
      
      <WelcomeActions>
        <WelcomeAction theme={theme} onClick={handleOpenFolder}>
          <span className="action-icon">FOLDER</span>
          Open Folder
        </WelcomeAction>
        
        <WelcomeAction theme={theme} onClick={handleNewFile}>
          <span className="action-icon">FILE</span>
          New File
        </WelcomeAction>
        
        <WelcomeAction theme={theme} onClick={handleCloneRepository}>
          <span className="action-icon">GIT</span>
          Clone Repository
        </WelcomeAction>
        
        <WelcomeAction theme={theme} onClick={handleOpenTerminal}>
          <span className="action-icon">TERM</span>
          Open Terminal
        </WelcomeAction>
      </WelcomeActions>

      {recentFiles && recentFiles.length > 0 && (
        <RecentFiles theme={theme}>
          <RecentFilesTitle theme={theme}>
            Recent Files
          </RecentFilesTitle>
          {recentFiles.slice(0, 5).map((file, index) => (
            <RecentFileItem
              key={index}
              theme={theme}
              onClick={() => handleOpenRecentFile(file.path)}
            >
              <span className="file-icon">FILE</span>
              <div>
                <div>{file.name}</div>
                <div style={{ 
                  fontSize: '11px', 
                  opacity: 0.7,
                  marginTop: '2px'
                }}>
                  {file.path}
                </div>
              </div>
            </RecentFileItem>
          ))}
        </RecentFiles>
      )}
    </WelcomeScreen>
  );

  const renderEditor = () => (
    <EditorContent>
      <EditorTabs
        files={openFiles}
        activeFile={activeFile}
        onFileSelect={setActiveFile}
        onFileClose={closeFile}
      />
      <EditorWrapper>
        {activeFile && (
          <MonacoEditor
            ref={editorRef}
            file={activeFile}
            theme={theme.name}
          />
        )}
      </EditorWrapper>
    </EditorContent>
  );

  return (
    <EditorContainer theme={theme}>
      {openFiles.length === 0 ? renderWelcomeScreen() : renderEditor()}
    </EditorContainer>
  );
};

export default EditorArea;