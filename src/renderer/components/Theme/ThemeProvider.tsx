import React, { createContext, useContext, useState, useEffect } from 'react';
import styled, { ThemeProvider as StyledThemeProvider, createGlobalStyle } from 'styled-components';

export interface Theme {
  id: string;
  name: string;
  type: 'dark' | 'light';
  colors: {
    // Surface colors
    surfacePrimary: string;
    surfaceSecondary: string;
    surfaceElevated: string;
    surfaceOverlay: string;
    
    // Text colors
    textPrimary: string;
    textSecondary: string;
    textDisabled: string;
    textOnAccent: string;
    
    // Border colors
    borderPrimary: string;
    borderSecondary: string;
    borderFocus: string;
    
    // Accent colors
    accentPrimary: string;
    accentSecondary: string;
    accentAI: string;
    
    // Status colors
    statusSuccess: string;
    statusWarning: string;
    statusError: string;
    statusInfo: string;
    
    // Syntax highlighting
    syntaxKeyword: string;
    syntaxString: string;
    syntaxComment: string;
    syntaxNumber: string;
    syntaxFunction: string;
    syntaxVariable: string;
    syntaxType: string;
    syntaxOperator: string;
  };
  shadows: {
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
  animations: {
    fast: string;
    normal: string;
    slow: string;
  };
}

interface ThemeContextType {
  currentTheme: Theme;
  availableThemes: Theme[];
  setTheme: (themeId: string) => void;
  toggleTheme: () => void;
  addCustomTheme: (theme: Theme) => void;
  removeCustomTheme: (themeId: string) => void;
  isSystemTheme: boolean;
  setSystemTheme: (enabled: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

const GlobalStyles = createGlobalStyle<{ theme: Theme }>`
  :root {
    /* Surface colors */
    --surface-primary: ${props => props.theme.colors.surfacePrimary};
    --surface-secondary: ${props => props.theme.colors.surfaceSecondary};
    --surface-elevated: ${props => props.theme.colors.surfaceElevated};
    --surface-overlay: ${props => props.theme.colors.surfaceOverlay};
    
    /* Text colors */
    --text-primary: ${props => props.theme.colors.textPrimary};
    --text-secondary: ${props => props.theme.colors.textSecondary};
    --text-disabled: ${props => props.theme.colors.textDisabled};
    --text-on-accent: ${props => props.theme.colors.textOnAccent};
    
    /* Border colors */
    --border-primary: ${props => props.theme.colors.borderPrimary};
    --border-secondary: ${props => props.theme.colors.borderSecondary};
    --border-focus: ${props => props.theme.colors.borderFocus};
    
    /* Accent colors */
    --accent-primary: ${props => props.theme.colors.accentPrimary};
    --accent-secondary: ${props => props.theme.colors.accentSecondary};
    --accent-ai: ${props => props.theme.colors.accentAI};
    
    /* Status colors */
    --status-success: ${props => props.theme.colors.statusSuccess};
    --status-warning: ${props => props.theme.colors.statusWarning};
    --status-error: ${props => props.theme.colors.statusError};
    --status-info: ${props => props.theme.colors.statusInfo};
    
    /* Syntax highlighting */
    --syntax-keyword: ${props => props.theme.colors.syntaxKeyword};
    --syntax-string: ${props => props.theme.colors.syntaxString};
    --syntax-comment: ${props => props.theme.colors.syntaxComment};
    --syntax-number: ${props => props.theme.colors.syntaxNumber};
    --syntax-function: ${props => props.theme.colors.syntaxFunction};
    --syntax-variable: ${props => props.theme.colors.syntaxVariable};
    --syntax-type: ${props => props.theme.colors.syntaxType};
    --syntax-operator: ${props => props.theme.colors.syntaxOperator};
    
    /* Shadows */
    --shadow-sm: ${props => props.theme.shadows.sm};
    --shadow-md: ${props => props.theme.shadows.md};
    --shadow-lg: ${props => props.theme.shadows.lg};
    --shadow-xl: ${props => props.theme.shadows.xl};
    
    /* Animations */
    --transition-fast: ${props => props.theme.animations.fast};
    --transition-normal: ${props => props.theme.animations.normal};
    --transition-slow: ${props => props.theme.animations.slow};
  }

  * {
    box-sizing: border-box;
  }

  body {
    margin: 0;
    padding: 0;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
    background: var(--surface-primary);
    color: var(--text-primary);
    transition: background-color var(--transition-normal), color var(--transition-normal);
    overflow: hidden;
  }

  #root {
    height: 100vh;
    width: 100vw;
    display: flex;
    flex-direction: column;
  }

  /* Scrollbar styling */
  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  ::-webkit-scrollbar-track {
    background: var(--surface-secondary);
  }

  ::-webkit-scrollbar-thumb {
    background: var(--border-primary);
    border-radius: 4px;
  }

  ::-webkit-scrollbar-thumb:hover {
    background: var(--border-secondary);
  }

  /* Selection styling */
  ::selection {
    background: var(--accent-primary);
    color: var(--text-on-accent);
  }

  /* Focus outline */
  :focus-visible {
    outline: 2px solid var(--accent-primary);
    outline-offset: 2px;
  }
`;

// Default themes
const darkTheme: Theme = {
  id: 'dark',
  name: 'Dark',
  type: 'dark',
  colors: {
    surfacePrimary: '#1a1a1a',
    surfaceSecondary: '#2d2d2d',
    surfaceElevated: '#3d3d3d',
    surfaceOverlay: 'rgba(0, 0, 0, 0.8)',
    
    textPrimary: '#ffffff',
    textSecondary: '#b3b3b3',
    textDisabled: '#666666',
    textOnAccent: '#ffffff',
    
    borderPrimary: '#404040',
    borderSecondary: '#595959',
    borderFocus: '#ff8c00',
    
    accentPrimary: '#ff8c00',
    accentSecondary: '#ff6b00',
    accentAI: '#ff9933',
    
    statusSuccess: '#22c55e',
    statusWarning: '#fbbf24',
    statusError: '#ef4444',
    statusInfo: '#3b82f6',
    
    syntaxKeyword: '#569cd6',
    syntaxString: '#ce9178',
    syntaxComment: '#6a9955',
    syntaxNumber: '#b5cea8',
    syntaxFunction: '#dcdcaa',
    syntaxVariable: '#9cdcfe',
    syntaxType: '#4ec9b0',
    syntaxOperator: '#d4d4d4',
  },
  shadows: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.3)',
    md: '0 4px 6px rgba(0, 0, 0, 0.3)',
    lg: '0 10px 15px rgba(0, 0, 0, 0.3)',
    xl: '0 20px 25px rgba(0, 0, 0, 0.3)',
  },
  animations: {
    fast: '150ms ease-out',
    normal: '250ms ease-out',
    slow: '400ms ease-out',
  },
};

const lightTheme: Theme = {
  id: 'light',
  name: 'Light',
  type: 'light',
  colors: {
    surfacePrimary: '#ffffff',
    surfaceSecondary: '#f5f5f5',
    surfaceElevated: '#ffffff',
    surfaceOverlay: 'rgba(255, 255, 255, 0.9)',
    
    textPrimary: '#1a1a1a',
    textSecondary: '#666666',
    textDisabled: '#b3b3b3',
    textOnAccent: '#ffffff',
    
    borderPrimary: '#e0e0e0',
    borderSecondary: '#cccccc',
    borderFocus: '#ff8c00',
    
    accentPrimary: '#ff8c00',
    accentSecondary: '#ff6b00',
    accentAI: '#ff9933',
    
    statusSuccess: '#16a34a',
    statusWarning: '#d97706',
    statusError: '#dc2626',
    statusInfo: '#2563eb',
    
    syntaxKeyword: '#0000ff',
    syntaxString: '#a31515',
    syntaxComment: '#008000',
    syntaxNumber: '#098658',
    syntaxFunction: '#795e26',
    syntaxVariable: '#001080',
    syntaxType: '#267f99',
    syntaxOperator: '#000000',
  },
  shadows: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.1)',
    md: '0 4px 6px rgba(0, 0, 0, 0.1)',
    lg: '0 10px 15px rgba(0, 0, 0, 0.1)',
    xl: '0 20px 25px rgba(0, 0, 0, 0.1)',
  },
  animations: {
    fast: '150ms ease-out',
    normal: '250ms ease-out',
    slow: '400ms ease-out',
  },
};

