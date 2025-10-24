import React, { useState, useRef, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useTerminal } from '../../contexts/TerminalContext';
import styled from 'styled-components';

const TerminalContainer = styled.div<{ theme: any }>`
  display: flex;
  flex-direction: column;
  height: 100%;
  background: ${props => props.theme.colors.surfaceSecondary};
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
`;

const TerminalHeader = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 36px;
  background: ${props => props.theme.colors.surface};
  border-bottom: 1px solid ${props => props.theme.colors.border};
  padding: 0 8px;
`;

const TerminalTabs = styled.div`
  display: flex;
  align-items: center;
  gap: 2px;
  flex: 1;
  overflow-x: auto;
`;

const TerminalTab = styled.button<{ isActive: boolean; theme: any }>`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: ${props => props.isActive ? props.theme.colors.surfaceSecondary : 'transparent'};
  border: none;
  border-radius: 4px 4px 0 0;
  cursor: pointer;
  color: ${props => props.isActive ? props.theme.colors.text : props.theme.colors.textSecondary};
  font-size: 12px;
  min-width: 120px;
  max-width: 200px;
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    color: ${props => props.theme.colors.text};
  }
`;

const TabTitle = styled.span`
  flex: 1;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const TabClose = styled.button<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  background: none;
  border: none;
  border-radius: 2px;
  cursor: pointer;
  color: ${props => props.theme.colors.textSecondary};
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    color: ${props => props.theme.colors.text};
  }
`;

const TerminalActions = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const TerminalAction = styled.button<{ theme: any; variant?: 'primary' }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: ${props => props.variant === 'primary' ? props.theme.colors.primary : 'none'};
  border: none;
  border-radius: 4px;
  cursor: pointer;
  color: ${props => props.variant === 'primary' ? props.theme.colors.surface : props.theme.colors.textSecondary};
  
  &:hover {
    background: ${props => props.variant === 'primary' ? props.theme.colors.primary + 'dd' : props.theme.colors.hover};
    color: ${props => props.variant === 'primary' ? props.theme.colors.surface : props.theme.colors.text};
  }
`;

const TerminalContent = styled.div<{ theme: any }>`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const TerminalOutput = styled.div<{ theme: any }>`
  flex: 1;
  padding: 12px;
  overflow-y: auto;
  background: ${props => props.theme.colors.surfaceSecondary};
  color: ${props => props.theme.colors.text};
  font-size: 14px;
  line-height: 1.4;
  white-space: pre-wrap;
  word-wrap: break-word;
`;

const TerminalInputContainer = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background: ${props => props.theme.colors.surfaceSecondary};
  border-top: 1px solid ${props => props.theme.colors.border};
`;

const TerminalPrompt = styled.span<{ theme: any }>`
  color: ${props => props.theme.colors.primary};
  margin-right: 8px;
  font-weight: 500;
`;

const TerminalInput = styled.input<{ theme: any }>`
  flex: 1;
  background: none;
  border: none;
  outline: none;
  color: ${props => props.theme.colors.text};
  font-family: inherit;
  font-size: 14px;
  
  &::placeholder {
    color: ${props => props.theme.colors.textSecondary};
  }
`;

const AIAssistantPanel = styled.div<{ theme: any; isVisible: boolean }>`
  display: ${props => props.isVisible ? 'flex' : 'none'};
  flex-direction: column;
  width: 300px;
  background: ${props => props.theme.colors.surface};
  border-left: 1px solid ${props => props.theme.colors.border};
`;

const AIHeader = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: ${props => props.theme.colors.surfaceSecondary};
  border-bottom: 1px solid ${props => props.theme.colors.border};
  font-size: 12px;
  font-weight: 500;
  color: ${props => props.theme.colors.text};
`;

const AIContent = styled.div<{ theme: any }>`
  flex: 1;
  padding: 12px;
  overflow-y: auto;
  font-size: 13px;
  line-height: 1.4;
  color: ${props => props.theme.colors.text};
`;

const AISuggestion = styled.div<{ theme: any }>`
  padding: 8px 12px;
  margin-bottom: 8px;
  background: ${props => props.theme.colors.surfaceSecondary};
  border-radius: 6px;
  border-left: 3px solid ${props => props.theme.colors.primary};
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => props.theme.colors.hover};
  }
`;

const EmptyTerminal = styled.div<{ theme: any }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
  color: ${props => props.theme.colors.textSecondary};
`;

const EmptyIcon = styled.div<{ theme: any }>`
  margin-bottom: 16px;
  opacity: 0.5;
`;

const EmptyTitle = styled.div<{ theme: any }>`
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 8px;
  color: ${props => props.theme.colors.text};
`;

const EmptyText = styled.div<{ theme: any }>`
  font-size: 14px;
  line-height: 1.5;
  max-width: 300px;
`;

const QuickActions = styled.div<{ theme: any }>`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
`;

