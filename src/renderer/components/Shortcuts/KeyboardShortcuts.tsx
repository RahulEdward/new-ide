import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import styled from 'styled-components';

export interface KeyboardShortcut {
  id: string;
  name: string;
  description: string;
  keys: string[];
  category: string;
  action: () => void;
  enabled: boolean;
  global?: boolean;
  context?: string[];
}

interface ShortcutContextType {
  shortcuts: KeyboardShortcut[];
  addShortcut: (shortcut: KeyboardShortcut) => void;
  removeShortcut: (id: string) => void;
  updateShortcut: (id: string, updates: Partial<KeyboardShortcut>) => void;
  executeShortcut: (id: string) => void;
  getShortcutsByCategory: (category: string) => KeyboardShortcut[];
  isShortcutActive: (keys: string[]) => boolean;
  resetToDefaults: () => void;
}

const ShortcutContext = createContext<ShortcutContextType | undefined>(undefined);

export const useKeyboardShortcuts = () => {
  const context = useContext(ShortcutContext);
  if (!context) {
    throw new Error('useKeyboardShortcuts must be used within a KeyboardShortcutsProvider');
  }
  return context;
};

// Default shortcuts configuration
const defaultShortcuts: KeyboardShortcut[] = [
  // File operations
  {
    id: 'file.new',
    name: 'New File',
    description: 'Create a new file',
    keys: ['Ctrl', 'N'],
    category: 'File',
    action: () => console.log('New file'),
    enabled: true,
    global: true,
  },
  {
    id: 'file.open',
    name: 'Open File',
    description: 'Open an existing file',
    keys: ['Ctrl', 'O'],
    category: 'File',
    action: () => console.log('Open file'),
    enabled: true,
    global: true,
  },
  {
    id: 'file.save',
    name: 'Save File',
    description: 'Save the current file',
    keys: ['Ctrl', 'S'],
    category: 'File',
    action: () => console.log('Save file'),
    enabled: true,
    context: ['editor'],
  },
  {
    id: 'file.saveAs',
    name: 'Save As',
    description: 'Save the current file with a new name',
    keys: ['Ctrl', 'Shift', 'S'],
    category: 'File',
    action: () => console.log('Save as'),
    enabled: true,
    context: ['editor'],
  },

  // Edit operations
  {
    id: 'edit.undo',
    name: 'Undo',
    description: 'Undo the last action',
    keys: ['Ctrl', 'Z'],
    category: 'Edit',
    action: () => console.log('Undo'),
    enabled: true,
    context: ['editor'],
  },
  {
    id: 'edit.redo',
    name: 'Redo',
    description: 'Redo the last undone action',
    keys: ['Ctrl', 'Y'],
    category: 'Edit',
    action: () => console.log('Redo'),
    enabled: true,
    context: ['editor'],
  },
  {
    id: 'edit.copy',
    name: 'Copy',
    description: 'Copy selected text',
    keys: ['Ctrl', 'C'],
    category: 'Edit',
    action: () => console.log('Copy'),
    enabled: true,
    context: ['editor'],
  },
  {
    id: 'edit.paste',
    name: 'Paste',
    description: 'Paste from clipboard',
    keys: ['Ctrl', 'V'],
    category: 'Edit',
    action: () => console.log('Paste'),
    enabled: true,
    context: ['editor'],
  },

  // Search operations
  {
    id: 'search.find',
    name: 'Find',
    description: 'Find text in current file',
    keys: ['Ctrl', 'F'],
    category: 'Search',
    action: () => console.log('Find'),
    enabled: true,
    context: ['editor'],
  },
  {
    id: 'search.replace',
    name: 'Replace',
    description: 'Find and replace text',
    keys: ['Ctrl', 'H'],
    category: 'Search',
    action: () => console.log('Replace'),
    enabled: true,
    context: ['editor'],
  },
  {
    id: 'search.findInFiles',
    name: 'Find in Files',
    description: 'Search across all files',
    keys: ['Ctrl', 'Shift', 'F'],
    category: 'Search',
    action: () => console.log('Find in files'),
    enabled: true,
    global: true,
  },

  // View operations
  {
    id: 'view.commandPalette',
    name: 'Command Palette',
    description: 'Open command palette',
    keys: ['Ctrl', 'Shift', 'P'],
    category: 'View',
    action: () => console.log('Command palette'),
    enabled: true,
    global: true,
  },
  {
    id: 'view.explorer',
    name: 'Toggle Explorer',
    description: 'Show/hide file explorer',
    keys: ['Ctrl', 'Shift', 'E'],
    category: 'View',
    action: () => console.log('Toggle explorer'),
    enabled: true,
    global: true,
  },
  {
    id: 'view.terminal',
    name: 'Toggle Terminal',
    description: 'Show/hide terminal',
    keys: ['Ctrl', '`'],
    category: 'View',
    action: () => console.log('Toggle terminal'),
    enabled: true,
    global: true,
  },

  // AI operations
  {
    id: 'ai.chat',
    name: 'AI Chat',
    description: 'Open AI chat panel',
    keys: ['Ctrl', 'Shift', 'A'],
    category: 'AI',
    action: () => console.log('AI chat'),
    enabled: true,
    global: true,
  },
  {
    id: 'ai.explain',
    name: 'AI Explain',
    description: 'Explain selected code with AI',
    keys: ['Ctrl', 'Shift', 'E'],
    category: 'AI',
    action: () => console.log('AI explain'),
    enabled: true,
    context: ['editor'],
  },
  {
    id: 'ai.refactor',
    name: 'AI Refactor',
    description: 'Refactor code with AI assistance',
    keys: ['Ctrl', 'Shift', 'R'],
    category: 'AI',
    action: () => console.log('AI refactor'),
    enabled: true,
    context: ['editor'],
  },

  // Navigation
  {
    id: 'nav.goToLine',
    name: 'Go to Line',
    description: 'Jump to a specific line number',
    keys: ['Ctrl', 'G'],
    category: 'Navigation',
    action: () => console.log('Go to line'),
    enabled: true,
    context: ['editor'],
  },
  {
    id: 'nav.goToFile',
    name: 'Go to File',
    description: 'Quick open file',
    keys: ['Ctrl', 'P'],
    category: 'Navigation',
    action: () => console.log('Go to file'),
    enabled: true,
    global: true,
  },
];