const highContrastTheme: Theme = {
  id: 'high-contrast',
  name: 'High Contrast',
  type: 'dark',
  colors: {
    surfacePrimary: '#000000',
    surfaceSecondary: '#1a1a1a',
    surfaceElevated: '#2d2d2d',
    surfaceOverlay: 'rgba(0, 0, 0, 0.95)',
    
    textPrimary: '#ffffff',
    textSecondary: '#ffffff',
    textDisabled: '#808080',
    textOnAccent: '#000000',
    
    borderPrimary: '#ffffff',
    borderSecondary: '#ffffff',
    borderFocus: '#ffff00',
    
    accentPrimary: '#ffff00',
    accentSecondary: '#ffcc00',
    accentAI: '#00ffff',
    
    statusSuccess: '#00ff00',
    statusWarning: '#ffff00',
    statusError: '#ff0000',
    statusInfo: '#00ffff',
    
    syntaxKeyword: '#00ffff',
    syntaxString: '#ffff00',
    syntaxComment: '#00ff00',
    syntaxNumber: '#ff00ff',
    syntaxFunction: '#ffffff',
    syntaxVariable: '#ffffff',
    syntaxType: '#00ffff',
    syntaxOperator: '#ffffff',
  },
  shadows: {
    sm: '0 1px 2px rgba(255, 255, 255, 0.3)',
    md: '0 4px 6px rgba(255, 255, 255, 0.3)',
    lg: '0 10px 15px rgba(255, 255, 255, 0.3)',
    xl: '0 20px 25px rgba(255, 255, 255, 0.3)',
  },
  animations: {
    fast: '150ms ease-out',
    normal: '250ms ease-out',
    slow: '400ms ease-out',
  },
};

