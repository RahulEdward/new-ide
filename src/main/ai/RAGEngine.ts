import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ClaudeAPIClient } from './ClaudeAPIClient';

export interface Document {
  id: string;
  content: string;
  metadata: DocumentMetadata;
  embedding?: number[];
  chunks?: DocumentChunk[];
}

export interface DocumentMetadata {
  source: string;
  type: 'code' | 'documentation' | 'comment' | 'readme' | 'api';
  language?: string;
  author?: string;
  created: Date;
  modified: Date;
  tags: string[];
}

export interface DocumentChunk {
  id: string;
  content: string;
  startIndex: number;
  endIndex: number;
  embedding?: number[];
}

export interface SearchResult {
  document: Document;
  score: number;
  relevantChunks: DocumentChunk[];
}

export interface RAGQuery {
  query: string;
  filters?: {
    type?: DocumentMetadata['type'][];
    language?: string[];
    tags?: string[];
  };
  maxResults?: number;
}

/**
 * RAG Engine - Document processing and retrieval system
 */
export class RAGEngine extends EventEmitter {
  private documents: Map<string, Document> = new Map();
  private index: Map<string, Set<string>> = new Map(); // keyword -> document IDs
  private chunkSize: number = 500; // characters per chunk
  private chunkOverlap: number = 50;

  constructor(private claudeClient: ClaudeAPIClient) {
    super();
  }

  /**
   * Index a document
   */
  async indexDocument(content: string, metadata: DocumentMetadata): Promise<string> {
    try {
      const documentId = this.generateId();
      
      // Split into chunks
      const chunks = this.createChunks(content);
      
      // Create embeddings for chunks (simplified - in production use proper embeddings)
      for (const chunk of chunks) {
        chunk.embedding = await this.createEmbedding(chunk.content);
      }
      
      const document: Document = {
        id: documentId,
        content,
        metadata,
        chunks,
        embedding: await this.createEmbedding(content),
      };
      
      this.documents.set(documentId, document);
      
      // Index keywords
      await this.indexKeywords(documentId, content);
      
      this.emit('document-indexed', document);
      
      return documentId;
    } catch (error: any) {
      throw new Error(`Failed to index document: ${error.message}`);
    }
  }

  /**
   * Search documents
   */
  async search(query: RAGQuery): Promise<SearchResult[]> {
    try {
      const queryEmbedding = await this.createEmbedding(query.query);
      const results: SearchResult[] = [];
      
      // Get candidate documents
      const candidates = this.getCandidateDocuments(query);
      
      // Score each document
      for (const doc of candidates) {
        const score = this.calculateSimilarity(queryEmbedding, doc.embedding || []);
        
        if (score > 0.5) { // Threshold
          // Find relevant chunks
          const relevantChunks = this.findRelevantChunks(doc, query.query, queryEmbedding);
          
          results.push({
            document: doc,
            score,
            relevantChunks,
          });
        }
      }
      
      // Sort by score
      results.sort((a, b) => b.score - a.score);
      
      // Limit results
      const maxResults = query.maxResults || 10;
      return results.slice(0, maxResults);
    } catch (error: any) {
      throw new Error(`Search failed: ${error.message}`);
    }
  }

  /**
   * Get context for query using RAG
   */
  async getContext(query: string, maxTokens: number = 4000): Promise<string> {
    const searchResults = await this.search({
      query,
      maxResults: 5,
    });
    
    let context = '# Retrieved Context\n\n';
    let currentSize = context.length;
    
    for (const result of searchResults) {
      const docSection = `## ${result.document.metadata.source}\n`;
      let docContent = docSection;
      
      // Add relevant chunks
      for (const chunk of result.relevantChunks) {
        const chunkText = `${chunk.content}\n\n`;
        if (currentSize + docContent.length + chunkText.length < maxTokens * 4) {
          docContent += chunkText;
        } else {
          break;
        }
      }
      
      if (currentSize + docContent.length < maxTokens * 4) {
        context += docContent;
        currentSize += docContent.length;
      } else {
        break;
      }
    }
    
    return context;
  }

