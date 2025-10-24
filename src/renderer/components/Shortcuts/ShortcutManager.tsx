import React, { useState, useEffect, useCallback } from 'react';
import './ShortcutManager.css';

export interface Shortcut {
  id: string;
  name: string;
  description?: string;
  category: string;
  defaultKeys: string[];
  customKeys?: string[];
  action: () => void;
}

export interface ShortcutCategory {
  id: string;
  name: string;
  shortcuts: Shortcut[];
}

interface ShortcutManagerProps {
  shortcuts: ShortcutCategory[];
  onShortcutChange?: (shortcutId: string, keys: string[]) => void;
  onShortcutReset?: (shortcutId: string) => void;
}

export const ShortcutManager: React.FC<ShortcutManagerProps> = ({
  shortcuts,
  onShortcutChange,
  onShortcutReset,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingShortcut, setEditingShortcut] = useState<string | null>(null);
  const [recordingKeys, setRecordingKeys] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>(shortcuts[0]?.id || '');

  const normalizeKey = (key: string): string => {
    const keyMap: Record<string, string> = {
      Control: 'Ctrl',
      Meta: 'Cmd',
      ' ': 'Space',
    };
    return keyMap[key] || key;
  };

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!editingShortcut) return;

      e.preventDefault();
      e.stopPropagation();

      const keys: string[] = [];
      if (e.ctrlKey || e.metaKey) keys.push(e.ctrlKey ? 'Ctrl' : 'Cmd');
      if (e.shiftKey) keys.push('Shift');
      if (e.altKey) keys.push('Alt');

      const key = normalizeKey(e.key);
      if (!['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
        keys.push(key);
      }

      setRecordingKeys(keys);
    },
    [editingShortcut]
  );

  const handleKeyUp = useCallback(
    (e: KeyboardEvent) => {
      if (!editingShortcut || recordingKeys.length === 0) return;

      e.preventDefault();
      e.stopPropagation();

      onShortcutChange?.(editingShortcut, recordingKeys);
      setEditingShortcut(null);
      setRecordingKeys([]);
    },
    [editingShortcut, recordingKeys, onShortcutChange]
  );

  useEffect(() => {
    if (editingShortcut) {
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);

      return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
      };
    }
  }, [editingShortcut, handleKeyDown, handleKeyUp]);

  const startEditing = (shortcutId: string) => {
    setEditingShortcut(shortcutId);
    setRecordingKeys([]);
  };

  const cancelEditing = () => {
    setEditingShortcut(null);
    setRecordingKeys([]);
  };

  const resetShortcut = (shortcutId: string) => {
    onShortcutReset?.(shortcutId);
  };

  const filteredShortcuts = shortcuts.map((category) => ({
    ...category,
    shortcuts: category.shortcuts.filter(
      (shortcut) =>
        shortcut.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        shortcut.description?.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  })).filter((category) => category.shortcuts.length > 0);

  const renderShortcutKeys = (keys: string[]) => {
    return (
      <div className="shortcut-keys">
        {keys.map((key, index) => (
          <React.Fragment key={index}>
            <kbd className="shortcut-key">{key}</kbd>
            {index < keys.length - 1 && <span className="shortcut-plus">+</span>}
          </React.Fragment>
        ))}
      </div>
    );
  };

  return (
    <div className="shortcut-manager">
      <div className="shortcut-manager-header">
        <h2>Keyboard Shortcuts</h2>
        <div className="shortcut-search">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search shortcuts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      <div className="shortcut-manager-content">
        <div className="shortcut-categories">
          {shortcuts.map((category) => (
            <button
              key={category.id}
              className={`category-item ${activeCategory === category.id ? 'active' : ''}`}
              onClick={() => setActiveCategory(category.id)}
            >
              {category.name}
            </button>
          ))}
        </div>

        <div className="shortcut-list">
          {filteredShortcuts.map((category) => (
            <div key={category.id} className="shortcut-category">
              <h3 className="category-title">{category.name}</h3>
              
              {category.shortcuts.map((shortcut) => {
                const keys = shortcut.customKeys || shortcut.defaultKeys;
                const isEditing = editingShortcut === shortcut.id;
                const isCustom = !!shortcut.customKeys;

                return (
                  <div key={shortcut.id} className="shortcut-item">
                    <div className="shortcut-info">
                      <div className="shortcut-name">{shortcut.name}</div>
                      {shortcut.description && (
                        <div className="shortcut-description">{shortcut.description}</div>
                      )}
                    </div>

                    <div className="shortcut-actions">
                      {isEditing ? (
                        <>
                          <div className="shortcut-recording">
                            {recordingKeys.length > 0
                              ? renderShortcutKeys(recordingKeys)
                              : 'Press keys...'}
                          </div>
                          <button
                            className="shortcut-btn cancel"
                            onClick={cancelEditing}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          {renderShortcutKeys(keys)}
                          <button
                            className="shortcut-btn edit"
                            onClick={() => startEditing(shortcut.id)}
                            title="Edit shortcut"
                          >
                            ✏️
                          </button>
                          {isCustom && (
                            <button
                              className="shortcut-btn reset"
                              onClick={() => resetShortcut(shortcut.id)}
                              title="Reset to default"
                            >
                              ↺
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

          {filteredShortcuts.length === 0 && (
            <div className="no-results">
              <p>No shortcuts found matching "{searchQuery}"</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Hook for using shortcuts in components
export const useShortcuts = (shortcuts: Shortcut[]) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const keys: string[] = [];
      if (e.ctrlKey || e.metaKey) keys.push(e.ctrlKey ? 'Ctrl' : 'Cmd');
      if (e.shiftKey) keys.push('Shift');
      if (e.altKey) keys.push('Alt');
      
      const key = e.key === ' ' ? 'Space' : e.key;
      if (!['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
        keys.push(key);
      }

      const pressedCombo = keys.join('+');

      for (const shortcut of shortcuts) {
        const shortcutKeys = shortcut.customKeys || shortcut.defaultKeys;
        const shortcutCombo = shortcutKeys.join('+');

        if (pressedCombo === shortcutCombo) {
          e.preventDefault();
          shortcut.action();
          break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
};
