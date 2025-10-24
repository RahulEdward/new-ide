import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface Terminal {
  id: string;
  title: string;
  cwd: string;
  isActive: boolean;
  process?: string;
}

interface TerminalContextType {
  terminals: Terminal[];
  activeTerminalId: string | null;
  createTerminal: (cwd?: string, title?: string) => Promise<string>;
  closeTerminal: (terminalId: string) => Promise<void>;
  setActiveTerminal: (terminalId: string) => void;
  writeToTerminal: (terminalId: string, data: string) => Promise<void>;
  resizeTerminal: (terminalId: string, cols: number, rows: number) => Promise<void>;
  executeCommand: (terminalId: string, command: string) => Promise<void>;
  clearTerminal: (terminalId: string) => Promise<void>;
  getTerminalHistory: (terminalId: string) => Promise<string[]>;
}

const TerminalContext = createContext<TerminalContextType | undefined>(undefined);

interface TerminalProviderProps {
  children: ReactNode;
}

export const TerminalProvider: React.FC<TerminalProviderProps> = ({ children }) => {
  const [terminals, setTerminals] = useState<Terminal[]>([]);
  const [activeTerminalId, setActiveTerminalId] = useState<string | null>(null);

  const { electronAPI } = window;

  useEffect(() => {
    // Listen for terminal events
    const handleTerminalData = (terminalId: string, data: string) => {
      // This would be handled by the terminal component directly
      console.log(`Terminal ${terminalId} data:`, data);
    };

    const handleTerminalExit = (terminalId: string, exitCode: number) => {
      console.log(`Terminal ${terminalId} exited with code:`, exitCode);
      // Optionally remove the terminal or mark it as closed
    };

    // Set up IPC listeners if available
    if (electronAPI?.terminal?.onData) {
      electronAPI.terminal.onData(handleTerminalData);
    }
    if (electronAPI?.terminal?.onExit) {
      electronAPI.terminal.onExit(handleTerminalExit);
    }

    return () => {
      // Cleanup listeners
    };
  }, []);

  const createTerminal = async (cwd?: string, title?: string): Promise<string> => {
    try {
      const terminalId = await electronAPI.terminal.create(cwd || process.cwd());
      const newTerminal: Terminal = {
        id: terminalId,
        title: title || `Terminal ${terminals.length + 1}`,
        cwd: cwd || process.cwd(),
        isActive: true
      };

      setTerminals(prev => [...prev, newTerminal]);
      setActiveTerminalId(terminalId);

      return terminalId;
    } catch (error) {
      console.error('Failed to create terminal:', error);
      throw error;
    }
  };

  const closeTerminal = async (terminalId: string): Promise<void> => {
    try {
      await electronAPI.terminal.kill(terminalId);
      
      setTerminals(prev => {
        const filtered = prev.filter(t => t.id !== terminalId);
        return filtered;
      });

      // If closing the active terminal, switch to another one
      if (activeTerminalId === terminalId) {
        const remainingTerminals = terminals.filter(t => t.id !== terminalId);
        setActiveTerminalId(remainingTerminals.length > 0 ? remainingTerminals[0].id : null);
      }
    } catch (error) {
      console.error('Failed to close terminal:', error);
    }
  };

  const setActiveTerminal = (terminalId: string): void => {
    setActiveTerminalId(terminalId);
    setTerminals(prev =>
      prev.map(terminal => ({
        ...terminal,
        isActive: terminal.id === terminalId
      }))
    );
  };

  const writeToTerminal = async (terminalId: string, data: string): Promise<void> => {
    try {
      await electronAPI.terminal.write(terminalId, data);
    } catch (error) {
      console.error('Failed to write to terminal:', error);
    }
  };

  const resizeTerminal = async (terminalId: string, cols: number, rows: number): Promise<void> => {
    try {
      await electronAPI.terminal.resize(terminalId, cols, rows);
    } catch (error) {
      console.error('Failed to resize terminal:', error);
    }
  };

  const executeCommand = async (terminalId: string, command: string): Promise<void> => {
    try {
      await electronAPI.terminal.executeCommand(terminalId, command);
    } catch (error) {
      console.error('Failed to execute command:', error);
    }
  };

  const clearTerminal = async (terminalId: string): Promise<void> => {
    try {
      // Send clear command to terminal
      await writeToTerminal(terminalId, '\x1b[2J\x1b[H');
    } catch (error) {
      console.error('Failed to clear terminal:', error);
    }
  };

  const getTerminalHistory = async (terminalId: string): Promise<string[]> => {
    try {
      // This would need to be implemented in the main process
      // For now, return empty array
      return [];
    } catch (error) {
      console.error('Failed to get terminal history:', error);
      return [];
    }
  };

  const contextValue: TerminalContextType = {
    terminals,
    activeTerminalId,
    createTerminal,
    closeTerminal,
    setActiveTerminal,
    writeToTerminal,
    resizeTerminal,
    executeCommand,
    clearTerminal,
    getTerminalHistory
  };

  return (
    <TerminalContext.Provider value={contextValue}>
      {children}
    </TerminalContext.Provider>
  );
};

export const useTerminal = (): TerminalContextType => {
  const context = useContext(TerminalContext);
  if (!context) {
    throw new Error('useTerminal must be used within a TerminalProvider');
  }
  return context;
};