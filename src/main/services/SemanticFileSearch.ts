import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ClaudeAPIClient } from '../ai/ClaudeAPIClient';

export interface SearchResult {
  file: string;
  score: number;
  matches: SearchMatch[];
  context: string;
  reasoning: string;
}

export interface SearchMatch {
  line: number;
  column: number;
  text: string;
  matchType: 'exact' | 'semantic' | 'fuzzy';
}

export interface SemanticSearchOptions {
  query: string;
  searchPath: string;
  includeContent?: boolean;
  maxResults?: number;
  fileTypes?: string[];
  semanticThreshold?: number;
}

/**
 * Semantic File Search with AI Understanding
 */
export class SemanticFileSearch extends EventEmitter {
  private fileIndex: Map<string, FileIndexEntry> = new Map();
  private isIndexing: boolean = false;

  constructor(private claudeClient: ClaudeAPIClient) {
    super();
  }

  /**
   * Perform semantic search across files
   */
  async search(options: SemanticSearchOptions): Promise<SearchResult[]> {
    try {
      this.emit('search-started', options);

      // Ensure files are indexed
      if (this.fileIndex.size === 0) {
        await this.indexFiles(options.searchPath);
      }

      // Get relevant files using AI
      const relevantFiles = await this.findRelevantFiles(options);

      // Search within files
      const results: SearchResult[] = [];
      for (const file of relevantFiles) {
        const fileResults = await this.searchInFile(file, options);
        if (fileResults) {
          results.push(fileResults);
        }
      }

      // Sort by score
      results.sort((a, b) => b.score - a.score);

      // Limit results
      const limitedResults = results.slice(0, options.maxResults || 20);

      this.emit('search-completed', { query: options.query, results: limitedResults });

      return limitedResults;
    } catch (error: any) {
      this.emit('search-error', error);
      throw new Error(`Semantic search failed: ${error.message}`);
    }
  }

  /**
   * Index files for faster searching
   */
  async indexFiles(searchPath: string): Promise<void> {
    if (this.isIndexing) return;

    this.isIndexing = true;
    this.emit('indexing-started', { path: searchPath });

    try {
      const files = await this.getAllFiles(searchPath);
      let indexed = 0;

      for (const file of files) {
        try {
          const entry = await this.indexFile(file);
          this.fileIndex.set(file, entry);
          indexed++;

          if (indexed % 10 === 0) {
            this.emit('indexing-progress', { indexed, total: files.length });
          }
        } catch (error) {
          // Skip files that can't be indexed
        }
      }

      this.emit('indexing-completed', { indexed, total: files.length });
    } finally {
      this.isIndexing = false;
    }
  }

  /**
   * Find relevant files using AI understanding
   */
  private async findRelevantFiles(options: SemanticSearchOptions): Promise<string[]> {
    const allFiles = Array.from(this.fileIndex.keys());

    // Filter by file type if specified
    let candidateFiles = allFiles;
    if (options.fileTypes && options.fileTypes.length > 0) {
      candidateFiles = allFiles.filter(file => {
        const ext = path.extname(file).substring(1);
        return options.fileTypes!.includes(ext);
      });
    }

    // Use AI to understand query intent and find relevant files
    const systemPrompt = `You are a file search expert. Analyze the search query and determine which files are most relevant based on their names, paths, and purposes.`;

    const filesList = candidateFiles.slice(0, 100).map(f => ({
      path: f,
      name: path.basename(f),
      dir: path.dirname(f),
      type: this.fileIndex.get(f)?.type || 'unknown',
    }));

    const messages = [
      {
        role: 'user' as const,
        content: `Search query: "${options.query}"\n\nAvailable files:\n${JSON.stringify(filesList, null, 2)}\n\nReturn the top 20 most relevant file paths as a JSON array.`,
        timestamp: new Date(),
      },
    ];

    const response = await this.claudeClient.sendMessage(messages, systemPrompt, {
      temperature: 0.3,
      maxTokens: 1000,
    });

    try {
      const jsonMatch = response.content.match(/\[[\s\S]*?\]/);
      if (jsonMatch) {
        const relevantPaths = JSON.parse(jsonMatch[0]);
        return relevantPaths.filter((p: string) => candidateFiles.includes(p));
      }
    } catch (e) {
      // Fallback to keyword matching
    }

    // Fallback: simple keyword matching
    const keywords = options.query.toLowerCase().split(/\s+/);
    return candidateFiles.filter(file => {
      const fileLower = file.toLowerCase();
      return keywords.some(kw => fileLower.includes(kw));
    }).slice(0, 20);
  }

  /**
   * Search within a specific file
   */
  private async searchInFile(
    filePath: string,
    options: SemanticSearchOptions
  ): Promise<SearchResult | null> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const lines = content.split('\n');

      // Find matches
      const matches: SearchMatch[] = [];
      const keywords = options.query.toLowerCase().split(/\s+/);

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineLower = line.toLowerCase();