interface KeyboardShortcutsProviderProps {
  children: React.ReactNode;
}

export const KeyboardShortcutsProvider: React.FC<KeyboardShortcutsProviderProps> = ({
  children
}) => {
  const [shortcuts, setShortcuts] = useState<KeyboardShortcut[]>(defaultShortcuts);
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(new Set());
  const [currentContext, setCurrentContext] = useState<string>('global');

  // Load saved shortcuts
  useEffect(() => {
    const savedShortcuts = localStorage.getItem('ide-shortcuts');
    if (savedShortcuts) {
      try {
        const parsed = JSON.parse(savedShortcuts);
        setShortcuts(parsed);
      } catch (error) {
        console.error('Failed to load shortcuts:', error);
      }
    }
  }, []);

  // Save shortcuts when they change
  useEffect(() => {
    localStorage.setItem('ide-shortcuts', JSON.stringify(shortcuts));
  }, [shortcuts]);

  // Keyboard event handlers
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    const key = getKeyFromEvent(event);
    setPressedKeys(prev => new Set([...prev, key]));

    // Check for matching shortcuts
    const currentKeys = Array.from(pressedKeys).concat(key);
    const matchingShortcut = shortcuts.find(shortcut => 
      shortcut.enabled &&
      arraysEqual(shortcut.keys, currentKeys) &&
      (shortcut.global || !shortcut.context || shortcut.context.includes(currentContext))
    );

    if (matchingShortcut) {
      event.preventDefault();
      event.stopPropagation();
      matchingShortcut.action();
      setPressedKeys(new Set());
    }
  }, [shortcuts, pressedKeys, currentContext]);

  const handleKeyUp = useCallback((event: KeyboardEvent) => {
    const key = getKeyFromEvent(event);
    setPressedKeys(prev => {
      const newSet = new Set(prev);
      newSet.delete(key);
      return newSet;
    });
  }, []);

  // Attach global keyboard listeners
  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  // Clear pressed keys when window loses focus
  useEffect(() => {
    const handleBlur = () => setPressedKeys(new Set());
    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, []);

  const addShortcut = (shortcut: KeyboardShortcut) => {
    setShortcuts(prev => [...prev.filter(s => s.id !== shortcut.id), shortcut]);
  };

  const removeShortcut = (id: string) => {
    setShortcuts(prev => prev.filter(s => s.id !== id));
  };

  const updateShortcut = (id: string, updates: Partial<KeyboardShortcut>) => {
    setShortcuts(prev => prev.map(shortcut =>
      shortcut.id === id ? { ...shortcut, ...updates } : shortcut
    ));
  };

  const executeShortcut = (id: string) => {
    const shortcut = shortcuts.find(s => s.id === id);
    if (shortcut && shortcut.enabled) {
      shortcut.action();
    }
  };

  const getShortcutsByCategory = (category: string) => {
    return shortcuts.filter(s => s.category === category);
  };

  const isShortcutActive = (keys: string[]) => {
    return arraysEqual(Array.from(pressedKeys), keys);
  };

  const resetToDefaults = () => {
    setShortcuts(defaultShortcuts);
  };

  const contextValue: ShortcutContextType = {
    shortcuts,
    addShortcut,
    removeShortcut,
    updateShortcut,
    executeShortcut,
    getShortcutsByCategory,
    isShortcutActive,
    resetToDefaults,
  };

  return (
    <ShortcutContext.Provider value={contextValue}>
      {children}
    </ShortcutContext.Provider>
  );
};

