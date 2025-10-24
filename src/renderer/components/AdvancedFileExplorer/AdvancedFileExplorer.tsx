import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { VariableSizeList as List } from 'react-window';
import AutoSizer from 'react-virtualized-auto-sizer';
import './AdvancedFileExplorer.css';

export interface FileNode {
  id: string;
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  modified?: Date;
  extension?: string;
  children?: FileNode[];
  isExpanded?: boolean;
  depth: number;
  aiSuggestions?: string[];
  relationships?: FileRelationship[];
  dependencies?: string[];
}

export interface FileRelationship {
  type: 'imports' | 'exports' | 'references' | 'extends' | 'implements';
  target: string;
  count: number;
}

export interface FileGroup {
  name: string;
  type: 'component' | 'service' | 'util' | 'test' | 'config' | 'asset' | 'other';
  files: FileNode[];
  icon: string;
  color: string;
}

export interface FileTemplate {
  id: string;
  name: string;
  description: string;
  fileType: string;
  template: string;
  variables: string[];
}

export interface AdvancedFileExplorerProps {
  rootPath: string;
  onFileSelect?: (file: FileNode) => void;
  onFileOpen?: (file: FileNode) => void;
  onAIOrganize?: () => void;
  aiEnabled?: boolean;
}

export const AdvancedFileExplorer: React.FC<AdvancedFileExplorerProps> = ({
  rootPath,
  onFileSelect,
  onFileOpen,
  onAIOrganize,
  aiEnabled = true,
}) => {
  const [files, setFiles] = useState<FileNode[]>([]);
  const [flattenedFiles, setFlattenedFiles] = useState<FileNode[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'tree' | 'grouped' | 'flat'>('tree');
  const [showPreview, setShowPreview] = useState(false);
  const [previewFile, setPreviewFile] = useState<FileNode | null>(null);
  const [draggedFile, setDraggedFile] = useState<FileNode | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; file: FileNode } | null>(null);
  const [fileGroups, setFileGroups] = useState<FileGroup[]>([]);
  const [showDependencyGraph, setShowDependencyGraph] = useState(false);
  const [bulkSelection, setBulkSelection] = useState<Set<string>>(new Set());
  const [isAIOrganizing, setIsAIOrganizing] = useState(false);

  const listRef = useRef<List>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Mock data - in production, this would come from file system
  useEffect(() => {
    loadFiles();
  }, [rootPath]);

  // Flatten tree for virtual scrolling
  useEffect(() => {
    const flattened = flattenTree(files);
    setFlattenedFiles(flattened);
  }, [files]);

  // Group files by type
  useEffect(() => {
    if (viewMode === 'grouped') {
      const groups = groupFilesByType(files);
      setFileGroups(groups);
    }
  }, [files, viewMode]);

  const loadFiles = async () => {
    // Mock file structure
    const mockFiles: FileNode[] = [
      {
        id: '1',
        name: 'src',
        path: '/src',
        type: 'directory',
        depth: 0,
        isExpanded: true,
        children: [
          {
            id: '2',
            name: 'components',
            path: '/src/components',
            type: 'directory',
            depth: 1,
            isExpanded: true,
            children: [
              {
                id: '3',
                name: 'Button.tsx',
                path: '/src/components/Button.tsx',
                type: 'file',
                extension: 'tsx',
                size: 2048,
                modified: new Date(),
                depth: 2,
                aiSuggestions: ['Consider extracting styles to separate file', 'Add prop types documentation'],
                relationships: [
                  { type: 'imports', target: 'React', count: 1 },
                  { type: 'exports', target: 'Button', count: 1 },
                ],
                dependencies: ['react', './Button.css'],
              },
              {
                id: '4',
                name: 'Input.tsx',
                path: '/src/components/Input.tsx',
                type: 'file',
                extension: 'tsx',
                size: 1536,
                modified: new Date(),
                depth: 2,
                relationships: [
                  { type: 'imports', target: 'React', count: 1 },
                ],
                dependencies: ['react'],
              },
            ],
          },
          {
            id: '5',
            name: 'services',
            path: '/src/services',
            type: 'directory',
            depth: 1,
            isExpanded: false,
            children: [
              {
                id: '6',
                name: 'api.ts',
                path: '/src/services/api.ts',
                type: 'file',
                extension: 'ts',
                size: 3072,
                modified: new Date(),
                depth: 2,
                dependencies: ['axios'],
              },
            ],
          },
          {
            id: '7',
            name: 'utils',
            path: '/src/utils',
            type: 'directory',
            depth: 1,
            isExpanded: false,
            children: [
              {
                id: '8',
                name: 'helpers.ts',
                path: '/src/utils/helpers.ts',
                type: 'file',
                extension: 'ts',
                size: 1024,
                modified: new Date(),
                depth: 2,
              },
            ],
          },
        ],
      },
      {
        id: '9',
        name: 'package.json',
        path: '/package.json',
        type: 'file',
        extension: 'json',
        size: 512,
        modified: new Date(),
        depth: 0,
      },
    ];

    setFiles(mockFiles);
  };

  const flattenTree = (nodes: FileNode[], result: FileNode[] = []): FileNode[] => {
    for (const node of nodes) {
      result.push(node);
      if (node.isExpanded && node.children) {
        flattenTree(node.children, result);
      }
    }
    return result;
  };

  const groupFilesByType = (nodes: FileNode[]): FileGroup[] => {
    const groups: Map<string, FileNode[]> = new Map();

    const categorizeFile = (file: FileNode) => {
      if (file.type === 'directory') return;

      const ext = file.extension?.toLowerCase();
      let category = 'other';

      if (['tsx', 'jsx'].includes(ext || '')) category = 'component';
      else if (['ts', 'js'].includes(ext || '') && file.path.includes('service')) category = 'service';
      else if (['ts', 'js'].includes(ext || '') && file.path.includes('util')) category = 'util';
      else if (file.name.includes('.test.') || file.name.includes('.spec.')) category = 'test';
      else if (['json', 'yaml', 'yml', 'env'].includes(ext || '')) category = 'config';
      else if (['png', 'jpg', 'svg', 'css', 'scss'].includes(ext || '')) category = 'asset';

      if (!groups.has(category)) {
        groups.set(category, []);
      }
      groups.get(category)!.push(file);
    };

    const traverse = (nodes: FileNode[]) => {
      for (const node of nodes) {
        categorizeFile(node);
        if (node.children) {
          traverse(node.children);
        }
      }
    };

    traverse(nodes);

    const groupConfigs = {
      component: { name: 'Components', icon: '⚛️', color: '#61dafb' },
      service: { name: 'Services', icon: '🔧', color: '#4caf50' },
      util: { name: 'Utilities', icon: '🛠️', color: '#ff9800' },
      test: { name: 'Tests', icon: '✅', color: '#8bc34a' },
      config: { name: 'Configuration', icon: '⚙️', color: '#9c27b0' },
      asset: { name: 'Assets', icon: '🎨', color: '#e91e63' },
      other: { name: 'Other Files', icon: '📄', color: '#607d8b' },
    };

    return Array.from(groups.entries()).map(([type, files]) => ({
      name: groupConfigs[type as keyof typeof groupConfigs].name,
      type: type as FileGroup['type'],
      files,
      icon: groupConfigs[type as keyof typeof groupConfigs].icon,
      color: groupConfigs[type as keyof typeof groupConfigs].color,
    }));
  };

  const handleFileClick = (file: FileNode) => {
    if (file.type === 'directory') {
      toggleExpand(file.id);
    } else {
      setSelectedFile(file.id);
      onFileSelect?.(file);
    }
  };

  const handleFileDoubleClick = (file: FileNode) => {
    if (file.type === 'file') {
      onFileOpen?.(file);
    }
  };

  const toggleExpand = (fileId: string) => {
    const updateNode = (nodes: FileNode[]): FileNode[] => {
      return nodes.map(node => {
        if (node.id === fileId) {
          return { ...node, isExpanded: !node.isExpanded };
        }
        if (node.children) {
          return { ...node, children: updateNode(node.children) };
        }
        return node;
      });
    };

    setFiles(updateNode(files));
  };

  const handleDragStart = (e: React.DragEvent, file: FileNode) => {
    setDraggedFile(file);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetFile: FileNode) => {
    e.preventDefault();
    if (draggedFile && targetFile.type === 'directory') {
      console.log(`Move ${draggedFile.name} to ${targetFile.name}`);
      // Implement file move logic
    }
    setDraggedFile(null);
  };

  const handleContextMenu = (e: React.MouseEvent, file: FileNode) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, file });
  };

  const handleAIOrganize = async () => {
    setIsAIOrganizing(true);
    // Simulate AI organization
    setTimeout(() => {
      setIsAIOrganizing(false);
      onAIOrganize?.();
    }, 2000);
  };

  const handleBulkOperation = (operation: 'move' | 'delete' | 'rename') => {
    console.log(`Bulk ${operation} on`, Array.from(bulkSelection));
    // Implement bulk operations
  };

  const getFileIcon = (file: FileNode): string => {
    if (file.type === 'directory') {
      return file.isExpanded ? '📂' : '📁';
    }

    const ext = file.extension?.toLowerCase();
    const iconMap: Record<string, string> = {
      tsx: '⚛️',
      jsx: '⚛️',
      ts: '🔷',
      js: '🟨',
      json: '📋',
      css: '🎨',
      scss: '🎨',
      html: '🌐',
      md: '📝',
      png: '🖼️',
      jpg: '🖼️',
      svg: '🎨',
    };

    return iconMap[ext || ''] || '📄';
  };

  const getItemSize = (index: number) => {
    return 28; // Height of each item
  };

  const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => {
    const file = flattenedFiles[index];
    const isSelected = selectedFile === file.id;
    const isBulkSelected = bulkSelection.has(file.id);

    return (
      <div
        style={style}
        className={`file-item ${isSelected ? 'selected' : ''} ${isBulkSelected ? 'bulk-selected' : ''}`}
        onClick={() => handleFileClick(file)}
        onDoubleClick={() => handleFileDoubleClick(file)}
        onContextMenu={(e) => handleContextMenu(e, file)}
        draggable
        onDragStart={(e) => handleDragStart(e, file)}
        onDragOver={handleDragOver}
        onDrop={(e) => handleDrop(e, file)}
      >
        <div className="file-item-content" style={{ paddingLeft: `${file.depth * 20}px` }}>
          {file.type === 'directory' && (
            <span className="chevron">{file.isExpanded ? '▼' : '▶'}</span>
          )}
          <span className="file-icon">{getFileIcon(file)}</span>
          <span className="file-name">{file.name}</span>
          {file.aiSuggestions && file.aiSuggestions.length > 0 && (
            <span className="ai-badge" title={file.aiSuggestions.join('\n')}>
              AI
            </span>
          )}
          {file.size && (
            <span className="file-size">{formatFileSize(file.size)}</span>
          )}
        </div>
      </div>
    );
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="advanced-file-explorer">
      {/* Header */}
      <div className="explorer-header">
        <div className="header-title">
          <span className="title-icon">📁</span>
          <span className="title-text">EXPLORER</span>
        </div>
        <div className="header-actions">
          {aiEnabled && (
            <button
              className="action-btn ai-organize"
              onClick={handleAIOrganize}
              disabled={isAIOrganizing}
              title="AI-Powered Organization"
            >
              {isAIOrganizing ? '⏳' : '🤖'}
            </button>
          )}
          <button
            className="action-btn"
            onClick={() => setViewMode(viewMode === 'tree' ? 'grouped' : 'tree')}
            title="Toggle View Mode"
          >
            {viewMode === 'tree' ? '📊' : '🌳'}
          </button>
          <button
            className="action-btn"
            onClick={() => setShowDependencyGraph(!showDependencyGraph)}
            title="Dependency Graph"
          >
            🔗
          </button>
          <button className="action-btn" title="New File">
            ➕
          </button>
          <button className="action-btn" title="Refresh">
            🔄
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="explorer-search">
        <input
          ref={searchInputRef}
          type="text"
          placeholder="Search files (semantic search enabled)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
        <span className="search-icon">🔍</span>
      </div>

      {/* Bulk Actions */}
      {bulkSelection.size > 0 && (
        <div className="bulk-actions">
          <span className="bulk-count">{bulkSelection.size} selected</span>
          <button onClick={() => handleBulkOperation('move')}>Move</button>
          <button onClick={() => handleBulkOperation('rename')}>Rename</button>
          <button onClick={() => handleBulkOperation('delete')}>Delete</button>
          <button onClick={() => setBulkSelection(new Set())}>Clear</button>
        </div>
      )}

      {/* File List with Virtual Scrolling */}
      <div className="explorer-content">
        {viewMode === 'tree' && (
          <AutoSizer>
            {({ height, width }) => (
              <List
                ref={listRef}
                height={height}
                itemCount={flattenedFiles.length}
                itemSize={getItemSize}
                width={width}
              >
                {Row}
              </List>
            )}
          </AutoSizer>
        )}

        {viewMode === 'grouped' && (
          <div className="grouped-view">
            {fileGroups.map((group) => (
              <div key={group.type} className="file-group">
                <div className="group-header" style={{ borderLeftColor: group.color }}>
                  <span className="group-icon">{group.icon}</span>
                  <span className="group-name">{group.name}</span>
                  <span className="group-count">({group.files.length})</span>
                </div>
                <div className="group-files">
                  {group.files.map((file) => (
                    <div
                      key={file.id}
                      className={`file-item ${selectedFile === file.id ? 'selected' : ''}`}
                      onClick={() => handleFileClick(file)}
                      onDoubleClick={() => handleFileDoubleClick(file)}
                    >
                      <span className="file-icon">{getFileIcon(file)}</span>
                      <span className="file-name">{file.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Preview Panel */}
      {showPreview && previewFile && (
        <div className="preview-panel">
          <div className="preview-header">
            <span className="preview-title">Preview: {previewFile.name}</span>
            <button onClick={() => setShowPreview(false)}>✕</button>
          </div>
          <div className="preview-content">
            {/* Preview content based on file type */}
            <p>Preview for {previewFile.extension} files</p>
          </div>
        </div>
      )}

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="context-menu"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={() => setContextMenu(null)}
        >
          <div className="context-menu-item">Open</div>
          <div className="context-menu-item">Open in New Tab</div>
          <div className="context-menu-separator" />
          <div className="context-menu-item">Rename</div>
          <div className="context-menu-item">Delete</div>
          <div className="context-menu-item">Copy Path</div>
          <div className="context-menu-separator" />
          {aiEnabled && (
            <>
              <div className="context-menu-item ai-item">AI: Suggest Improvements</div>
              <div className="context-menu-item ai-item">AI: Generate Tests</div>
              <div className="context-menu-item ai-item">AI: Refactor</div>
              <div className="context-menu-separator" />
            </>
          )}
          <div className="context-menu-item">Show Dependencies</div>
          <div className="context-menu-item">Show Relationships</div>
        </div>
      )}
    </div>
  );
};

export default AdvancedFileExplorer;
