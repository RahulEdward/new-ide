import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface GitStatus {
  current: string;
  tracking?: string;
  ahead: number;
  behind: number;
  staged: string[];
  modified: string[];
  untracked: string[];
  conflicted: string[];
  deleted: string[];
}

export interface GitCommit {
  hash: string;
  date: string;
  message: string;
  author: string;
  email: string;
}

export interface GitBranch {
  name: string;
  current: boolean;
  remote?: string;
}

export interface GitRemote {
  name: string;
  url: string;
}

export interface GitDiff {
  file: string;
  additions: number;
  deletions: number;
  changes: string;
}

interface GitContextType {
  status: GitStatus | null;
  branches: GitBranch[];
  remotes: GitRemote[];
  commits: GitCommit[];
  isRepository: boolean;
  isLoading: boolean;
  error: string | null;
  
  // Repository operations
  initRepository: (path: string) => Promise<void>;
  cloneRepository: (url: string, path: string) => Promise<void>;
  
  // Status operations
  refreshStatus: () => Promise<void>;
  
  // Staging operations
  stageFile: (filePath: string) => Promise<void>;
  unstageFile: (filePath: string) => Promise<void>;
  stageAll: () => Promise<void>;
  unstageAll: () => Promise<void>;
  discardChanges: (filePath: string) => Promise<void>;
  
  // Commit operations
  commit: (message: string) => Promise<void>;
  
  // Branch operations
  createBranch: (branchName: string) => Promise<void>;
  switchBranch: (branchName: string) => Promise<void>;
  deleteBranch: (branchName: string) => Promise<void>;
  mergeBranch: (branchName: string) => Promise<void>;
  
  // Remote operations
  push: (remote?: string, branch?: string) => Promise<void>;
  pull: (remote?: string, branch?: string) => Promise<void>;
  fetch: (remote?: string) => Promise<void>;
  addRemote: (name: string, url: string) => Promise<void>;
  removeRemote: (name: string) => Promise<void>;
  
  // History operations
  getCommitHistory: (limit?: number) => Promise<void>;
  getDiff: (filePath?: string, staged?: boolean) => Promise<GitDiff[]>;
}

const GitContext = createContext<GitContextType | undefined>(undefined);

interface GitProviderProps {
  children: ReactNode;
}

