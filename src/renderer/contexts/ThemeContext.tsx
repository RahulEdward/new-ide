import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface Theme {
  name: string;
  colors: {
    background: string;
    foreground: string;
    primary: string;
    secondary: string;
    accent: string;
    border: string;
    hover: string;
    active: string;
    selection: string;
    error: string;
    warning: string;
    success: string;
    info: string;
    // Editor specific colors
    editorBackground: string;
    editorForeground: string;
    editorLineNumber: string;
    editorSelection: string;
    editorCursor: string;
    // Sidebar colors
    sidebarBackground: string;
    sidebarForeground: string;
    sidebarBorder: string;
    // Terminal colors
    terminalBackground: string;
    terminalForeground: string;
    terminalCursor: string;
    // Status bar colors
    statusBarBackground: string;
    statusBarForeground: string;
    // Menu colors
    menuBackground: string;
    menuForeground: string;
    menuHover: string;
  };
  fonts: {
    primary: string;
    monospace: string;
    size: {
      small: string;
      medium: string;
      large: string;
    };
  };
  spacing: {
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
  borderRadius: {
    small: string;
    medium: string;
    large: string;
  };
  shadows: {
    small: string;
    medium: string;
    large: string;
  };
}

const darkTheme: Theme = {
  name: 'Dark',
  colors: {
    background: '#1e1e1e',
    foreground: '#cccccc',
    primary: '#007acc',
    secondary: '#6c757d',
    accent: '#ff6b6b',
    border: '#464647',
    hover: 'rgba(255, 255, 255, 0.1)',
    active: 'rgba(255, 255, 255, 0.2)',
    selection: '#264f78',
    error: '#f44336',
    warning: '#ff9800',
    success: '#4caf50',
    info: '#2196f3',
    // Editor
    editorBackground: '#1e1e1e',
    editorForeground: '#d4d4d4',
    editorLineNumber: '#858585',
    editorSelection: '#264f78',
    editorCursor: '#aeafad',
    // Sidebar
    sidebarBackground: '#252526',
    sidebarForeground: '#cccccc',
    sidebarBorder: '#2d2d30',
    // Terminal
    terminalBackground: '#0c0c0c',
    terminalForeground: '#cccccc',
    terminalCursor: '#ffffff',
    // Status bar
    statusBarBackground: '#007acc',
    statusBarForeground: '#ffffff',
    // Menu
    menuBackground: '#2d2d30',
    menuForeground: '#cccccc',
    menuHover: '#094771'
  },
  fonts: {
    primary: "'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
    monospace: "'Consolas', 'Monaco', 'Courier New', monospace",
    size: {
      small: '11px',
      medium: '13px',
      large: '16px'
    }
  },
  spacing: {
    xs: '2px',
    sm: '4px',
    md: '8px',
    lg: '16px',
    xl: '24px'
  },
  borderRadius: {
    small: '2px',
    medium: '4px',
    large: '8px'
  },
  shadows: {
    small: '0 1px 3px rgba(0, 0, 0, 0.2)',
    medium: '0 2px 8px rgba(0, 0, 0, 0.3)',
    large: '0 4px 16px rgba(0, 0, 0, 0.4)'
  }
};

const lightTheme: Theme = {
  ...darkTheme,
  name: 'Light',
  colors: {
    background: '#ffffff',
    foreground: '#333333',
    primary: '#0066cc',
    secondary: '#6c757d',
    accent: '#dc3545',
    border: '#e1e4e8',
    hover: 'rgba(0, 0, 0, 0.05)',
    active: 'rgba(0, 0, 0, 0.1)',
    selection: '#b3d4fc',
    error: '#d32f2f',
    warning: '#f57c00',
    success: '#388e3c',
    info: '#1976d2',
    // Editor
    editorBackground: '#ffffff',
    editorForeground: '#333333',
    editorLineNumber: '#999999',
    editorSelection: '#b3d4fc',
    editorCursor: '#000000',
    // Sidebar
    sidebarBackground: '#f8f9fa',
    sidebarForeground: '#333333',
    sidebarBorder: '#e1e4e8',
    // Terminal
    terminalBackground: '#ffffff',
    terminalForeground: '#333333',
    terminalCursor: '#000000',
    // Status bar
    statusBarBackground: '#0066cc',
    statusBarForeground: '#ffffff',
    // Menu
    menuBackground: '#ffffff',
    menuForeground: '#333333',
    menuHover: '#e3f2fd'
  }
};

interface ThemeContextType {
  theme: Theme;
  themeName: string;
  setTheme: (themeName: string) => void;
  availableThemes: string[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [themeName, setThemeName] = useState<string>('Dark');
  const [theme, setTheme] = useState<Theme>(darkTheme);

  const themes: Record<string, Theme> = {
    'Dark': darkTheme,
    'Light': lightTheme
  };

  const availableThemes = Object.keys(themes);

  useEffect(() => {
    // Load theme from localStorage
    const savedTheme = localStorage.getItem('ide-theme');
    if (savedTheme && themes[savedTheme]) {
      setThemeName(savedTheme);
      setTheme(themes[savedTheme]);
    }
  }, []);

  const handleSetTheme = (newThemeName: string) => {
    if (themes[newThemeName]) {
      setThemeName(newThemeName);
      setTheme(themes[newThemeName]);
      localStorage.setItem('ide-theme', newThemeName);
    }
  };

  const contextValue: ThemeContextType = {
    theme,
    themeName,
    setTheme: handleSetTheme,
    availableThemes
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};