        // Exact match
        if (lineLower.includes(options.query.toLowerCase())) {
          matches.push({
            line: i + 1,
            column: lineLower.indexOf(options.query.toLowerCase()),
            text: line.trim(),
            matchType: 'exact',
          });
        }
        // Keyword match
        else if (keywords.some(kw => lineLower.includes(kw))) {
          matches.push({
            line: i + 1,
            column: 0,
            text: line.trim(),
            matchType: 'fuzzy',
          });
        }
      }

      if (matches.length === 0) {
        return null;
      }

      // Calculate score
      const score = this.calculateScore(matches, content, options.query);

      // Get context
      const context = this.getContext(matches, lines);

      // Get AI reasoning
      const reasoning = await this.getSearchReasoning(filePath, options.query, matches);

      return {
        file: filePath,
        score,
        matches: matches.slice(0, 10), // Limit matches
        context,
        reasoning,
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Calculate relevance score
   */
  private calculateScore(matches: SearchMatch[], content: string, query: string): number {
    let score = 0;

    // Base score from number of matches
    score += matches.length * 10;

    // Bonus for exact matches
    const exactMatches = matches.filter(m => m.matchType === 'exact').length;
    score += exactMatches * 20;

    // Bonus for matches in important locations (function names, class names)
    const importantMatches = matches.filter(m => {
      const text = m.text.toLowerCase();
      return text.includes('function') || text.includes('class') || text.includes('export');
    }).length;
    score += importantMatches * 15;

    // Normalize by content length
    const normalizedScore = (score / content.length) * 10000;

    return Math.min(100, normalizedScore);
  }

  /**
   * Get context around matches
   */
  private getContext(matches: SearchMatch[], lines: string[]): string {
    if (matches.length === 0) return '';

    const firstMatch = matches[0];
    const start = Math.max(0, firstMatch.line - 3);
    const end = Math.min(lines.length, firstMatch.line + 2);

    return lines.slice(start, end).join('\n');
  }

  /**
   * Get AI reasoning for why file is relevant
   */
  private async getSearchReasoning(
    filePath: string,
    query: string,
    matches: SearchMatch[]
  ): Promise<string> {
    try {
      const systemPrompt = `Explain briefly why this file is relevant to the search query.`;

      const messages = [
        {
          role: 'user' as const,
          content: `Query: "${query}"\nFile: ${path.basename(filePath)}\nMatches found: ${matches.length}\n\nWhy is this file relevant? (1 sentence)`,
          timestamp: new Date(),
        },
      ];

      const response = await this.claudeClient.sendMessage(messages, systemPrompt, {
        temperature: 0.5,
        maxTokens: 100,
      });

      return response.content.trim();
    } catch (error) {
      return `Found ${matches.length} matches in this file`;
    }
  }

  /**
   * Index a single file
   */
  private async indexFile(filePath: string): Promise<FileIndexEntry> {
    const content = await fs.readFile(filePath, 'utf-8');
    const stats = await fs.stat(filePath);

    return {
      path: filePath,
      name: path.basename(filePath),
      type: this.detectFileType(filePath),
      size: stats.size,
      modified: stats.mtime,
      lines: content.split('\n').length,
      keywords: this.extractKeywords(content),
    };
  }

  /**
   * Detect file type
   */
  private detectFileType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const typeMap: Record<string, string> = {
      '.ts': 'typescript',
      '.tsx': 'typescript-react',
      '.js': 'javascript',
      '.jsx': 'javascript-react',
      '.py': 'python',
      '.java': 'java',
      '.cpp': 'cpp',
      '.c': 'c',
      '.go': 'go',
      '.rs': 'rust',
      '.css': 'css',
      '.scss': 'scss',
      '.html': 'html',
      '.json': 'json',
      '.md': 'markdown',
    };

    return typeMap[ext] || 'text';
  }

  /**
   * Extract keywords from content
   */
  private extractKeywords(content: string): string[] {
    const keywords = new Set<string>();

    // Extract function names
    const functionRegex = /(?:function|const|let|var)\s+(\w+)/g;
    let match;
    while ((match = functionRegex.exec(content)) !== null) {
      keywords.add(match[1]);
    }

    // Extract class names
    const classRegex = /class\s+(\w+)/g;
    while ((match = classRegex.exec(content)) !== null) {
      keywords.add(match[1]);
    }

    // Extract import names
    const importRegex = /import\s+.*?from\s+['"](.+?)['"]/g;
    while ((match = importRegex.exec(content)) !== null) {
      keywords.add(match[1]);
    }

    return Array.from(keywords).slice(0, 50);
  }

  /**
   * Get all files recursively
   */
  private async getAllFiles(dirPath: string, files: string[] = []): Promise<string[]> {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);

        if (entry.name.startsWith('.') || entry.name === 'node_modules') {
          continue;
        }

        if (entry.isDirectory()) {
          await this.getAllFiles(fullPath, files);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name);
          if (['.ts', '.tsx', '.js', '.jsx', '.py', '.java', '.cpp', '.go', '.rs'].includes(ext)) {
            files.push(fullPath);
          }
        }
      }

      return files;
    } catch (error) {
      return files;
    }
  }

  /**
   * Clear index
   */
  clearIndex(): void {
    this.fileIndex.clear();
    this.emit('index-cleared');
  }

  /**
   * Get index statistics
   */
  getIndexStats(): {
    fileCount: number;
    totalSize: number;
    fileTypes: Record<string, number>;
  } {
    let totalSize = 0;
    const fileTypes: Record<string, number> = {};

    for (const entry of this.fileIndex.values()) {
      totalSize += entry.size;
      fileTypes[entry.type] = (fileTypes[entry.type] || 0) + 1;
    }

    return {
      fileCount: this.fileIndex.size,
      totalSize,
      fileTypes,
    };
  }
}

interface FileIndexEntry {
  path: string;
  name: string;
  type: string;
  size: number;
  modified: Date;
  lines: number;
  keywords: string[];
}