export const GitProvider: React.FC<GitProviderProps> = ({ children }) => {
  const [status, setStatus] = useState<GitStatus | null>(null);
  const [branches, setBranches] = useState<GitBranch[]>([]);
  const [remotes, setRemotes] = useState<GitRemote[]>([]);
  const [commits, setCommits] = useState<GitCommit[]>([]);
  const [isRepository, setIsRepository] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { electronAPI } = window;

  useEffect(() => {
    // Check if current workspace is a git repository
    checkRepository();
  }, []);

  const checkRepository = async (): Promise<void> => {
    try {
      const repoStatus = await electronAPI.git.getStatus();
      setIsRepository(true);
      setStatus(repoStatus);
      await Promise.all([
        loadBranches(),
        loadRemotes(),
        getCommitHistory(20)
      ]);
    } catch (error) {
      setIsRepository(false);
      setStatus(null);
      setBranches([]);
      setRemotes([]);
      setCommits([]);
    }
  };

  const loadBranches = async (): Promise<void> => {
    try {
      const branchList = await electronAPI.git.getBranches();
      setBranches(branchList);
    } catch (error) {
      console.error('Failed to load branches:', error);
    }
  };

  const loadRemotes = async (): Promise<void> => {
    try {
      const remoteList = await electronAPI.git.getRemotes();
      setRemotes(remoteList);
    } catch (error) {
      console.error('Failed to load remotes:', error);
    }
  };

  const handleError = (error: any, operation: string): void => {
    console.error(`Git ${operation} failed:`, error);
    setError(`${operation} failed: ${error.message || error}`);
    setTimeout(() => setError(null), 5000);
  };

  const initRepository = async (path: string): Promise<void> => {
    try {
      setIsLoading(true);
      await electronAPI.git.init(path);
      await checkRepository();
    } catch (error) {
      handleError(error, 'init');
    } finally {
      setIsLoading(false);
    }
  };

  const cloneRepository = async (url: string, path: string): Promise<void> => {
    try {
      setIsLoading(true);
      await electronAPI.git.clone(url, path);
      await checkRepository();
    } catch (error) {
      handleError(error, 'clone');
    } finally {
      setIsLoading(false);
    }
  };

  const refreshStatus = async (): Promise<void> => {
    try {
      const newStatus = await electronAPI.git.getStatus();
      setStatus(newStatus);
    } catch (error) {
      handleError(error, 'status refresh');
    }
  };

  const stageFile = async (filePath: string): Promise<void> => {
    try {
      await electronAPI.git.add([filePath]);
      await refreshStatus();
    } catch (error) {
      handleError(error, 'stage file');
    }
  };

  const unstageFile = async (filePath: string): Promise<void> => {
    try {
      await electronAPI.git.unstage([filePath]);
      await refreshStatus();
    } catch (error) {
      handleError(error, 'unstage file');
    }
  };

  const stageAll = async (): Promise<void> => {
    try {
      await electronAPI.git.add(['.']);
      await refreshStatus();
    } catch (error) {
      handleError(error, 'stage all');
    }
  };

  const unstageAll = async (): Promise<void> => {
    try {
      await electronAPI.git.unstage(['.']);
      await refreshStatus();
    } catch (error) {
      handleError(error, 'unstage all');
    }
  };

  const discardChanges = async (filePath: string): Promise<void> => {
    try {
      await electronAPI.git.discard([filePath]);
      await refreshStatus();
    } catch (error) {
      handleError(error, 'discard changes');
    }
  };

  const commit = async (message: string): Promise<void> => {
    try {
      await electronAPI.git.commit(message);
      await Promise.all([refreshStatus(), getCommitHistory(20)]);
    } catch (error) {
      handleError(error, 'commit');
    }
  };

  const createBranch = async (branchName: string): Promise<void> => {
    try {
      await electronAPI.git.createBranch(branchName);
      await loadBranches();
    } catch (error) {
      handleError(error, 'create branch');
    }
  };

  const switchBranch = async (branchName: string): Promise<void> => {
    try {
      await electronAPI.git.switchBranch(branchName);
      await Promise.all([loadBranches(), refreshStatus()]);
    } catch (error) {
      handleError(error, 'switch branch');
    }
  };

  const deleteBranch = async (branchName: string): Promise<void> => {
    try {
      await electronAPI.git.deleteBranch(branchName);
      await loadBranches();
    } catch (error) {
      handleError(error, 'delete branch');
    }
  };

  const mergeBranch = async (branchName: string): Promise<void> => {
    try {
      await electronAPI.git.merge(branchName);
      await Promise.all([refreshStatus(), getCommitHistory(20)]);
    } catch (error) {
      handleError(error, 'merge branch');
    }
  };

  const push = async (remote?: string, branch?: string): Promise<void> => {
    try {
      setIsLoading(true);
      await electronAPI.git.push(remote, branch);
      await refreshStatus();
    } catch (error) {
      handleError(error, 'push');
    } finally {
      setIsLoading(false);
    }
  };

  const pull = async (remote?: string, branch?: string): Promise<void> => {
    try {
      setIsLoading(true);
      await electronAPI.git.pull(remote, branch);
      await Promise.all([refreshStatus(), getCommitHistory(20)]);
    } catch (error) {
      handleError(error, 'pull');
    } finally {
      setIsLoading(false);
    }
  };

  const fetch = async (remote?: string): Promise<void> => {
    try {
      setIsLoading(true);
      await electronAPI.git.fetch(remote);
      await refreshStatus();
    } catch (error) {
      handleError(error, 'fetch');
    } finally {
      setIsLoading(false);
    }
  };

  const addRemote = async (name: string, url: string): Promise<void> => {
    try {
      await electronAPI.git.addRemote(name, url);
      await loadRemotes();
    } catch (error) {
      handleError(error, 'add remote');
    }
  };

  const removeRemote = async (name: string): Promise<void> => {
    try {
      await electronAPI.git.removeRemote(name);
      await loadRemotes();
    } catch (error) {
      handleError(error, 'remove remote');
    }
  };

  const getCommitHistory = async (limit?: number): Promise<void> => {
    try {
      const history = await electronAPI.git.getCommitHistory(limit);
      setCommits(history);
    } catch (error) {
      handleError(error, 'get commit history');
    }
  };

  const getDiff = async (filePath?: string, staged?: boolean): Promise<GitDiff[]> => {
    try {
      return await electronAPI.git.getDiff(filePath, staged);
    } catch (error) {
      handleError(error, 'get diff');
      return [];
    }
  };

  const contextValue: GitContextType = {
    status,
    branches,
    remotes,
    commits,
    isRepository,
    isLoading,
    error,
    initRepository,
    cloneRepository,
    refreshStatus,
    stageFile,
    unstageFile,
    stageAll,
    unstageAll,
    discardChanges,
    commit,
    createBranch,
    switchBranch,
    deleteBranch,
    mergeBranch,
    push,
    pull,
    fetch,
    addRemote,
    removeRemote,
    getCommitHistory,
    getDiff
  };

  return (
    <GitContext.Provider value={contextValue}>
      {children}
    </GitContext.Provider>
  );
};

export const useGit = (): GitContextType => {
  const context = useContext(GitContext);
  if (!context) {
    throw new Error('useGit must be used within a GitProvider');
  }
  return context;
};