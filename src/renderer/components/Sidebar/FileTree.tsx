import React, { useState, useRef, useEffect } from 'react';
import { useWorkspace, FileItem } from '../../contexts/WorkspaceContext';
import { useTheme } from '../../contexts/ThemeContext';
import styled from 'styled-components';

const TreeContainer = styled.div<{ theme: any }>`
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  background: ${props => props.theme.colors.surface};
  font-size: 13px;
`;

const TreeItem = styled.div<{ 
  depth: number; 
  isSelected: boolean; 
  isDragOver: boolean; 
  theme: any 
}>`
  display: flex;
  align-items: center;
  padding: 4px 8px 4px ${props => 8 + (props.depth * 16)}px;
  cursor: pointer;
  user-select: none;
  position: relative;
  background: ${props => {
    if (props.isSelected) return props.theme.colors.primary + '20';
    if (props.isDragOver) return props.theme.colors.primary + '10';
    return 'transparent';
  }};
  color: ${props => props.theme.colors.text};
  
  &:hover {
    background: ${props => props.isSelected 
      ? props.theme.colors.primary + '30' 
      : props.theme.colors.hover
    };
  }
  
  &:hover .tree-actions {
    opacity: 1;
  }
`;

const TreeIcon = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-right: 6px;
  color: ${props => props.theme.colors.textSecondary};
  font-size: 12px;
`;

const TreeLabel = styled.span<{ isEditing: boolean }>`
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  
  ${props => props.isEditing && `
    background: transparent;
    border: none;
    outline: none;
    color: inherit;
    font-family: inherit;
    font-size: inherit;
  `}
`;

const TreeActions = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  gap: 2px;
  opacity: 0;
  transition: opacity 0.2s;
  margin-left: 4px;
`;

const ActionButton = styled.button<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  background: none;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  color: ${props => props.theme.colors.textSecondary};
  font-size: 12px;
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    color: ${props => props.theme.colors.text};
  }
`;

const ContextMenu = styled.div<{ theme: any; x: number; y: number }>`
  position: fixed;
  top: ${props => props.y}px;
  left: ${props => props.x}px;
  background: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 4px;
  box-shadow: ${props => props.theme.shadows.medium};
  z-index: 1000;
  min-width: 180px;
  padding: 4px 0;
