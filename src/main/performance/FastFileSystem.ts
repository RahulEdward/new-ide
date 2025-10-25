import * as fs from 'fs/promises';
import * as path from 'path';
import { EventEmitter } from 'events';
import { performanceManager } from './PerformanceManager';

export interface CachedFile {
  path: string;
  content: string;
  lastModified: number;
  size: number;
}

export class FastFileSystem extends EventEmitter {
  private cache: Map<string, CachedFile> = new Map();
  private maxCacheSize: number = 50 * 1024 * 1024; // 50MB
  private currentCacheSize: number = 0;
  private readQueue: Array<() => Promise<void>> = [];
  private isProcessingQueue: boolean = false;

  constructor() {
    super();
  }

  async readFile(filePath: string, useCache: boolean = true): Promise<string> {
    const startTime = Date.now();

    try {
      // Check cache first
      if (useCache && this.cache.has(filePath)) {
        const cached = this.cache.get(filePath)!;
        
        // Verify file hasn't changed
        const stats = await fs.stat(filePath);
        if (stats.mtimeMs === cached.lastModified) {
          performanceManager.trackFileOperation('read', Date.now() - startTime);
          return cached.content;
        }
      }

      // Read from disk
      const content = await fs.readFile(filePath, 'utf-8');
      const stats = await fs.stat(filePath);

      // Cache if not too large
      if (stats.size < 1024 * 1024) { // Cache files under 1MB
        this.addToCache(filePath, content, stats.mtimeMs, stats.size);
      }

      performanceManager.trackFileOperation('read', Date.now() - startTime);
      return content;
    } catch (error) {
      performanceManager.trackFileOperation('read', Date.now() - startTime);
      throw error;
    }
  }

  async writeFile(filePath: string, content: string): Promise<void> {
    const startTime = Date.now();

    try {
      await fs.writeFile(filePath, content, 'utf-8');
      
      // Update cache
      const stats = await fs.stat(filePath);
      this.addToCache(filePath, content, stats.mtimeMs, stats.size);

      performanceManager.trackFileOperation('write', Date.now() - startTime);
      this.emit('file-written', filePath);
    } catch (error) {
      performanceManager.trackFileOperation('write', Date.now() - startTime);
      throw error;
    }
  }

  async readFileChunked(filePath: string, chunkSize: number = 1024 * 1024): Promise<AsyncGenerator<string>> {
    const self = this;
    
    return (async function* () {
      const fileHandle = await fs.open(filePath, 'r');
      const buffer = Buffer.allocUnsafe(chunkSize);
      
      try {
        let bytesRead = 0;
        do {
          const result = await fileHandle.read(buffer, 0, chunkSize, null);
          bytesRead = result.bytesRead;
          
          if (bytesRead > 0) {
            yield buffer.toString('utf-8', 0, bytesRead);
          }
        } while (bytesRead > 0);
      } finally {
        await fileHandle.close();
      }
    })();
  }

  async readMultipleFiles(filePaths: string[]): Promise<Map<string, string>> {
    const results = new Map<string, string>();
    
    // Read files in parallel (batches of 10)
    const batchSize = 10;
    for (let i = 0; i < filePaths.length; i += batchSize) {
      const batch = filePaths.slice(i, i + batchSize);
      const promises = batch.map(async (filePath) => {
        try {
          const content = await this.readFile(filePath);
          results.set(filePath, content);
        } catch (error) {
          console.error(`Failed to read ${filePath}:`, error);
        }
      });
      
      await Promise.all(promises);
    }

    return results;
  }

  private addToCache(filePath: string, content: string, lastModified: number, size: number): void {
    // Check if adding would exceed cache size
    if (this.currentCacheSize + size > this.maxCacheSize) {
      this.evictOldestEntries(size);
    }

    this.cache.set(filePath, {
      path: filePath,
      content,
      lastModified,
      size,
    });

    this.currentCacheSize += size;
  }

  private evictOldestEntries(requiredSpace: number): void {
    const entries = Array.from(this.cache.entries());
    
    // Sort by last modified (oldest first)
    entries.sort((a, b) => a[1].lastModified - b[1].lastModified);

    let freedSpace = 0;
    for (const [key, value] of entries) {
      if (freedSpace >= requiredSpace) break;
      
      this.cache.delete(key);
      this.currentCacheSize -= value.size;
      freedSpace += value.size;
    }
  }

  clearCache(): void {
    this.cache.clear();
    this.currentCacheSize = 0;
    this.emit('cache-cleared');
  }

  invalidateCache(filePath: string): void {
    const cached = this.cache.get(filePath);
    if (cached) {
      this.cache.delete(filePath);
      this.currentCacheSize -= cached.size;
    }
  }

  getCacheStats(): {
    entries: number;
    size: number;
    maxSize: number;
    hitRate: number;
  } {
    return {
      entries: this.cache.size,
      size: this.currentCacheSize,
      maxSize: this.maxCacheSize,
      hitRate: 0, // TODO: Track cache hits/misses
    };
  }

  async preloadFiles(filePaths: string[]): Promise<void> {
    console.log(`📂 Preloading ${filePaths.length} files...`);
    
    const startTime = Date.now();
    await this.readMultipleFiles(filePaths);
    
    console.log(`✅ Preloaded in ${Date.now() - startTime}ms`);
  }

  // Fast directory scanning
  async scanDirectory(dirPath: string, options?: {
    recursive?: boolean;
    extensions?: string[];
    maxDepth?: number;
  }): Promise<string[]> {
    const files: string[] = [];
    const { recursive = true, extensions, maxDepth = 10 } = options || {};

    const scan = async (currentPath: string, depth: number = 0) => {
      if (depth > maxDepth) return;

      const entries = await fs.readdir(currentPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);

        if (entry.isDirectory() && recursive) {
          await scan(fullPath, depth + 1);
        } else if (entry.isFile()) {
          if (!extensions || extensions.includes(path.extname(entry.name))) {
            files.push(fullPath);
          }
        }
      }
    };

    await scan(dirPath);
    return files;
  }

  // Batch file operations
  async batchWrite(operations: Array<{ path: string; content: string }>): Promise<void> {
    const promises = operations.map(op => this.writeFile(op.path, op.content));
    await Promise.all(promises);
  }

  async batchDelete(filePaths: string[]): Promise<void> {
    const promises = filePaths.map(async (filePath) => {
      try {
        await fs.unlink(filePath);
        this.invalidateCache(filePath);
      } catch (error) {
        console.error(`Failed to delete ${filePath}:`, error);
      }
    });
    
    await Promise.all(promises);
  }
}

export const fastFileSystem = new FastFileSystem();
