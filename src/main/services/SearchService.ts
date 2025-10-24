import * as fs from 'fs/promises';
import * as path from 'path';
import { EventEmitter } from 'events';
import { Worker } from 'worker_threads';

export interface SearchOptions {
  query: string;
  caseSensitive?: boolean;
  wholeWord?: boolean;
  regex?: boolean;
  include?: string[];
  exclude?: string[];
  maxResults?: number;
  followSymlinks?: boolean;
}

export interface SearchResult {
  filePath: string;
  matches: SearchMatch[];
  totalMatches: number;
}

export interface SearchMatch {
  line: number;
  column: number;
  text: string;
  matchText: string;
  before: string;
  after: string;
}

export interface ReplaceOptions extends SearchOptions {
  replacement: string;
  dryRun?: boolean;
}

export interface ReplaceResult {
  filePath: string;
  replacements: number;
  preview?: string;
}

export class SearchService extends EventEmitter {
  private activeSearches: Map<string, boolean> = new Map();
  private searchWorkers: Map<string, Worker> = new Map();

  constructor() {
    super();
  }

  /**
   * Search across files in a directory
   */
  async search(
    searchPath: string,
    options: SearchOptions
  ): Promise<SearchResult[]> {
    const searchId = this.generateSearchId();
    this.activeSearches.set(searchId, true);

    try {
      const results: SearchResult[] = [];
      const files = await this.getFilesToSearch(searchPath, options);

      let processedFiles = 0;
      const totalFiles = files.length;

      for (const file of files) {
        if (!this.activeSearches.get(searchId)) {
          break; // Search was cancelled
        }

        try {
          const fileResults = await this.searchFile(file, options);
          if (fileResults.totalMatches > 0) {
            results.push(fileResults);
          }

          processedFiles++;
          this.emit('search-progress', {
            searchId,
            processedFiles,
            totalFiles,
            currentFile: file,
          });

          // Check max results
          if (options.maxResults && results.length >= options.maxResults) {
            break;
          }
        } catch (error) {
          // Skip files that can't be read
          console.error(`Error searching file ${file}:`, error);
        }
      }

      this.activeSearches.delete(searchId);
      this.emit('search-complete', { searchId, results });

      return results;
    } catch (error) {
      this.activeSearches.delete(searchId);
      throw new Error(`Search failed: ${error.message}`);
    }
  }

  /**
   * Search using worker thread for better performance
   */
  async searchWithWorker(
    searchPath: string,
    options: SearchOptions
  ): Promise<SearchResult[]> {
    return new Promise((resolve, reject) => {
      const searchId = this.generateSearchId();
      
      // Create worker
      const worker = new Worker(path.join(__dirname, '../workers/search-worker.js'), {
        workerData: { searchPath, options },
      });

      this.searchWorkers.set(searchId, worker);

      const results: SearchResult[] = [];

      worker.on('message', (message) => {
        if (message.type === 'result') {
          results.push(message.data);
        } else if (message.type === 'progress') {
          this.emit('search-progress', { searchId, ...message.data });
        } else if (message.type === 'complete') {
          this.searchWorkers.delete(searchId);
          resolve(results);
        }
      });

      worker.on('error', (error) => {
        this.searchWorkers.delete(searchId);
        reject(error);
      });

      worker.on('exit', (code) => {
        if (code !== 0) {
          this.searchWorkers.delete(searchId);
          reject(new Error(`Worker stopped with exit code ${code}`));
        }
      });
    });
  }

  /**
   * Search and replace across files
   */
  async searchAndReplace(
    searchPath: string,
    options: ReplaceOptions
  ): Promise<ReplaceResult[]> {
    try {
      // First, find all matches
      const searchResults = await this.search(searchPath, options);
      const replaceResults: ReplaceResult[] = [];

      for (const result of searchResults) {
        try {
          const replaceResult = await this.replaceInFile(
            result.filePath,
            options.query,
            options.replacement,
            options
          );
          replaceResults.push(replaceResult);
        } catch (error) {
          console.error(`Error replacing in file ${result.filePath}:`, error);
        }
      }

      this.emit('replace-complete', replaceResults);

      return replaceResults;
    } catch (error) {
      throw new Error(`Replace failed: ${error.message}`);
    }
  }

  /**
   * Cancel active search
   */
  cancelSearch(searchId: string): void {
    this.activeSearches.set(searchId, false);
    
    const worker = this.searchWorkers.get(searchId);
    if (worker) {
      worker.terminate();
      this.searchWorkers.delete(searchId);
    }

    this.emit('search-cancelled', searchId);
  }