`;

const ContextMenuItem = styled.div<{ theme: any; disabled?: boolean }>`
  display: flex;
  align-items: center;
  padding: 8px 12px;
  font-size: 13px;
  color: ${props => props.disabled ? props.theme.colors.textSecondary : props.theme.colors.text};
  cursor: ${props => props.disabled ? 'not-allowed' : 'pointer'};
  
  &:hover {
    background: ${props => !props.disabled && props.theme.colors.hover};
  }
  
  .menu-icon {
    margin-right: 8px;
    width: 14px;
    height: 14px;
    font-size: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
`;

const ContextMenuSeparator = styled.div<{ theme: any }>`
  height: 1px;
  background: ${props => props.theme.colors.border};
  margin: 4px 0;
`;

const EmptyState = styled.div<{ theme: any }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  padding: 20px;
  text-align: center;
  color: ${props => props.theme.colors.textSecondary};
`;

interface FileTreeProps {
  onFileSelect?: (filePath: string) => void;
}

export const FileTree: React.FC<FileTreeProps> = ({ onFileSelect }) => {
  const { theme } = useTheme();
  const { workspace, files, selectedFile, setSelectedFile, createFile, createFolder, deleteFile, renameFile } = useWorkspace();
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; item: FileItem } | null>(null);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [dragOverItem, setDragOverItem] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingItem && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingItem]);

  useEffect(() => {
    const handleClickOutside = () => {
      setContextMenu(null);
    };

    if (contextMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [contextMenu]);

  const toggleFolder = (path: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedFolders(newExpanded);
  };

  const handleItemClick = (item: FileItem) => {
    if (item.type === 'directory') {
      toggleFolder(item.path);
    } else {
      setSelectedFile(item.path);
      onFileSelect?.(item.path);
    }
  };

  const handleContextMenu = (e: React.MouseEvent, item: FileItem) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      item
    });
  };

  const getFileIcon = (item: FileItem) => {
    if (item.type === 'directory') {
      return expandedFolders.has(item.path) ? '▼' : '▶';
    }
    
    const ext = item.name.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'js':
      case 'jsx':
      case 'ts':
      case 'tsx':
        return 'JS';
      case 'css':
      case 'scss':
      case 'sass':
        return 'CSS';
      case 'html':
      case 'htm':
        return 'HTML';
      case 'json':
        return 'JSON';
      case 'md':
        return 'MD';
      case 'py':
        return 'PY';
      case 'java':
        return 'JAVA';
      case 'cpp':
      case 'c':
        return 'C++';
      case 'php':
        return 'PHP';
      case 'rb':
        return 'RB';
      case 'go':
        return 'GO';
      case 'rs':
        return 'RS';
      default:
        return 'FILE';
    }
  };

  const handleCreateFile = async (parentPath: string) => {
    try {
      const fileName = prompt('Enter file name:');
      if (fileName) {
        await createFile(parentPath, fileName);
        setExpandedFolders(prev => new Set([...prev, parentPath]));
      }
    } catch (error) {
      console.error('Failed to create file:', error);
    }
    setContextMenu(null);
  };

  const handleCreateFolder = async (parentPath: string) => {
    try {
      const folderName = prompt('Enter folder name:');
      if (folderName) {
        await createFolder(parentPath, folderName);
        setExpandedFolders(prev => new Set([...prev, parentPath]));
      }
    } catch (error) {
      console.error('Failed to create folder:', error);
    }
    setContextMenu(null);
  };

  const handleRename = (item: FileItem) => {
    setEditingItem(item.path);
    setContextMenu(null);
  };

  const handleRenameSubmit = async (item: FileItem, newName: string) => {
    if (newName && newName !== item.name) {
      try {
        await renameFile(item.path, newName);
      } catch (error) {
        console.error('Failed to rename:', error);
      }
    }
    setEditingItem(null);
  };

  const handleDelete = async (item: FileItem) => {
    if (confirm(`Are you sure you want to delete "${item.name}"?`)) {
      try {
        await deleteFile(item.path);
      } catch (error) {
        console.error('Failed to delete:', error);
      }
    }
    setContextMenu(null);
  };

  const handleDragStart = (e: React.DragEvent, item: FileItem) => {
    e.dataTransfer.setData('text/plain', item.path);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, item: FileItem) => {
    if (item.type === 'directory') {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setDragOverItem(item.path);
    }
  };

  const handleDragLeave = () => {
    setDragOverItem(null);
  };

  const handleDrop = async (e: React.DragEvent, targetItem: FileItem) => {
    e.preventDefault();
    const sourcePath = e.dataTransfer.getData('text/plain');
    
    if (sourcePath && targetItem.type === 'directory' && sourcePath !== targetItem.path) {
      try {
        const sourceItem = files.find(f => f.path === sourcePath);
        if (sourceItem) {
          const newPath = `${targetItem.path}/${sourceItem.name}`;
          await renameFile(sourcePath, newPath);
        }
      } catch (error) {
        console.error('Failed to move file:', error);
      }
    }
    
    setDragOverItem(null);
  };

  const renderFileTree = (items: FileItem[], depth = 0): React.ReactNode => {
    return items.map((item) => {
      const isExpanded = expandedFolders.has(item.path);
      const isSelected = selectedFile === item.path;
      const isDragOver = dragOverItem === item.path;
      const isEditing = editingItem === item.path;

      return (
        <React.Fragment key={item.path}>
          <TreeItem
            depth={depth}
            isSelected={isSelected}
            isDragOver={isDragOver}
            theme={theme}
            onClick={() => handleItemClick(item)}
            onContextMenu={(e) => handleContextMenu(e, item)}
            draggable
            onDragStart={(e) => handleDragStart(e, item)}
            onDragOver={(e) => handleDragOver(e, item)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, item)}
          >
            <TreeIcon theme={theme}>
              {item.type === 'directory' ? (isExpanded ? '▼' : '▶') : ''}
            </TreeIcon>
            <TreeIcon theme={theme}>
              {getFileIcon(item)}
            </TreeIcon>
            
            {isEditing ? (
              <input
                ref={editInputRef}
                type="text"
                defaultValue={item.name}
                onBlur={(e) => handleRenameSubmit(item, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleRenameSubmit(item, e.currentTarget.value);
                  } else if (e.key === 'Escape') {
                    setEditingItem(null);
                  }
                }}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'inherit',
                  fontFamily: 'inherit',
                  fontSize: 'inherit'
                }}
              />
            ) : (
              <TreeLabel isEditing={false}>
                {item.name}
              </TreeLabel>
            )}
            
            <TreeActions className="tree-actions" theme={theme}>
              {item.type === 'directory' && (
                <>
                  <ActionButton
                    theme={theme}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCreateFile(item.path);
                    }}
                    title="New File"
                  >
                    +
                  </ActionButton>
                  <ActionButton
                    theme={theme}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCreateFolder(item.path);
                    }}
                    title="New Folder"
                  >
                    F
                  </ActionButton>
                </>
              )}
              <ActionButton
                theme={theme}
                onClick={(e) => {
                  e.stopPropagation();
                  setContextMenu({
                    x: e.clientX,
                    y: e.clientY,
                    item
                  });
                }}
                title="More Actions"
              >
                ⋯
              </ActionButton>
            </TreeActions>
          </TreeItem>
          
          {item.type === 'directory' && isExpanded && item.children && (
            renderFileTree(item.children, depth + 1)
          )}
        </React.Fragment>
      );
    });
  };

  if (!workspace) {
    return (
      <EmptyState theme={theme}>
        <div style={{ fontSize: '24px', marginBottom: '16px', opacity: 0.5 }}>
          No Workspace
        </div>
        <div>Open a folder to see the file tree</div>
      </EmptyState>
    );
  }

  if (!files || files.length === 0) {
    return (
      <EmptyState theme={theme}>
        <div style={{ fontSize: '24px', marginBottom: '16px', opacity: 0.5 }}>
          Empty Folder
        </div>
        <div>This folder is empty</div>
      </EmptyState>
    );
  }

  return (
    <TreeContainer theme={theme}>
      {renderFileTree(files)}
      
      {contextMenu && (
        <ContextMenu theme={theme} x={contextMenu.x} y={contextMenu.y}>
          {contextMenu.item.type === 'directory' && (
            <>
              <ContextMenuItem
                theme={theme}
                onClick={() => handleCreateFile(contextMenu.item.path)}
              >
                <span className="menu-icon">+</span>
                New File
              </ContextMenuItem>
              <ContextMenuItem
                theme={theme}
                onClick={() => handleCreateFolder(contextMenu.item.path)}
              >
                <span className="menu-icon">F</span>
                New Folder
              </ContextMenuItem>
              <ContextMenuSeparator theme={theme} />
            </>
          )}
          
          <ContextMenuItem
            theme={theme}
            onClick={() => handleRename(contextMenu.item)}
          >
            <span className="menu-icon">✎</span>
            Rename
          </ContextMenuItem>
          
          <ContextMenuItem
            theme={theme}
            onClick={() => {
              navigator.clipboard.writeText(contextMenu.item.path);
              setContextMenu(null);
            }}
          >
            <span className="menu-icon">⧉</span>
            Copy Path
          </ContextMenuItem>
          
          <ContextMenuSeparator theme={theme} />
          
          <ContextMenuItem
            theme={theme}
            onClick={() => handleDelete(contextMenu.item)}
          >
            <span className="menu-icon">×</span>
            Delete
          </ContextMenuItem>
        </ContextMenu>
      )}
    </TreeContainer>
  );
};

export default FileTree;