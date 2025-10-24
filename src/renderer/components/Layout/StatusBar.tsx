import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useGit } from '../../contexts/GitContext';
import styled from 'styled-components';
import {
  FiGitBranch,
  FiAlertCircle,
  FiCheckCircle,
  FiInfo,
  FiSettings,
  FiWifi,
  FiWifiOff
} from 'react-icons/fi';

const StatusBarContainer = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 24px;
  background: ${props => props.theme.colors.primary};
  color: ${props => props.theme.colors.surface};
  font-size: 12px;
  padding: 0 8px;
`;

const StatusSection = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const StatusItem = styled.button<{ theme: any; clickable?: boolean }>`
  display: flex;
  align-items: center;
  gap: 4px;
  background: none;
  border: none;
  color: inherit;
  font-size: 12px;
  cursor: ${props => props.clickable ? 'pointer' : 'default'};
  padding: 2px 6px;
  border-radius: 3px;
  transition: background-color 0.2s;
  
  &:hover {
    background: ${props => props.clickable ? 'rgba(255, 255, 255, 0.1)' : 'transparent'};
  }
`;

const StatusBadge = styled.span<{ variant: 'error' | 'warning' | 'info' | 'success' }>`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 11px;
  font-weight: 500;
  background: ${props => {
    switch (props.variant) {
      case 'error': return '#dc3545';
      case 'warning': return '#ffc107';
      case 'info': return '#17a2b8';
      case 'success': return '#28a745';
      default: return 'transparent';
    }
  }};
  color: ${props => props.variant === 'warning' ? '#000' : '#fff'};
`;

const Separator = styled.div<{ theme: any }>`
  width: 1px;
  height: 16px;
  background: rgba(255, 255, 255, 0.2);
`;

export const StatusBar: React.FC = () => {
  const { theme } = useTheme();
  const { workspace, activeFile } = useWorkspace();
  const { currentBranch, status } = useGit();

  const [isOnline, setIsOnline] = React.useState(navigator.onLine);

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const getFileInfo = () => {
    if (!activeFile) return null;
    
    const extension = activeFile.name.split('.').pop()?.toUpperCase() || 'TXT';
    return `${extension} • UTF-8 • LF`;
  };

  const getGitInfo = () => {
    if (!workspace || !currentBranch) return null;
    
    const changes = status ? status.files.length : 0;
    return { branch: currentBranch, changes };
  };

  const handleBranchClick = () => {
    // Open branch selector
    console.log('Open branch selector');
  };

  const handleProblemsClick = () => {
    // Open problems panel
    console.log('Open problems panel');
  };

  const handleSettingsClick = () => {
    // Open settings
    console.log('Open settings');
  };

  const gitInfo = getGitInfo();
  const fileInfo = getFileInfo();

  return (
    <StatusBarContainer theme={theme}>
      <StatusSection>
        {/* Git Branch */}
        {gitInfo && (
          <StatusItem
            theme={theme}
            clickable
            onClick={handleBranchClick}
            title="Switch branch"
          >
            <FiGitBranch size={12} />
            {gitInfo.branch}
            {gitInfo.changes > 0 && ` (${gitInfo.changes})`}
          </StatusItem>
        )}

        {/* Problems */}
        <StatusItem
          theme={theme}
          clickable
          onClick={handleProblemsClick}
          title="Show problems"
        >
          <StatusBadge variant="error">
            <FiAlertCircle size={10} />
            0
          </StatusBadge>
          <StatusBadge variant="warning">
            <FiAlertCircle size={10} />
            0
          </StatusBadge>
        </StatusItem>

        {/* Workspace Info */}
        {workspace && (
          <>
            <Separator theme={theme} />
            <StatusItem theme={theme}>
              {workspace.name}
            </StatusItem>
          </>
        )}
      </StatusSection>

      <StatusSection>
        {/* File Info */}
        {fileInfo && (
          <>
            <StatusItem theme={theme}>
              {fileInfo}
            </StatusItem>
            <Separator theme={theme} />
          </>
        )}

        {/* Cursor Position */}
        {activeFile && (
          <>
            <StatusItem theme={theme} title="Go to line">
              Ln 1, Col 1
            </StatusItem>
            <Separator theme={theme} />
          </>
        )}

        {/* Connection Status */}
        <StatusItem theme={theme} title={isOnline ? 'Online' : 'Offline'}>
          {isOnline ? <FiWifi size={12} /> : <FiWifiOff size={12} />}
        </StatusItem>

        {/* Settings */}
        <StatusItem
          theme={theme}
          clickable
          onClick={handleSettingsClick}
          title="Settings"
        >
          <FiSettings size={12} />
        </StatusItem>
      </StatusSection>
    </StatusBarContainer>
  );
};

export default StatusBar;