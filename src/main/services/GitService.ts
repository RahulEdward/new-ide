import simpleGit, { SimpleGit, StatusResult, LogResult } from 'simple-git';
import { EventEmitter } from 'events';
import * as path from 'path';

export interface GitStatus {
  current: string;
  tracking: string | null;
  ahead: number;
  behind: number;
  staged: string[];
  modified: string[];
  created: string[];
  deleted: string[];
  renamed: string[];
  conflicted: string[];
}

export interface GitCommit {
  hash: string;
  date: string;
  message: string;
  author_name: string;
  author_email: string;
}

export interface GitBranch {
  name: string;
  current: boolean;
  commit: string;
}

export class GitService extends EventEmitter {
  private gitInstances: Map<string, SimpleGit> = new Map();

  private getGitInstance(repoPath: string): SimpleGit {
    if (!this.gitInstances.has(repoPath)) {
      const git = simpleGit(repoPath);
      this.gitInstances.set(repoPath, git);
    }
    return this.gitInstances.get(repoPath)!;
  }

  async isGitRepository(repoPath: string): Promise<boolean> {
    try {
      const git = this.getGitInstance(repoPath);
      await git.status();
      return true;
    } catch (error) {
      return false;
    }
  }

  async initRepository(repoPath: string): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      await git.init();
      this.emit('repository-initialized', repoPath);
    } catch (error) {
      throw new Error(`Failed to initialize Git repository: ${error.message}`);
    }
  }

  async getStatus(repoPath: string): Promise<GitStatus> {
    try {
      const git = this.getGitInstance(repoPath);
      const status: StatusResult = await git.status();

      return {
        current: status.current || 'main',
        tracking: status.tracking || null,
        ahead: status.ahead || 0,
        behind: status.behind || 0,
        staged: status.staged || [],
        modified: status.modified || [],
        created: status.created || [],
        deleted: status.deleted || [],
        renamed: status.renamed || [],
        conflicted: status.conflicted || []
      };
    } catch (error) {
      throw new Error(`Failed to get Git status: ${error.message}`);
    }
  }

  async addFiles(repoPath: string, files: string[]): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      await git.add(files);
      this.emit('files-staged', repoPath, files);
    } catch (error) {
      throw new Error(`Failed to add files: ${error.message}`);
    }
  }

  async addAllFiles(repoPath: string): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      await git.add('.');
      this.emit('all-files-staged', repoPath);
    } catch (error) {
      throw new Error(`Failed to add all files: ${error.message}`);
    }
  }

  async commit(repoPath: string, message: string): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      const result = await git.commit(message);
      this.emit('committed', repoPath, result);
    } catch (error) {
      throw new Error(`Failed to commit: ${error.message}`);
    }
  }

  async push(repoPath: string, remote: string = 'origin', branch?: string): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      if (branch) {
        await git.push(remote, branch);
      } else {
        await git.push();
      }
      this.emit('pushed', repoPath, remote, branch);
    } catch (error) {
      throw new Error(`Failed to push: ${error.message}`);
    }
  }

  async pull(repoPath: string, remote: string = 'origin', branch?: string): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      if (branch) {
        await git.pull(remote, branch);
      } else {
        await git.pull();
      }
      this.emit('pulled', repoPath, remote, branch);
    } catch (error) {
      throw new Error(`Failed to pull: ${error.message}`);
    }
  }

  async getBranches(repoPath: string): Promise<GitBranch[]> {
    try {
      const git = this.getGitInstance(repoPath);
      const branches = await git.branch();
      
      return branches.all.map(branchName => ({
        name: branchName,
        current: branchName === branches.current,
        commit: branches.branches[branchName]?.commit || ''
      }));
    } catch (error) {
      throw new Error(`Failed to get branches: ${error.message}`);
    }
  }

  async createBranch(repoPath: string, branchName: string): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      await git.checkoutLocalBranch(branchName);
      this.emit('branch-created', repoPath, branchName);
    } catch (error) {
      throw new Error(`Failed to create branch: ${error.message}`);
    }
  }

  async switchBranch(repoPath: string, branchName: string): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      await git.checkout(branchName);
      this.emit('branch-switched', repoPath, branchName);
    } catch (error) {
      throw new Error(`Failed to switch branch: ${error.message}`);
    }
  }

  async deleteBranch(repoPath: string, branchName: string, force: boolean = false): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      await git.deleteLocalBranch(branchName, force);
      this.emit('branch-deleted', repoPath, branchName);
    } catch (error) {
      throw new Error(`Failed to delete branch: ${error.message}`);
    }
  }

  async getCommitHistory(repoPath: string, maxCount: number = 50): Promise<GitCommit[]> {
    try {
      const git = this.getGitInstance(repoPath);
      const log: LogResult = await git.log({ maxCount });
      
      return log.all.map(commit => ({
        hash: commit.hash,
        date: commit.date,
        message: commit.message,
        author_name: commit.author_name,
        author_email: commit.author_email
      }));
    } catch (error) {
      throw new Error(`Failed to get commit history: ${error.message}`);
    }
  }

  async getDiff(repoPath: string, filePath?: string): Promise<string> {
    try {
      const git = this.getGitInstance(repoPath);
      if (filePath) {
        return await git.diff([filePath]);
      } else {
        return await git.diff();
      }
    } catch (error) {
      throw new Error(`Failed to get diff: ${error.message}`);
    }
  }

  async unstageFiles(repoPath: string, files: string[]): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      await git.reset(['HEAD', ...files]);
      this.emit('files-unstaged', repoPath, files);
    } catch (error) {
      throw new Error(`Failed to unstage files: ${error.message}`);
    }
  }

  async discardChanges(repoPath: string, files: string[]): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      await git.checkout(['--', ...files]);
      this.emit('changes-discarded', repoPath, files);
    } catch (error) {
      throw new Error(`Failed to discard changes: ${error.message}`);
    }
  }

  async addRemote(repoPath: string, name: string, url: string): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      await git.addRemote(name, url);
      this.emit('remote-added', repoPath, name, url);
    } catch (error) {
      throw new Error(`Failed to add remote: ${error.message}`);
    }
  }

  async removeRemote(repoPath: string, name: string): Promise<void> {
    try {
      const git = this.getGitInstance(repoPath);
      await git.removeRemote(name);
      this.emit('remote-removed', repoPath, name);
    } catch (error) {
      throw new Error(`Failed to remove remote: ${error.message}`);
    }
  }

  async getRemotes(repoPath: string): Promise<Array<{ name: string; refs: { fetch: string; push: string } }>> {
    try {
      const git = this.getGitInstance(repoPath);
      const remotes = await git.getRemotes(true);
      return remotes;
    } catch (error) {
      throw new Error(`Failed to get remotes: ${error.message}`);
    }
  }

  cleanup(): void {
    this.gitInstances.clear();
  }
}