const defaultThemes = [darkTheme, lightTheme, highContrastTheme];

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: string;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  defaultTheme = 'dark'
}) => {
  const [availableThemes, setAvailableThemes] = useState<Theme[]>(defaultThemes);
  const [currentThemeId, setCurrentThemeId] = useState<string>(defaultTheme);
  const [isSystemTheme, setIsSystemTheme] = useState(false);
  const [customThemes, setCustomThemes] = useState<Theme[]>([]);

  const currentTheme = availableThemes.find(theme => theme.id === currentThemeId) || darkTheme;

  // Load saved theme preference
  useEffect(() => {
    const savedTheme = localStorage.getItem('ide-theme');
    const savedSystemTheme = localStorage.getItem('ide-system-theme') === 'true';
    const savedCustomThemes = localStorage.getItem('ide-custom-themes');

    if (savedCustomThemes) {
      try {
        const parsed = JSON.parse(savedCustomThemes);
        setCustomThemes(parsed);
        setAvailableThemes([...defaultThemes, ...parsed]);
      } catch (error) {
        console.error('Failed to load custom themes:', error);
      }
    }

    if (savedSystemTheme) {
      setIsSystemTheme(true);
      detectSystemTheme();
    } else if (savedTheme && availableThemes.find(t => t.id === savedTheme)) {
      setCurrentThemeId(savedTheme);
    }
  }, []);

  // System theme detection
  const detectSystemTheme = () => {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setCurrentThemeId(prefersDark ? 'dark' : 'light');
  };

  // Listen for system theme changes
  useEffect(() => {
    if (!isSystemTheme) return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => detectSystemTheme();
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [isSystemTheme]);

  // Save theme preferences
  useEffect(() => {
    localStorage.setItem('ide-theme', currentThemeId);
    localStorage.setItem('ide-system-theme', isSystemTheme.toString());
  }, [currentThemeId, isSystemTheme]);

  // Save custom themes
  useEffect(() => {
    localStorage.setItem('ide-custom-themes', JSON.stringify(customThemes));
  }, [customThemes]);

  const setTheme = (themeId: string) => {
    if (availableThemes.find(theme => theme.id === themeId)) {
      setCurrentThemeId(themeId);
      setIsSystemTheme(false);
    }
  };

  const toggleTheme = () => {
    const currentType = currentTheme.type;
    const oppositeThemes = availableThemes.filter(theme => theme.type !== currentType);
    if (oppositeThemes.length > 0) {
      setTheme(oppositeThemes[0].id);
    }
  };

  const addCustomTheme = (theme: Theme) => {
    const newCustomThemes = [...customThemes.filter(t => t.id !== theme.id), theme];
    setCustomThemes(newCustomThemes);
    setAvailableThemes([...defaultThemes, ...newCustomThemes]);
  };

  const removeCustomTheme = (themeId: string) => {
    const newCustomThemes = customThemes.filter(t => t.id !== themeId);
    setCustomThemes(newCustomThemes);
    setAvailableThemes([...defaultThemes, ...newCustomThemes]);
    
    if (currentThemeId === themeId) {
      setCurrentThemeId('dark');
    }
  };

  const setSystemTheme = (enabled: boolean) => {
    setIsSystemTheme(enabled);
    if (enabled) {
      detectSystemTheme();
    }
  };

  const contextValue: ThemeContextType = {
    currentTheme,
    availableThemes,
    setTheme,
    toggleTheme,
    addCustomTheme,
    removeCustomTheme,
    isSystemTheme,
    setSystemTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      <StyledThemeProvider theme={currentTheme}>
        <GlobalStyles />
        {children}
      </StyledThemeProvider>
    </ThemeContext.Provider>
  );
};

// Theme selector component
const ThemeSelectorContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  padding: var(--spacing-md);
  background: var(--surface-elevated);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-primary);
