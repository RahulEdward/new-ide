import * as fs from 'fs/promises';
import * as path from 'path';
import * as chokidar from 'chokidar';
import { EventEmitter } from 'events';

export interface FileSystemItem {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  modified?: Date;
  children?: FileSystemItem[];
}

export class FileSystemService extends EventEmitter {
  private watchers: Map<string, chokidar.FSWatcher> = new Map();

  async readFile(filePath: string): Promise<string> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return content;
    } catch (error) {
      throw new Error(`Failed to read file: ${error.message}`);
    }
  }

  async writeFile(filePath: string, content: string): Promise<void> {
    try {
      // Ensure directory exists
      const dir = path.dirname(filePath);
      await fs.mkdir(dir, { recursive: true });
      
      await fs.writeFile(filePath, content, 'utf-8');
    } catch (error) {
      throw new Error(`Failed to write file: ${error.message}`);
    }
  }

  async readDirectory(dirPath: string): Promise<FileSystemItem[]> {
    try {
      const items = await fs.readdir(dirPath, { withFileTypes: true });
      const result: FileSystemItem[] = [];

      for (const item of items) {
        const itemPath = path.join(dirPath, item.name);
        const stats = await fs.stat(itemPath);
        
        const fsItem: FileSystemItem = {
          name: item.name,
          path: itemPath,
          type: item.isDirectory() ? 'directory' : 'file',
          size: stats.size,
          modified: stats.mtime
        };

        // If it's a directory, optionally load children
        if (item.isDirectory()) {
          try {
            fsItem.children = await this.readDirectory(itemPath);
          } catch (error) {
            // Skip directories we can't read
            fsItem.children = [];
          }
        }

        result.push(fsItem);
      }

      return result.sort((a, b) => {
        // Directories first, then files
        if (a.type !== b.type) {
          return a.type === 'directory' ? -1 : 1;
        }
        return a.name.localeCompare(b.name);
      });
    } catch (error) {
      throw new Error(`Failed to read directory: ${error.message}`);
    }
  }

  async watchDirectory(dirPath: string): Promise<void> {
    try {
      // Stop existing watcher if any
      if (this.watchers.has(dirPath)) {
        await this.watchers.get(dirPath)?.close();
      }

      const watcher = chokidar.watch(dirPath, {
        ignored: /(^|[\/\\])\../, // ignore dotfiles
        persistent: true,
        ignoreInitial: true
      });

      watcher
        .on('add', (filePath) => {
          this.emit('file-added', filePath);
        })
        .on('change', (filePath) => {
          this.emit('file-changed', filePath);
        })
        .on('unlink', (filePath) => {
          this.emit('file-deleted', filePath);
        })
        .on('addDir', (dirPath) => {
          this.emit('directory-added', dirPath);
        })
        .on('unlinkDir', (dirPath) => {
          this.emit('directory-deleted', dirPath);
        })
        .on('error', (error) => {
          this.emit('watch-error', error);
        });

      this.watchers.set(dirPath, watcher);
    } catch (error) {
      throw new Error(`Failed to watch directory: ${error.message}`);
    }
  }

  async stopWatching(dirPath: string): Promise<void> {
    const watcher = this.watchers.get(dirPath);
    if (watcher) {
      await watcher.close();
      this.watchers.delete(dirPath);
    }
  }

  async createFile(filePath: string, content: string = ''): Promise<void> {
    await this.writeFile(filePath, content);
  }

  async createDirectory(dirPath: string): Promise<void> {
    try {
      await fs.mkdir(dirPath, { recursive: true });
    } catch (error) {
      throw new Error(`Failed to create directory: ${error.message}`);
    }
  }

  async deleteFile(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }

  async deleteDirectory(dirPath: string): Promise<void> {
    try {
      await fs.rmdir(dirPath, { recursive: true });
    } catch (error) {
      throw new Error(`Failed to delete directory: ${error.message}`);
    }
  }

  async renameItem(oldPath: string, newPath: string): Promise<void> {
    try {
      await fs.rename(oldPath, newPath);
    } catch (error) {
      throw new Error(`Failed to rename item: ${error.message}`);
    }
  }

  async getFileStats(filePath: string): Promise<any> {
    try {
      const stats = await fs.stat(filePath);
      return {
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        accessed: stats.atime,
        isDirectory: stats.isDirectory(),
        isFile: stats.isFile()
      };
    } catch (error) {
      throw new Error(`Failed to get file stats: ${error.message}`);
    }
  }
}