// Utility functions
const getKeyFromEvent = (event: KeyboardEvent): string => {
  if (event.ctrlKey && event.key !== 'Control') return 'Ctrl';
  if (event.shiftKey && event.key !== 'Shift') return 'Shift';
  if (event.altKey && event.key !== 'Alt') return 'Alt';
  if (event.metaKey && event.key !== 'Meta') return 'Meta';
  
  // Special keys
  if (event.key === ' ') return 'Space';
  if (event.key === 'Enter') return 'Enter';
  if (event.key === 'Escape') return 'Escape';
  if (event.key === 'Tab') return 'Tab';
  if (event.key === 'Backspace') return 'Backspace';
  if (event.key === 'Delete') return 'Delete';
  if (event.key === '`') return '`';
  
  return event.key.toUpperCase();
};

const arraysEqual = (a: string[], b: string[]): boolean => {
  return a.length === b.length && a.every((val, i) => val === b[i]);
};

// Shortcut display component
const ShortcutDisplayContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  background: var(--surface-elevated);
  border-radius: var(--radius-md);
  max-height: 400px;
  overflow-y: auto;
`;

const CategorySection = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
`;

const CategoryTitle = styled.h3`
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: 600;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border-primary);
  padding-bottom: var(--spacing-xs);
`;

const ShortcutItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-sm);
  background: var(--surface-secondary);
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-primary);
`;

const ShortcutInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
`;

const ShortcutName = styled.span`
  font-weight: 500;
  color: var(--text-primary);
`;

const ShortcutDescription = styled.span`
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
`;

const ShortcutKeys = styled.div`
  display: flex;
  gap: var(--spacing-xs);
`;

const KeyBadge = styled.span`
  padding: var(--spacing-xs) var(--spacing-sm);
  background: var(--surface-primary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-xs);
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  color: var(--text-primary);
`;

export const ShortcutDisplay: React.FC = () => {
  const { shortcuts } = useKeyboardShortcuts();

  const categories = Array.from(new Set(shortcuts.map(s => s.category)));

  return (
    <ShortcutDisplayContainer>
      {categories.map(category => (
        <CategorySection key={category}>
          <CategoryTitle>{category}</CategoryTitle>
          {shortcuts
            .filter(s => s.category === category && s.enabled)
            .map(shortcut => (
              <ShortcutItem key={shortcut.id}>
                <ShortcutInfo>
                  <ShortcutName>{shortcut.name}</ShortcutName>
                  <ShortcutDescription>{shortcut.description}</ShortcutDescription>
                </ShortcutInfo>
                <ShortcutKeys>
                  {shortcut.keys.map((key, index) => (
                    <KeyBadge key={index}>{key}</KeyBadge>
                  ))}
                </ShortcutKeys>
              </ShortcutItem>
            ))}
        </CategorySection>
      ))}
    </ShortcutDisplayContainer>
  );
};

// Hook for registering shortcuts in components
export const useShortcut = (
  keys: string[],
  action: () => void,
  options: {
    enabled?: boolean;
    context?: string[];
    global?: boolean;
  } = {}
) => {
  const { addShortcut, removeShortcut } = useKeyboardShortcuts();

  useEffect(() => {
    const shortcutId = `custom-${keys.join('-')}-${Date.now()}`;
    const shortcut: KeyboardShortcut = {
      id: shortcutId,
      name: `Custom Shortcut`,
      description: `Custom shortcut: ${keys.join(' + ')}`,
      keys,
      category: 'Custom',
      action,
      enabled: options.enabled ?? true,
      global: options.global,
      context: options.context,
    };

    addShortcut(shortcut);

    return () => {
      removeShortcut(shortcutId);
    };
  }, [keys, action, options, addShortcut, removeShortcut]);
};

export default KeyboardShortcutsProvider;