  /**
   * Search in a single file
   */
  private async searchFile(
    filePath: string,
    options: SearchOptions
  ): Promise<SearchResult> {
    const content = await fs.readFile(filePath, 'utf-8');
    const lines = content.split('\n');
    const matches: SearchMatch[] = [];

    const searchRegex = this.createSearchRegex(options);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      let match: RegExpExecArray | null;

      while ((match = searchRegex.exec(line)) !== null) {
        const matchText = match[0];
        const column = match.index;

        matches.push({
          line: i + 1,
          column: column + 1,
          text: line,
          matchText,
          before: line.substring(0, column),
          after: line.substring(column + matchText.length),
        });

        // Prevent infinite loop for zero-width matches
        if (match.index === searchRegex.lastIndex) {
          searchRegex.lastIndex++;
        }
      }
    }

    return {
      filePath,
      matches,
      totalMatches: matches.length,
    };
  }

  /**
   * Replace in a single file
   */
  private async replaceInFile(
    filePath: string,
    search: string,
    replacement: string,
    options: ReplaceOptions
  ): Promise<ReplaceResult> {
    const content = await fs.readFile(filePath, 'utf-8');
    const searchRegex = this.createSearchRegex(options);
    
    let replacements = 0;
    const newContent = content.replace(searchRegex, (match) => {
      replacements++;
      return replacement;
    });

    if (!options.dryRun && replacements > 0) {
      await fs.writeFile(filePath, newContent, 'utf-8');
    }

    return {
      filePath,
      replacements,
      preview: options.dryRun ? newContent : undefined,
    };
  }

  /**
   * Get list of files to search
   */
  private async getFilesToSearch(
    searchPath: string,
    options: SearchOptions
  ): Promise<string[]> {
    const files: string[] = [];
    
    const processDirectory = async (dirPath: string) => {
      try {
        const entries = await fs.readdir(dirPath, { withFileTypes: true });

        for (const entry of entries) {
          const fullPath = path.join(dirPath, entry.name);

          // Check exclusions
          if (this.isExcluded(fullPath, options.exclude || [])) {
            continue;
          }

          if (entry.isDirectory()) {
            await processDirectory(fullPath);
          } else if (entry.isFile()) {
            // Check inclusions
            if (this.isIncluded(fullPath, options.include || [])) {
              files.push(fullPath);
            }
          } else if (entry.isSymbolicLink() && options.followSymlinks) {
            const stats = await fs.stat(fullPath);
            if (stats.isDirectory()) {
              await processDirectory(fullPath);
            } else if (stats.isFile()) {
              files.push(fullPath);
            }
          }
        }
      } catch (error) {
        // Skip directories we can't read
        console.error(`Error reading directory ${dirPath}:`, error);
      }
    };

    const stats = await fs.stat(searchPath);
    if (stats.isDirectory()) {
      await processDirectory(searchPath);
    } else {
      files.push(searchPath);
    }

    return files;
  }

  /**
   * Create search regex from options
   */
  private createSearchRegex(options: SearchOptions): RegExp {
    let pattern = options.query;

    if (!options.regex) {
      // Escape special regex characters
      pattern = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    if (options.wholeWord) {
      pattern = `\\b${pattern}\\b`;
    }

    const flags = options.caseSensitive ? 'g' : 'gi';

    return new RegExp(pattern, flags);
  }

  /**
   * Check if path is excluded
   */
  private isExcluded(filePath: string, excludePatterns: string[]): boolean {
    return excludePatterns.some((pattern) => {
      const regex = this.globToRegex(pattern);
      return regex.test(filePath);
    });
  }

  /**
   * Check if path is included
   */
  private isIncluded(filePath: string, includePatterns: string[]): boolean {
    if (includePatterns.length === 0) {
      return true; // Include all if no patterns specified
    }

    return includePatterns.some((pattern) => {
      const regex = this.globToRegex(pattern);
      return regex.test(filePath);
    });
  }

  /**
   * Convert glob pattern to regex
   */
  private globToRegex(pattern: string): RegExp {
    let regexPattern = pattern
      .replace(/\./g, '\\.')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');

    return new RegExp(regexPattern, 'i');
  }

  /**
   * Generate unique search ID
   */
  private generateSearchId(): string {
    return `search-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get active searches
   */
  getActiveSearches(): string[] {
    return Array.from(this.activeSearches.keys()).filter((id) => this.activeSearches.get(id));
  }

  /**
   * Dispose service
   */
  async dispose(): Promise<void> {
    // Cancel all active searches
    for (const searchId of this.activeSearches.keys()) {
      this.cancelSearch(searchId);
    }

    this.activeSearches.clear();
    this.searchWorkers.clear();

    this.emit('disposed');
  }
}