  /**
   * Index code repository
   */
  async indexRepository(repoPath: string): Promise<number> {
    let indexedCount = 0;
    
    try {
      const files = await this.getCodeFiles(repoPath);
      
      for (const file of files) {
        try {
          const content = await fs.readFile(file, 'utf-8');
          const language = this.detectLanguage(file);
          
          await this.indexDocument(content, {
            source: file,
            type: this.detectDocumentType(file),
            language,
            created: new Date(),
            modified: new Date(),
            tags: [language, path.basename(file)],
          });
          
          indexedCount++;
          this.emit('file-indexed', { file, count: indexedCount });
        } catch (error) {
          console.error(`Failed to index ${file}:`, error);
        }
      }
      
      this.emit('repository-indexed', { repoPath, count: indexedCount });
      
      return indexedCount;
    } catch (error: any) {
      throw new Error(`Failed to index repository: ${error.message}`);
    }
  }

  /**
   * Update document
   */
  async updateDocument(documentId: string, content: string): Promise<void> {
    const doc = this.documents.get(documentId);
    if (!doc) {
      throw new Error(`Document not found: ${documentId}`);
    }
    
    // Remove old keywords
    this.removeKeywords(documentId);
    
    // Update document
    doc.content = content;
    doc.chunks = this.createChunks(content);
    doc.embedding = await this.createEmbedding(content);
    doc.metadata.modified = new Date();
    
    // Re-index keywords
    await this.indexKeywords(documentId, content);
    
    this.emit('document-updated', doc);
  }

  /**
   * Remove document
   */
  removeDocument(documentId: string): void {
    const doc = this.documents.get(documentId);
    if (!doc) {
      return;
    }
    
    this.removeKeywords(documentId);
    this.documents.delete(documentId);
    
    this.emit('document-removed', documentId);
  }

  /**
   * Get all documents
   */
  getDocuments(): Document[] {
    return Array.from(this.documents.values());
  }

  /**
   * Get document by ID
   */
  getDocument(documentId: string): Document | undefined {
    return this.documents.get(documentId);
  }

  /**
   * Create document chunks
   */
  private createChunks(content: string): DocumentChunk[] {
    const chunks: DocumentChunk[] = [];
    let startIndex = 0;
    
    while (startIndex < content.length) {
      const endIndex = Math.min(startIndex + this.chunkSize, content.length);
      const chunkContent = content.substring(startIndex, endIndex);
      
      chunks.push({
        id: this.generateId(),
        content: chunkContent,
        startIndex,
        endIndex,
      });
      
      startIndex += this.chunkSize - this.chunkOverlap;
    }
    
    return chunks;
  }

  /**
   * Create embedding (simplified - in production use proper embedding model)
   */
  private async createEmbedding(text: string): Promise<number[]> {
    // Simplified embedding: use character frequency as features
    const embedding = new Array(256).fill(0);
    
    for (let i = 0; i < text.length; i++) {
      const charCode = text.charCodeAt(i);
      if (charCode < 256) {
        embedding[charCode]++;
      }
    }
    
    // Normalize
    const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    return embedding.map(val => magnitude > 0 ? val / magnitude : 0);
  }

  /**
   * Calculate cosine similarity
   */
  private calculateSimilarity(embedding1: number[], embedding2: number[]): number {
    if (embedding1.length !== embedding2.length) {
      return 0;
    }
    
    let dotProduct = 0;
    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
    }
    