const QuickAction = styled.button<{ theme: any }>`
  padding: 6px 12px;
  background: ${props => props.theme.colors.primary};
  color: ${props => props.theme.colors.surface};
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => props.theme.colors.primary + 'dd'};
  }
`;

interface Terminal {
  id: string;
  title: string;
  output: string;
  isRunning: boolean;
  currentDirectory: string;
}

export const SmartTerminal: React.FC = () => {
  const { theme } = useTheme();
  const { terminals, activeTerminal, createTerminal, closeTerminal, setActiveTerminal } = useTerminal();
  const [inputValue, setInputValue] = useState('');
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const mockTerminals: Terminal[] = [
    {
      id: '1',
      title: 'PowerShell',
      output: 'Windows PowerShell\nCopyright (C) Microsoft Corporation. All rights reserved.\n\nPS C:\\Users\\User\\Projects\\new-ide-pm> ',
      isRunning: false,
      currentDirectory: 'C:\\Users\\User\\Projects\\new-ide-pm'
    }
  ];

  const [localTerminals, setLocalTerminals] = useState<Terminal[]>(mockTerminals);
  const [activeTerminalId, setActiveTerminalId] = useState('1');

  const aiSuggestions = [
    "Run 'npm install' to install dependencies",
    "Use 'git status' to check repository status",
    "Try 'npm run dev' to start development server",
    "Run 'npm test' to execute tests"
  ];

  const quickActions = [
    { label: 'New Terminal', action: () => handleNewTerminal() },
    { label: 'Clear', action: () => handleClear() },
    { label: 'Split Terminal', action: () => handleSplitTerminal() }
  ];

  const handleNewTerminal = () => {
    const newTerminal: Terminal = {
      id: Date.now().toString(),
      title: `Terminal ${localTerminals.length + 1}`,
      output: 'Windows PowerShell\nCopyright (C) Microsoft Corporation. All rights reserved.\n\nPS C:\\Users\\User\\Projects\\new-ide-pm> ',
      isRunning: false,
      currentDirectory: 'C:\\Users\\User\\Projects\\new-ide-pm'
    };
    setLocalTerminals(prev => [...prev, newTerminal]);
    setActiveTerminalId(newTerminal.id);
  };

  const handleCloseTerminal = (terminalId: string) => {
    setLocalTerminals(prev => prev.filter(t => t.id !== terminalId));
    if (activeTerminalId === terminalId && localTerminals.length > 1) {
      const remainingTerminals = localTerminals.filter(t => t.id !== terminalId);
      setActiveTerminalId(remainingTerminals[0]?.id || '');
    }
  };

  const handleExecuteCommand = () => {
    if (!inputValue.trim()) return;

    const activeTerminal = localTerminals.find(t => t.id === activeTerminalId);
    if (!activeTerminal) return;

    // Add to command history
    setCommandHistory(prev => [...prev, inputValue]);
    setHistoryIndex(-1);

    // Simulate command execution
    const newOutput = activeTerminal.output + inputValue + '\n';
    
    // Mock command responses
    let commandResponse = '';
    const command = inputValue.toLowerCase().trim();
    
    if (command === 'help') {
      commandResponse = 'Available commands:\n  help - Show this help\n  clear - Clear terminal\n  ls - List files\n  pwd - Show current directory\n  echo <text> - Echo text\n';
    } else if (command === 'clear') {
      setLocalTerminals(prev => prev.map(t => 
        t.id === activeTerminalId 
          ? { ...t, output: 'PS C:\\Users\\User\\Projects\\new-ide-pm> ' }
          : t
      ));
      setInputValue('');
      return;
    } else if (command === 'ls' || command === 'dir') {
      commandResponse = 'Directory: C:\\Users\\User\\Projects\\new-ide-pm\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\nd-----        12/20/2024   2:30 PM                node_modules\nd-----        12/20/2024   2:25 PM                src\n-a----        12/20/2024   2:20 PM           1234 package.json\n-a----        12/20/2024   2:20 PM            567 tsconfig.json\n';
    } else if (command === 'pwd') {
      commandResponse = 'C:\\Users\\User\\Projects\\new-ide-pm\n';
    } else if (command.startsWith('echo ')) {
      commandResponse = command.substring(5) + '\n';
    } else if (command === 'npm install') {
      commandResponse = 'Installing dependencies...\n✓ Dependencies installed successfully\n';
    } else if (command === 'git status') {
      commandResponse = 'On branch main\nYour branch is up to date with \'origin/main\'.\n\nChanges not staged for commit:\n  modified:   src/renderer/App.tsx\n\nno changes added to commit\n';
    } else {
      commandResponse = `'${inputValue}' is not recognized as an internal or external command,\noperable program or batch file.\n`;
    }

    setLocalTerminals(prev => prev.map(t => 
      t.id === activeTerminalId 
        ? { ...t, output: newOutput + commandResponse + 'PS C:\\Users\\User\\Projects\\new-ide-pm> ' }
        : t
    ));

    setInputValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleExecuteCommand();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const newIndex = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(newIndex);
        setInputValue(commandHistory[newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex !== -1) {
        const newIndex = historyIndex + 1;
        if (newIndex >= commandHistory.length) {
          setHistoryIndex(-1);
          setInputValue('');
        } else {
          setHistoryIndex(newIndex);
          setInputValue(commandHistory[newIndex]);
        }
      }
    }
  };

  const handleClear = () => {
    const activeTerminal = localTerminals.find(t => t.id === activeTerminalId);
    if (activeTerminal) {
      setLocalTerminals(prev => prev.map(t => 
        t.id === activeTerminalId 
          ? { ...t, output: 'PS C:\\Users\\User\\Projects\\new-ide-pm> ' }
          : t
      ));
    }
  };

  const handleSplitTerminal = () => {
    // For now, just create a new terminal
    handleNewTerminal();
  };

  const handleAISuggestion = (suggestion: string) => {
    const command = suggestion.match(/'([^']+)'/)?.[1] || suggestion;
    setInputValue(command);
    inputRef.current?.focus();
  };

  const activeTerminal = localTerminals.find(t => t.id === activeTerminalId);

  if (localTerminals.length === 0) {
    return (
      <TerminalContainer theme={theme}>
        <EmptyTerminal theme={theme}>
          <EmptyIcon theme={theme}>
            <div style={{ fontSize: '48px' }}>TERM</div>
          </EmptyIcon>
          <EmptyTitle theme={theme}>
            Smart Terminal
          </EmptyTitle>
          <EmptyText theme={theme}>
            Create a new terminal to start executing commands with AI assistance.
          </EmptyText>
          <QuickActions theme={theme}>
            {quickActions.map((action, index) => (
              <QuickAction
                key={index}
                theme={theme}
                onClick={action.action}
              >
                {action.label}
              </QuickAction>
            ))}
          </QuickActions>
        </EmptyTerminal>
      </TerminalContainer>
    );
  }

  return (
    <TerminalContainer theme={theme}>
      <TerminalHeader theme={theme}>
        <TerminalTabs>
          {localTerminals.map(terminal => (
            <TerminalTab
              key={terminal.id}
              isActive={activeTerminalId === terminal.id}
              theme={theme}
              onClick={() => setActiveTerminalId(terminal.id)}
            >
              <TabTitle>{terminal.title}</TabTitle>
              {localTerminals.length > 1 && (
                <TabClose
                  theme={theme}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCloseTerminal(terminal.id);
                  }}
                >
                  ×
                </TabClose>
              )}
            </TerminalTab>
          ))}
        </TerminalTabs>

        <TerminalActions>
          <TerminalAction
            theme={theme}
            onClick={() => setShowAIAssistant(!showAIAssistant)}
            title="AI Assistant"
            variant={showAIAssistant ? 'primary' : undefined}
          >
            AI
          </TerminalAction>
          <TerminalAction
            theme={theme}
            onClick={handleNewTerminal}
            title="New Terminal"
          >
            +
          </TerminalAction>
          <TerminalAction
            theme={theme}
            onClick={handleClear}
            title="Clear Terminal"
          >
            ↻
          </TerminalAction>
          <TerminalAction
            theme={theme}
            title="Settings"
          >
            ⚙
          </TerminalAction>
        </TerminalActions>
      </TerminalHeader>

      <TerminalContent theme={theme}>
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <TerminalOutput theme={theme}>
              {activeTerminal?.output}
            </TerminalOutput>
            
            <TerminalInputContainer theme={theme}>
              <TerminalPrompt theme={theme}>
                PS C:\Users\User\Projects\new-ide-pm&gt;
              </TerminalPrompt>
              <TerminalInput
                ref={inputRef}
                theme={theme}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a command..."
                autoFocus
              />
            </TerminalInputContainer>
          </div>

          <AIAssistantPanel theme={theme} isVisible={showAIAssistant}>
            <AIHeader theme={theme}>
              <span>AI Assistant</span>
              <button
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
                onClick={() => setShowAIAssistant(false)}
              >
                ×
              </button>
            </AIHeader>
            <AIContent theme={theme}>
              <div style={{ marginBottom: '16px', fontSize: '12px', color: theme.colors.textSecondary }}>
                Suggested commands:
              </div>
              {aiSuggestions.map((suggestion, index) => (
                <AISuggestion
                  key={index}
                  theme={theme}
                  onClick={() => handleAISuggestion(suggestion)}
                >
                  {suggestion}
                </AISuggestion>
              ))}
            </AIContent>
          </AIAssistantPanel>
        </div>
      </TerminalContent>
    </TerminalContainer>
  );
};

export default SmartTerminal;