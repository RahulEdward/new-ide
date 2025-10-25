import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface IngestedDocument {
  id: string;
  title: string;
  content: string;
  type: 'pdf' | 'docx' | 'code' | 'markdown' | 'text' | 'image';
  metadata: DocumentMetadata;
  chunks: DocumentChunk[];
  embeddings?: number[][];
  created: Date;
}

export interface DocumentMetadata {
  author?: string;
  created?: Date;
  modified?: Date;
  pages?: number;
  language?: string;
  fileSize: number;
  [key: string]: any;
}

export interface DocumentChunk {
  id: string;
  content: string;
  startIndex: number;
  endIndex: number;
  embedding?: number[];
}

export class AdvancedDocumentIngestion extends EventEmitter {
  private supportedFormats = ['.pdf', '.doc', '.docx', '.txt', '.md', '.js', '.ts', '.py', '.java', '.cpp'];

  constructor() {
    super();
  }

  async ingestDocument(filePath: string): Promise<IngestedDocument> {
    try {
      this.emit('ingestion-started', { filePath });

      const ext = path.extname(filePath).toLowerCase();
      const stats = await fs.stat(filePath);

      if (!this.supportedFormats.includes(ext)) {
        throw new Error(`Unsupported file format: ${ext}`);
      }

      let document: IngestedDocument;

      switch (ext) {
        case '.pdf':
          document = await this.processPDF(filePath, stats);
          break;
        case '.doc':
        case '.docx':
          document = await this.processDOCX(filePath, stats);
          break;
        case '.md':
          document = await this.processMarkdown(filePath, stats);
          break;
        case '.js':
        case '.ts':
        case '.py':
        case '.java':
        case '.cpp':
          document = await this.processCode(filePath, stats);
          break;
        default:
          document = await this.processText(filePath, stats);
      }

      this.emit('ingestion-completed', document);
      return document;
    } catch (error: any) {
      this.emit('ingestion-error', error);
      throw new Error(`Document ingestion failed: ${error.message}`);
    }
  }

  async ingestMultipleDocuments(filePaths: string[]): Promise<IngestedDocument[]> {
    const documents: IngestedDocument[] = [];

    for (const filePath of filePaths) {
      try {
        const doc = await this.ingestDocument(filePath);
        documents.push(doc);
      } catch (error) {
        console.error(`Failed to ingest ${filePath}:`, error);
      }
    }

    return documents;
  }

  private async processPDF(filePath: string, stats: any): Promise<IngestedDocument> {
    // For now, read as text (in production, use pdf-parse library)
    const content = await fs.readFile(filePath, 'utf-8');

    return {
      id: this.generateId(),
      title: path.basename(filePath),
      content,
      type: 'pdf',
      metadata: {
        fileSize: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
      },
      chunks: this.chunkDocument(content),
      created: new Date(),
    };
  }

  private async processDOCX(filePath: string, stats: any): Promise<IngestedDocument> {
    // For now, read as text (in production, use mammoth library)
    const content = await fs.readFile(filePath, 'utf-8');

    return {
      id: this.generateId(),
      title: path.basename(filePath),
      content,
      type: 'docx',
      metadata: {
        fileSize: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
      },
      chunks: this.chunkDocument(content),
      created: new Date(),
    };
  }

  private async processMarkdown(filePath: string, stats: any): Promise<IngestedDocument> {
    const content = await fs.readFile(filePath, 'utf-8');

    return {
      id: this.generateId(),
      title: path.basename(filePath),
      content,
      type: 'markdown',
      metadata: {
        fileSize: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
      },
      chunks: this.chunkDocument(content),
      created: new Date(),
    };
  }

  private async processCode(filePath: string, stats: any): Promise<IngestedDocument> {
    const content = await fs.readFile(filePath, 'utf-8');
    const language = this.detectLanguage(filePath);

    return {
      id: this.generateId(),
      title: path.basename(filePath),
      content,
      type: 'code',
      metadata: {
        language,
        fileSize: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
      },
      chunks: this.chunkCode(content),
      created: new Date(),
    };
  }

  private async processText(filePath: string, stats: any): Promise<IngestedDocument> {
    const content = await fs.readFile(filePath, 'utf-8');

    return {
      id: this.generateId(),
      title: path.basename(filePath),
      content,
      type: 'text',
      metadata: {
        fileSize: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
      },
      chunks: this.chunkDocument(content),
      created: new Date(),
    };
  }

  private chunkDocument(content: string, chunkSize: number = 1000): DocumentChunk[] {
    const chunks: DocumentChunk[] = [];
    const words = content.split(/\s+/);
    
    for (let i = 0; i < words.length; i += chunkSize) {
      const chunkWords = words.slice(i, i + chunkSize);
      const chunkContent = chunkWords.join(' ');
      
      chunks.push({
        id: this.generateId(),
        content: chunkContent,
        startIndex: i,
        endIndex: Math.min(i + chunkSize, words.length),
      });
    }

    return chunks;
  }

  private chunkCode(content: string): DocumentChunk[] {
    // Chunk by functions/classes for code
    const lines = content.split('\n');
    const chunks: DocumentChunk[] = [];
    let currentChunk: string[] = [];
    let startLine = 0;

    for (let i = 0; i < lines.length; i++) {
      currentChunk.push(lines[i]);

      // Create chunk at function/class boundaries or every 50 lines
      if (this.isChunkBoundary(lines[i]) || currentChunk.length >= 50) {
        chunks.push({
          id: this.generateId(),
          content: currentChunk.join('\n'),
          startIndex: startLine,
          endIndex: i,
        });
        currentChunk = [];
        startLine = i + 1;
      }
    }

    // Add remaining lines
    if (currentChunk.length > 0) {
      chunks.push({
        id: this.generateId(),
        content: currentChunk.join('\n'),
        startIndex: startLine,
        endIndex: lines.length,
      });
    }

    return chunks;
  }

  private isChunkBoundary(line: string): boolean {
    // Detect function/class boundaries
    return /^(function|class|def|public|private|protected)\s/.test(line.trim());
  }

  private detectLanguage(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const languageMap: Record<string, string> = {
      '.js': 'javascript',
      '.ts': 'typescript',
      '.py': 'python',
      '.java': 'java',
      '.cpp': 'cpp',
      '.c': 'c',
      '.cs': 'csharp',
      '.rb': 'ruby',
      '.go': 'go',
      '.rs': 'rust',
    };

    return languageMap[ext] || 'unknown';
  }

  private generateId(): string {
    return `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  getSupportedFormats(): string[] {
    return [...this.supportedFormats];
  }
}
