import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import SmartTerminal from '../Terminal/SmartTerminal';
import styled from 'styled-components';

const BottomPanelContainer = styled.div<{ theme: any; height: number; isVisible: boolean }>`
  display: ${props => props.isVisible ? 'flex' : 'none'};
  flex-direction: column;
  height: ${props => props.height}px;
  background: ${props => props.theme.colors.surface};
  border-top: 1px solid ${props => props.theme.colors.border};
`;

const PanelHeader = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 32px;
  background: ${props => props.theme.colors.surfaceSecondary};
  border-bottom: 1px solid ${props => props.theme.colors.border};
`;

const PanelTabs = styled.div`
  display: flex;
  align-items: center;
`;

const PanelTab = styled.button<{ isActive: boolean; theme: any }>`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 12px;
  height: 32px;
  background: ${props => props.isActive ? props.theme.colors.surface : 'transparent'};
  border: none;
  border-bottom: ${props => props.isActive ? `2px solid ${props.theme.colors.primary}` : '2px solid transparent'};
  cursor: pointer;
  color: ${props => props.isActive ? props.theme.colors.text : props.theme.colors.textSecondary};
  font-size: 13px;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    color: ${props => props.theme.colors.text};
  }
`;

const PanelActions = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  margin-right: 8px;
`;

const PanelAction = styled.button<{ theme: any }>`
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

const PanelContent = styled.div<{ theme: any }>`
  flex: 1;
  overflow: hidden;
  background: ${props => props.theme.colors.surface};
`;

const EmptyPanel = styled.div<{ theme: any }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: ${props => props.theme.colors.textSecondary};
  font-size: 13px;
`;

const TerminalContainer = styled.div<{ theme: any }>`
  width: 100%;
  height: 100%;
  background: ${props => props.theme.colors.surfaceSecondary};
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 14px;
  padding: 8px;
  overflow: auto;
`;

const ProblemsContainer = styled.div<{ theme: any }>`
  width: 100%;
  height: 100%;
  overflow: auto;
`;

const ProblemItem = styled.div<{ theme: any; severity: 'error' | 'warning' | 'info' }>`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid ${props => props.theme.colors.border};
  font-size: 13px;
  
  &:hover {
    background: ${props => props.theme.colors.hover};
  }
`;

const ProblemIcon = styled.div<{ severity: 'error' | 'warning' | 'info' }>`
  color: ${props => {
    switch (props.severity) {
      case 'error': return '#dc3545';
      case 'warning': return '#ffc107';
      case 'info': return '#17a2b8';
      default: return '#6c757d';
    }
  }};
`;

const ProblemText = styled.div<{ theme: any }>`
  flex: 1;
  color: ${props => props.theme.colors.text};
`;

const ProblemFile = styled.div<{ theme: any }>`
  color: ${props => props.theme.colors.textSecondary};
  font-size: 12px;
`;

type PanelType = 'terminal' | 'problems' | 'output' | 'debug';

interface BottomPanelProps {
  height: number;
  isVisible: boolean;
  onToggle: () => void;
  onResize?: (height: number) => void;
}

export const BottomPanel: React.FC<BottomPanelProps> = ({
  height,
  isVisible,
  onToggle,
  onResize
}) => {
  const { theme } = useTheme();
  const [activePanel, setActivePanel] = useState<PanelType>('terminal');

  const panelTabs = [
    { id: 'terminal' as PanelType, label: 'Terminal' },
    { id: 'problems' as PanelType, label: 'Problems' },
    { id: 'output' as PanelType, label: 'Output' },
    { id: 'debug' as PanelType, label: 'Debug Console' }
  ];

  const handleMaximize = () => {
    // Toggle between normal and maximized height
    const newHeight = height < 400 ? 400 : 200;
    onResize?.(newHeight);
  };

  const handleMinimize = () => {
    onToggle();
  };

  const renderPanelContent = () => {
    switch (activePanel) {
      case 'terminal':
        return <SmartTerminal />;

      case 'problems':
        return (
          <ProblemsContainer theme={theme}>
            <ProblemItem theme={theme} severity="error">
              <ProblemIcon severity="error">
                !
              </ProblemIcon>
              <ProblemText theme={theme}>
                Sample error message
              </ProblemText>
              <ProblemFile theme={theme}>
                file.ts:10:5
              </ProblemFile>
            </ProblemItem>
            
            <ProblemItem theme={theme} severity="warning">
              <ProblemIcon severity="warning">
                !
              </ProblemIcon>
              <ProblemText theme={theme}>
                Sample warning message
              </ProblemText>
              <ProblemFile theme={theme}>
                file.ts:15:10
              </ProblemFile>
            </ProblemItem>
          </ProblemsContainer>
        );

      case 'output':
        return (
          <EmptyPanel theme={theme}>
            <div style={{ fontSize: '24px', marginBottom: '16px', opacity: 0.5 }}>OUTPUT</div>
            <div>Output panel</div>
            <div style={{ fontSize: '12px', marginTop: '8px' }}>
              Build and task output will appear here
            </div>
          </EmptyPanel>
        );

      case 'debug':
        return (
          <EmptyPanel theme={theme}>
            <div style={{ fontSize: '24px', marginBottom: '16px', opacity: 0.5 }}>DEBUG</div>
            <div>Debug Console</div>
            <div style={{ fontSize: '12px', marginTop: '8px' }}>
              Debug output and REPL will appear here
            </div>
          </EmptyPanel>
        );

      default:
        return null;
    }
  };

  if (!isVisible) return null;

  return (
    <BottomPanelContainer theme={theme} height={height} isVisible={isVisible}>
      <PanelHeader theme={theme}>
        <PanelTabs>
          {panelTabs.map(tab => (
            <PanelTab
              key={tab.id}
              isActive={activePanel === tab.id}
              theme={theme}
              onClick={() => setActivePanel(tab.id)}
            >
              {tab.label}
            </PanelTab>
          ))}
        </PanelTabs>
        
        <PanelActions>
          <PanelAction
            theme={theme}
            onClick={handleMaximize}
            title="Maximize Panel"
          >
            ⬜
          </PanelAction>
          
          <PanelAction
            theme={theme}
            onClick={handleMinimize}
            title="Close Panel"
          >
            ×
          </PanelAction>
        </PanelActions>
      </PanelHeader>
      
      <PanelContent theme={theme}>
        {renderPanelContent()}
      </PanelContent>
    </BottomPanelContainer>
  );
};

export default BottomPanel;