`;

const ThemeOption = styled.button<{ active?: boolean }>`
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm);
  background: ${props => props.active ? 'var(--accent-primary)' : 'transparent'};
  border: 1px solid ${props => props.active ? 'var(--accent-primary)' : 'var(--border-primary)'};
  border-radius: var(--radius-sm);
  color: ${props => props.active ? 'var(--text-on-accent)' : 'var(--text-primary)'};
  cursor: pointer;
  font-family: inherit;
  transition: all var(--transition-fast);

  &:hover {
    background: ${props => props.active ? 'var(--accent-secondary)' : 'var(--surface-secondary)'};
  }
`;

const ThemePreview = styled.div<{ theme: Theme }>`
  width: 24px;
  height: 24px;
  border-radius: var(--radius-sm);
  background: ${props => props.theme.colors.surfacePrimary};
  border: 2px solid ${props => props.theme.colors.borderPrimary};
  position: relative;

  &::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    right: 2px;
    height: 8px;
    background: ${props => props.theme.colors.accentPrimary};
    border-radius: 2px;
  }
`;

export const ThemeSelector: React.FC = () => {
  const { currentTheme, availableThemes, setTheme, isSystemTheme, setSystemTheme } = useTheme();

  return (
    <ThemeSelectorContainer>
      <ThemeOption
        active={isSystemTheme}
        onClick={() => setSystemTheme(!isSystemTheme)}
      >
        <span>🔄</span>
        <span>System Theme</span>
      </ThemeOption>
      
      {availableThemes.map(theme => (
        <ThemeOption
          key={theme.id}
          active={!isSystemTheme && currentTheme.id === theme.id}
          onClick={() => setTheme(theme.id)}
        >
          <ThemePreview theme={theme} />
          <span>{theme.name}</span>
        </ThemeOption>
      ))}
    </ThemeSelectorContainer>
  );
};

export default ThemeProvider;