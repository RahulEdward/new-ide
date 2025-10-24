import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import styled from 'styled-components';

const MenuBarContainer = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  height: 30px;
  background: ${props => props.theme.colors.surface};
  border-bottom: 1px solid ${props => props.theme.colors.border};
  font-size: 13px;
  -webkit-app-region: no-drag;
`;

const MenuItem = styled.button<{ theme: any; isActive?: boolean }>`
  display: flex;
  align-items: center;
  padding: 0 12px;
  height: 100%;
  background: ${props => props.isActive ? props.theme.colors.hover : 'transparent'};
  border: none;
  cursor: pointer;
  color: ${props => props.theme.colors.text};
  font-size: 13px;
  transition: background-color 0.2s;
  
  &:hover {
    background: ${props => props.theme.colors.hover};
  }
`;

const DropdownMenu = styled.div<{ theme: any; isVisible: boolean }>`
  position: absolute;
  top: 100%;
  left: 0;
  min-width: 200px;
  background: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 4px;
  box-shadow: ${props => props.theme.shadows.medium};
  z-index: 1000;
  display: ${props => props.isVisible ? 'block' : 'none'};
`;

const DropdownItem = styled.button<{ theme: any; disabled?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 12px;
  background: none;
  border: none;
  cursor: ${props => props.disabled ? 'default' : 'pointer'};
  color: ${props => props.disabled ? props.theme.colors.textSecondary : props.theme.colors.text};
  font-size: 13px;
  text-align: left;
  
  &:hover {
    background: ${props => !props.disabled ? props.theme.colors.hover : 'transparent'};
  }
`;

const DropdownSeparator = styled.div<{ theme: any }>`
  height: 1px;
  background: ${props => props.theme.colors.border};
  margin: 4px 0;
`;

const Shortcut = styled.span<{ theme: any }>`
  color: ${props => props.theme.colors.textSecondary};
  font-size: 12px;
  margin-left: 16px;
`;

const MenuContainer = styled.div`
  position: relative;
`;

