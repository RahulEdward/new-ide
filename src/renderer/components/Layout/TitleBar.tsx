import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import styled from 'styled-components';

const TitleBarContainer = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  height: 32px;
  background: ${props => props.theme.colors.surface};
  border-bottom: 1px solid ${props => props.theme.colors.border};
  -webkit-app-region: drag;
  user-select: none;
`;

const TitleBarContent = styled.div`
  display: flex;
  align-items: center;
  flex: 1;
  height: 100%;
`;

const AppIcon = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin-left: 8px;
  font-size: 16px;
  font-weight: bold;
  color: ${props => props.theme.colors.primary};
`;

const AppTitle = styled.div<{ theme: any }>`
  margin-left: 8px;
  font-size: 13px;
  font-weight: 500;
  color: ${props => props.theme.colors.text};
`;

const WindowControls = styled.div`
  display: flex;
  height: 100%;
  -webkit-app-region: no-drag;
`;

const WindowControl = styled.button<{ theme: any; variant?: 'close' }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 100%;
  background: none;
  border: none;
  cursor: pointer;
  color: ${props => props.theme.colors.textSecondary};
  transition: all 0.2s;
  
  &:hover {
    background: ${props => 
      props.variant === 'close' 
        ? '#e81123' 
        : props.theme.colors.hover
    };
    color: ${props => 
      props.variant === 'close' 
        ? '#ffffff' 
        : props.theme.colors.text
    };
  }
  
  &:active {
    background: ${props => 
      props.variant === 'close' 
        ? '#c50e1f' 
        : props.theme.colors.active
    };
  }
`;

export const TitleBar: React.FC = () => {
  const { theme } = useTheme();

  const handleMinimize = () => {
    window.electronAPI?.window?.minimize();
  };

  const handleMaximize = () => {
    window.electronAPI?.window?.maximize();
  };

  const handleClose = () => {
    window.electronAPI?.window?.close();
  };

  return (
    <TitleBarContainer theme={theme}>
      <TitleBarContent>
        <AppIcon theme={theme}>
          IDE
        </AppIcon>
        <AppTitle theme={theme}>
          New IDE
        </AppTitle>
      </TitleBarContent>
      
      <WindowControls>
        <WindowControl
          theme={theme}
          onClick={handleMinimize}
          title="Minimize"
        >
          −
        </WindowControl>
        
        <WindowControl
          theme={theme}
          onClick={handleMaximize}
          title="Maximize"
        >
          □
        </WindowControl>
        
        <WindowControl
          theme={theme}
          variant="close"
          onClick={handleClose}
          title="Close"
        >
          ×
        </WindowControl>
      </WindowControls>
    </TitleBarContainer>
  );
};

export default TitleBar;