    return dotProduct; // Already normalized
  }

  /**
   * Index keywords from content
   */
  private async indexKeywords(documentId: string, content: string): Promise<void> {
    // Extract keywords (simplified)
    const words = content.toLowerCase().match(/\b\w{3,}\b/g) || [];
    const keywords = new Set(words);
    
    for (const keyword of keywords) {
      if (!this.index.has(keyword)) {
        this.index.set(keyword, new Set());
      }
      this.index.get(keyword)!.add(documentId);
    }
  }

  /**
   * Remove keywords for document
   */
  private removeKeywords(documentId: string): void {
    for (const docIds of this.index.values()) {
      docIds.delete(documentId);
    }
  }

  /**
   * Get candidate documents based on query
   */
  private getCandidateDocuments(query: RAGQuery): Document[] {
    const queryWords = query.query.toLowerCase().match(/\b\w{3,}\b/g) || [];
    const candidateIds = new Set<string>();
    
    // Find documents containing query keywords
    for (const word of queryWords) {
      const docIds = this.index.get(word);
      if (docIds) {
        for (const id of docIds) {
          candidateIds.add(id);
        }
      }
    }
    
    // Filter by metadata
    let candidates = Array.from(candidateIds).map(id => this.documents.get(id)!).filter(Boolean);
    
    if (query.filters) {
      if (query.filters.type) {
        candidates = candidates.filter(doc => query.filters!.type!.includes(doc.metadata.type));
      }
      if (query.filters.language) {
        candidates = candidates.filter(doc => 
          doc.metadata.language && query.filters!.language!.includes(doc.metadata.language)
        );
      }
      if (query.filters.tags) {
        candidates = candidates.filter(doc =>
          query.filters!.tags!.some(tag => doc.metadata.tags.includes(tag))
        );
      }
    }
    
    return candidates;
  }

  /**
   * Find relevant chunks in document
   */
  private findRelevantChunks(
    document: Document,
    query: string,
    queryEmbedding: number[]
  ): DocumentChunk[] {
    if (!document.chunks) {
      return [];
    }
    
    const scoredChunks = document.chunks.map(chunk => ({
      chunk,
      score: chunk.embedding 
        ? this.calculateSimilarity(queryEmbedding, chunk.embedding)
        : 0,
    }));
    
    scoredChunks.sort((a, b) => b.score - a.score);
    
    return scoredChunks.slice(0, 3).map(sc => sc.chunk);
  }

  /**
   * Get code files from directory
   */
  private async getCodeFiles(dirPath: string): Promise<string[]> {
    const files: string[] = [];
    const codeExtensions = new Set(['.ts', '.js', '.tsx', '.jsx', '.py', '.java', '.cpp', '.c', '.go', '.rs', '.md']);
    
    const processDir = async (dir: string) => {
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          
          if (entry.isDirectory()) {
            if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
              await processDir(fullPath);
            }
          } else if (entry.isFile()) {
            const ext = path.extname(entry.name);
            if (codeExtensions.has(ext)) {
              files.push(fullPath);
            }
          }
        }
      } catch (error) {
        // Skip directories we can't read
      }
    };
    
    await processDir(dirPath);
    return files;
  }

  /**
   * Detect programming language from file path
   */
  private detectLanguage(filePath: string): string {
    const ext = path.extname(filePath);
    const langMap: Record<string, string> = {
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.js': 'javascript',
      '.jsx': 'javascript',
      '.py': 'python',
      '.java': 'java',
      '.cpp': 'cpp',
      '.c': 'c',
      '.go': 'go',
      '.rs': 'rust',
      '.md': 'markdown',
    };
    return langMap[ext] || 'text';
  }

  /**
   * Detect document type from file path
   */
  private detectDocumentType(filePath: string): DocumentMetadata['type'] {
    const basename = path.basename(filePath).toLowerCase();
    
    if (basename === 'readme.md' || basename === 'readme.txt') {
      return 'readme';
    } else if (basename.includes('api') || basename.includes('swagger')) {
      return 'api';
    } else if (path.extname(filePath) === '.md') {
      return 'documentation';
    } else {
      return 'code';
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clear all documents
   */
  clear(): void {
    this.documents.clear();
    this.index.clear();
    this.emit('cleared');
  }

  /**
   * Get statistics
   */
  getStats(): {
    documentCount: number;
    totalChunks: number;
    indexSize: number;
  } {
    let totalChunks = 0;
    for (const doc of this.documents.values()) {
      totalChunks += doc.chunks?.length || 0;
    }
    
    return {
      documentCount: this.documents.size,
      totalChunks,
      indexSize: this.index.size,
    };
  }
}