export const MenuBar: React.FC = () => {
  const { theme } = useTheme();
  const { workspace, openWorkspace, createFile, createFolder } = useWorkspace();
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  const handleMenuClick = (menuId: string) => {
    setActiveMenu(activeMenu === menuId ? null : menuId);
  };

  const handleMenuClose = () => {
    setActiveMenu(null);
  };

  const handleOpenFolder = async () => {
    try {
      const { electronAPI } = window;
      const result = await electronAPI.dialog.showOpenDialog({
        properties: ['openDirectory']
      });

      if (!result.canceled && result.filePaths.length > 0) {
        await openWorkspace(result.filePaths[0]);
      }
    } catch (error) {
      console.error('Failed to open folder:', error);
    }
    handleMenuClose();
  };

  const handleOpenFile = async () => {
    try {
      const { electronAPI } = window;
      const result = await electronAPI.dialog.showOpenDialog({
        properties: ['openFile'],
        filters: [
          { name: 'All Files', extensions: ['*'] },
          { name: 'Text Files', extensions: ['txt', 'md', 'json', 'js', 'ts', 'jsx', 'tsx', 'css', 'html'] }
        ]
      });

      if (!result.canceled && result.filePaths.length > 0) {
        // Open the file in the editor
        // This would be handled by the workspace context
      }
    } catch (error) {
      console.error('Failed to open file:', error);
    }
    handleMenuClose();
  };

  const handleNewFile = () => {
    createFile('Untitled', '');
    handleMenuClose();
  };

  const handleNewFolder = () => {
    if (workspace) {
      createFolder('New Folder');
    }
    handleMenuClose();
  };

  const menuItems = [
    {
      id: 'file',
      label: 'File',
      items: [
        { label: 'New File', shortcut: 'Ctrl+N', action: handleNewFile },
        { label: 'New Folder', shortcut: '', action: handleNewFolder, disabled: !workspace },
        { type: 'separator' },
        { label: 'Open File...', shortcut: 'Ctrl+O', action: handleOpenFile },
        { label: 'Open Folder...', shortcut: 'Ctrl+K Ctrl+O', action: handleOpenFolder },
        { type: 'separator' },
        { label: 'Save', shortcut: 'Ctrl+S', action: () => {}, disabled: true },
        { label: 'Save As...', shortcut: 'Ctrl+Shift+S', action: () => {}, disabled: true },
        { label: 'Save All', shortcut: 'Ctrl+K S', action: () => {}, disabled: true },
        { type: 'separator' },
        { label: 'Exit', shortcut: 'Alt+F4', action: () => window.electronAPI?.window?.close() }
      ]
    },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        { label: 'Undo', shortcut: 'Ctrl+Z', action: () => {}, disabled: true },
        { label: 'Redo', shortcut: 'Ctrl+Y', action: () => {}, disabled: true },
        { type: 'separator' },
        { label: 'Cut', shortcut: 'Ctrl+X', action: () => {}, disabled: true },
        { label: 'Copy', shortcut: 'Ctrl+C', action: () => {}, disabled: true },
        { label: 'Paste', shortcut: 'Ctrl+V', action: () => {}, disabled: true },
        { type: 'separator' },
        { label: 'Find', shortcut: 'Ctrl+F', action: () => {}, disabled: true },
        { label: 'Replace', shortcut: 'Ctrl+H', action: () => {}, disabled: true }
      ]
    },
    {
      id: 'view',
      label: 'View',
      items: [
        { label: 'Command Palette', shortcut: 'Ctrl+Shift+P', action: () => {}, disabled: true },
        { type: 'separator' },
        { label: 'Explorer', shortcut: 'Ctrl+Shift+E', action: () => {} },
        { label: 'Search', shortcut: 'Ctrl+Shift+F', action: () => {} },
        { label: 'Source Control', shortcut: 'Ctrl+Shift+G', action: () => {} },
        { label: 'Run and Debug', shortcut: 'Ctrl+Shift+D', action: () => {} },
        { type: 'separator' },
        { label: 'Terminal', shortcut: 'Ctrl+`', action: () => {} },
        { label: 'Problems', shortcut: 'Ctrl+Shift+M', action: () => {} },
        { label: 'Output', shortcut: 'Ctrl+Shift+U', action: () => {} }
      ]
    },
    {
      id: 'terminal',
      label: 'Terminal',
      items: [
        { label: 'New Terminal', shortcut: 'Ctrl+Shift+`', action: () => {} },
        { label: 'Split Terminal', shortcut: 'Ctrl+Shift+5', action: () => {}, disabled: true },
        { type: 'separator' },
        { label: 'Kill Terminal', shortcut: '', action: () => {}, disabled: true }
      ]
    },
    {
      id: 'help',
      label: 'Help',
      items: [
        { label: 'Welcome', shortcut: '', action: () => {} },
        { label: 'Documentation', shortcut: '', action: () => {} },
        { type: 'separator' },
        { label: 'About', shortcut: '', action: () => {} }
      ]
    }
  ];

  return (
    <MenuBarContainer theme={theme} onClick={handleMenuClose}>
      {menuItems.map(menu => (
        <MenuContainer key={menu.id}>
          <MenuItem
            theme={theme}
            isActive={activeMenu === menu.id}
            onClick={(e) => {
              e.stopPropagation();
              handleMenuClick(menu.id);
            }}
          >
            {menu.label}
          </MenuItem>
          
          <DropdownMenu theme={theme} isVisible={activeMenu === menu.id}>
            {menu.items.map((item, index) => (
              item.type === 'separator' ? (
                <DropdownSeparator key={index} theme={theme} />
              ) : (
                <DropdownItem
                  key={index}
                  theme={theme}
                  disabled={item.disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!item.disabled && item.action) {
                      item.action();
                    }
                  }}
                >
                  <span>{item.label}</span>
                  {item.shortcut && (
                    <Shortcut theme={theme}>{item.shortcut}</Shortcut>
                  )}
                </DropdownItem>
              )
            ))}
          </DropdownMenu>
        </MenuContainer>
      ))}
    </MenuBarContainer>
  );
};

export default MenuBar;