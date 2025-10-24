import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface FileItem {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  modified?: Date;
  children?: FileItem[];
  isExpanded?: boolean;
}

export interface OpenFile {
  path: string;
  name: string;
  content: string;
  isDirty: boolean;
  language: string;
}

export interface Workspace {
  rootPath: string | null;
  name: string | null;
  files: FileItem[];
  openFiles: OpenFile[];
  activeFile: string | null;
}

interface WorkspaceContextType {
  workspace: Workspace;
  openFile: (filePath: string) => Promise<void>;
  closeFile: (filePath: string) => void;
  saveFile: (filePath: string, content?: string) => Promise<void>;
  saveAllFiles: () => Promise<void>;
  setActiveFile: (filePath: string) => void;
  updateFileContent: (filePath: string, content: string) => void;
  openWorkspace: (folderPath: string) => Promise<void>;
  closeWorkspace: () => void;
  refreshWorkspace: () => Promise<void>;
  createFile: (parentPath: string, fileName: string) => Promise<void>;
  createFolder: (parentPath: string, folderName: string) => Promise<void>;
  deleteItem: (itemPath: string) => Promise<void>;
  renameItem: (oldPath: string, newPath: string) => Promise<void>;
  toggleDirectory: (dirPath: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

interface WorkspaceProviderProps {
  children: ReactNode;
}

export const WorkspaceProvider: React.FC<WorkspaceProviderProps> = ({ children }) => {
  const [workspace, setWorkspace] = useState<Workspace>({
    rootPath: null,
    name: null,
    files: [],
    openFiles: [],
    activeFile: null
  });

  const { electronAPI } = window;

  useEffect(() => {
    // Load workspace from localStorage
    const savedWorkspace = localStorage.getItem('ide-workspace');
    if (savedWorkspace) {
      try {
        const parsed = JSON.parse(savedWorkspace);
        if (parsed.rootPath) {
          openWorkspace(parsed.rootPath);
        }
      } catch (error) {
        console.error('Failed to load saved workspace:', error);
      }
    }
  }, []);

  const getFileLanguage = (filePath: string): string => {
    const extension = filePath.split('.').pop()?.toLowerCase();
    const languageMap: Record<string, string> = {
      'js': 'javascript',
      'jsx': 'javascript',
      'ts': 'typescript',
      'tsx': 'typescript',
      'py': 'python',
      'java': 'java',
      'c': 'c',
      'cpp': 'cpp',
      'cs': 'csharp',
      'php': 'php',
      'rb': 'ruby',
      'go': 'go',
      'rs': 'rust',
      'html': 'html',
      'css': 'css',
      'scss': 'scss',
      'sass': 'sass',
      'less': 'less',
      'json': 'json',
      'xml': 'xml',
      'yaml': 'yaml',
      'yml': 'yaml',
      'md': 'markdown',
      'sql': 'sql',
      'sh': 'shell',
      'bash': 'shell',
      'ps1': 'powershell',
      'dockerfile': 'dockerfile'
    };
    return languageMap[extension || ''] || 'plaintext';
  };

  const openFile = async (filePath: string): Promise<void> => {
    try {
      // Check if file is already open
      const existingFile = workspace.openFiles.find(f => f.path === filePath);
      if (existingFile) {
        setActiveFile(filePath);
        return;
      }

      // Read file content
      const content = await electronAPI.fs.readFile(filePath);
      const fileName = filePath.split(/[/\\]/).pop() || '';
      const language = getFileLanguage(filePath);

      const newFile: OpenFile = {
        path: filePath,
        name: fileName,
        content,
        isDirty: false,
        language
      };

      setWorkspace(prev => ({
        ...prev,
        openFiles: [...prev.openFiles, newFile],
        activeFile: filePath
      }));
    } catch (error) {
      console.error('Failed to open file:', error);
    }
  };

  const closeFile = (filePath: string): void => {
    setWorkspace(prev => {
      const newOpenFiles = prev.openFiles.filter(f => f.path !== filePath);
      let newActiveFile = prev.activeFile;

      // If closing the active file, switch to another open file
      if (prev.activeFile === filePath) {
        if (newOpenFiles.length > 0) {
          const currentIndex = prev.openFiles.findIndex(f => f.path === filePath);
          const nextIndex = Math.min(currentIndex, newOpenFiles.length - 1);
          newActiveFile = newOpenFiles[nextIndex]?.path || null;
        } else {
          newActiveFile = null;
        }
      }

      return {
        ...prev,
        openFiles: newOpenFiles,
        activeFile: newActiveFile
      };
    });
  };

  const saveFile = async (filePath: string, content?: string): Promise<void> => {
    try {
      const file = workspace.openFiles.find(f => f.path === filePath);
      if (!file) return;

      const contentToSave = content !== undefined ? content : file.content;
      await electronAPI.fs.writeFile(filePath, contentToSave);

      setWorkspace(prev => ({
        ...prev,
        openFiles: prev.openFiles.map(f =>
          f.path === filePath
            ? { ...f, content: contentToSave, isDirty: false }
            : f
        )
      }));
    } catch (error) {
      console.error('Failed to save file:', error);
    }
  };

  const saveAllFiles = async (): Promise<void> => {
    const dirtyFiles = workspace.openFiles.filter(f => f.isDirty);
    await Promise.all(dirtyFiles.map(f => saveFile(f.path)));
  };

  const setActiveFile = (filePath: string): void => {
    setWorkspace(prev => ({
      ...prev,
      activeFile: filePath
    }));
  };

  const updateFileContent = (filePath: string, content: string): void => {
    setWorkspace(prev => ({
      ...prev,
      openFiles: prev.openFiles.map(f =>
        f.path === filePath
          ? { ...f, content, isDirty: f.content !== content }
          : f
      )
    }));
  };

  const openWorkspace = async (folderPath: string): Promise<void> => {
    try {
      const files = await electronAPI.fs.readDirectory(folderPath);
      const workspaceName = folderPath.split(/[/\\]/).pop() || 'Workspace';

      setWorkspace(prev => ({
        ...prev,
        rootPath: folderPath,
        name: workspaceName,
        files: files.map(file => ({ ...file, isExpanded: false }))
      }));

      // Save workspace to localStorage
      localStorage.setItem('ide-workspace', JSON.stringify({ rootPath: folderPath }));

      // Start watching the directory
      await electronAPI.fs.watchDirectory(folderPath);
    } catch (error) {
      console.error('Failed to open workspace:', error);
    }
  };

  const closeWorkspace = (): void => {
    setWorkspace({
      rootPath: null,
      name: null,
      files: [],
      openFiles: [],
      activeFile: null
    });
    localStorage.removeItem('ide-workspace');
  };

  const refreshWorkspace = async (): Promise<void> => {
    if (workspace.rootPath) {
      await openWorkspace(workspace.rootPath);
    }
  };

  const createFile = async (parentPath: string, fileName: string): Promise<void> => {
    try {
      const filePath = `${parentPath}/${fileName}`;
      await electronAPI.fs.writeFile(filePath, '');
      await refreshWorkspace();
    } catch (error) {
      console.error('Failed to create file:', error);
    }
  };

  const createFolder = async (parentPath: string, folderName: string): Promise<void> => {
    try {
      const folderPath = `${parentPath}/${folderName}`;
      await electronAPI.fs.createDirectory(folderPath);
      await refreshWorkspace();
    } catch (error) {
      console.error('Failed to create folder:', error);
    }
  };

  const deleteItem = async (itemPath: string): Promise<void> => {
    try {
      // Close file if it's open
      const openFile = workspace.openFiles.find(f => f.path === itemPath);
      if (openFile) {
        closeFile(itemPath);
      }

      // Delete the item
      await electronAPI.fs.deleteFile(itemPath);
      await refreshWorkspace();
    } catch (error) {
      console.error('Failed to delete item:', error);
    }
  };

  const renameItem = async (oldPath: string, newPath: string): Promise<void> => {
    try {
      await electronAPI.fs.renameItem(oldPath, newPath);
      
      // Update open files if necessary
      setWorkspace(prev => ({
        ...prev,
        openFiles: prev.openFiles.map(f =>
          f.path === oldPath
            ? { ...f, path: newPath, name: newPath.split(/[/\\]/).pop() || '' }
            : f
        ),
        activeFile: prev.activeFile === oldPath ? newPath : prev.activeFile
      }));

      await refreshWorkspace();
    } catch (error) {
      console.error('Failed to rename item:', error);
    }
  };

  const toggleDirectory = (dirPath: string): void => {
    const toggleInFiles = (files: FileItem[]): FileItem[] => {
      return files.map(file => {
        if (file.path === dirPath && file.type === 'directory') {
          return { ...file, isExpanded: !file.isExpanded };
        }
        if (file.children) {
          return { ...file, children: toggleInFiles(file.children) };
        }
        return file;
      });
    };

    setWorkspace(prev => ({
      ...prev,
      files: toggleInFiles(prev.files)
    }));
  };

  const contextValue: WorkspaceContextType = {
    workspace,
    openFile,
    closeFile,
    saveFile,
    saveAllFiles,
    setActiveFile,
    updateFileContent,
    openWorkspace,
    closeWorkspace,
    refreshWorkspace,
    createFile,
    createFolder,
    deleteItem,
    renameItem,
    toggleDirectory
  };

  return (
    <WorkspaceContext.Provider value={contextValue}>
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = (): WorkspaceContextType => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};