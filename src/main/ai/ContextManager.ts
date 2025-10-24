import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { app } from 'electron';

export interface CodeContext {
  id: string;
  projectPath: string;
  files: Map<string, FileContext>;
  symbols: Map<string, SymbolContext>;
  dependencies: Map<string, DependencyContext>;
  recentEdits: EditHistory[];
  timestamp: Date;
}

export interface FileContext {
  path: string;
  content: string;
  language: string;
  lastModified: Date;
  imports: string[];
  exports: string[];
  functions: string[];
  classes: string[];
  variables: string[];
}

export interface SymbolContext {
  name: string;
  type: 'function' | 'class' | 'variable' | 'interface' | 'type';
  file: string;
  line: number;
  signature?: string;
  documentation?: string;
  references: Array<{ file: string; line: number }>;
}

export interface DependencyContext {
  name: string;
  version: string;
  type: 'npm' | 'pip' | 'maven' | 'other';
  usedIn: string[];
}

export interface EditHistory {
  file: string;
  timestamp: Date;
  changes: {
    type: 'insert' | 'delete' | 'replace';
    line: number;
    content: string;
  }[];
}

export interface SessionContext {
  id: string;
  startTime: Date;
  endTime?: Date;
  codeContext: CodeContext;
  conversations: ConversationContext[];
  actions: ActionHistory[];
}

export interface ConversationContext {
  id: string;
  messages: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    relatedFiles?: string[];
  }>;
  topic?: string;
}

export interface ActionHistory {
  type: 'code_generation' | 'refactor' | 'fix' | 'explain' | 'document';
  timestamp: Date;
  input: string;
  output: string;
  files: string[];
}

/**
 * Context Manager - Maintains coding context across sessions
 */
export class ContextManager extends EventEmitter {
  private currentContext: CodeContext | null = null;
  private sessions: Map<string, SessionContext> = new Map();
  private activeSession: string | null = null;
  private contextPath: string;
  private maxContextSize: number = 100000; // Max characters to keep in context
  private maxHistoryItems: number = 100;

  constructor() {
    super();
    this.contextPath = path.join(app.getPath('userData'), 'context');
  }

  /**
   * Initialize context manager
   */
  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.contextPath, { recursive: true });
      await this.loadSessions();
      this.emit('initialized');
    } catch (error: any) {
      throw new Error(`Failed to initialize context manager: ${error.message}`);
    }
  }

  /**
   * Create new session context
   */
  async createSession(projectPath: string): Promise<string> {
    const sessionId = this.generateId();
    
    const codeContext: CodeContext = {
      id: this.generateId(),
      projectPath,
      files: new Map(),
      symbols: new Map(),
      dependencies: new Map(),
      recentEdits: [],
      timestamp: new Date(),
    };

    const session: SessionContext = {
      id: sessionId,
      startTime: new Date(),
      codeContext,
      conversations: [],
      actions: [],
    };

    this.sessions.set(sessionId, session);
    this.activeSession = sessionId;
    this.currentContext = codeContext;

    await this.saveSession(sessionId);
    this.emit('session-created', session);

    return sessionId;
  }

  /**
   * Add file to context
   */
  async addFileToContext(filePath: string, content: string, language: string): Promise<void> {
    if (!this.currentContext) {
      throw new Error('No active context');
    }

    const fileContext: FileContext = {
      path: filePath,
      content,
      language,
      lastModified: new Date(),
      imports: this.extractImports(content, language),
      exports: this.extractExports(content, language),
      functions: this.extractFunctions(content, language),
      classes: this.extractClasses(content, language),
      variables: this.extractVariables(content, language),
    };

    this.currentContext.files.set(filePath, fileContext);

    // Extract symbols
    await this.extractSymbols(fileContext);

    // Trim context if too large
    await this.trimContext();

    this.emit('file-added', fileContext);
  }

  /**
   * Update file in context
   */
  async updateFileInContext(filePath: string, content: string): Promise<void> {
    if (!this.currentContext) {
      throw new Error('No active context');
    }

    const existingFile = this.currentContext.files.get(filePath);
    if (!existingFile) {
      return;
    }

    // Track changes
    const changes = this.detectChanges(existingFile.content, content);
    if (changes.length > 0) {
      this.currentContext.recentEdits.push({
        file: filePath,
        timestamp: new Date(),
        changes,
      });

      // Keep only recent edits
      if (this.currentContext.recentEdits.length > this.maxHistoryItems) {
        this.currentContext.recentEdits = this.currentContext.recentEdits.slice(-this.maxHistoryItems);
      }
    }

    existingFile.content = content;
    existingFile.lastModified = new Date();
    existingFile.imports = this.extractImports(content, existingFile.language);
    existingFile.exports = this.extractExports(content, existingFile.language);
    existingFile.functions = this.extractFunctions(content, existingFile.language);
    existingFile.classes = this.extractClasses(content, existingFile.language);
    existingFile.variables = this.extractVariables(content, existingFile.language);

    await this.extractSymbols(existingFile);

    this.emit('file-updated', existingFile);
  }

  /**
   * Get relevant context for AI query
   */
  async getRelevantContext(query: string, maxTokens: number = 4000): Promise<string> {
    if (!this.currentContext) {
      return '';
    }

    const relevantFiles: FileContext[] = [];
    const keywords = this.extractKeywords(query);

    // Find relevant files based on keywords
    for (const file of this.currentContext.files.values()) {
      let relevance = 0;

      // Check if keywords appear in file
      for (const keyword of keywords) {
        if (file.content.toLowerCase().includes(keyword.toLowerCase())) {
          relevance++;
        }
        if (file.functions.some(f => f.toLowerCase().includes(keyword.toLowerCase()))) {
          relevance += 2;
        }
        if (file.classes.some(c => c.toLowerCase().includes(keyword.toLowerCase()))) {
          relevance += 2;
        }
      }

      if (relevance > 0) {
        relevantFiles.push(file);
      }
    }

    // Sort by relevance and build context
    relevantFiles.sort((a, b) => {
      const aRelevance = keywords.filter(k => a.content.includes(k)).length;
      const bRelevance = keywords.filter(k => b.content.includes(k)).length;
      return bRelevance - aRelevance;
    });

    let context = '# Project Context\n\n';
    let currentSize = context.length;

    // Add recent edits
    if (this.currentContext.recentEdits.length > 0) {
      context += '## Recent Changes\n';
      for (const edit of this.currentContext.recentEdits.slice(-5)) {
        const editInfo = `- ${edit.file}: ${edit.changes.length} changes\n`;
        if (currentSize + editInfo.length < maxTokens * 4) {
          context += editInfo;
          currentSize += editInfo.length;
        }
      }
      context += '\n';
    }

    // Add relevant files
    context += '## Relevant Files\n\n';
    for (const file of relevantFiles) {
      const fileSection = `### ${file.path}\n\`\`\`${file.language}\n${file.content}\n\`\`\`\n\n`;
      if (currentSize + fileSection.length < maxTokens * 4) {
        context += fileSection;
        currentSize += fileSection.length;
      } else {
        break;
      }
    }

    return context;
  }

  /**
   * Add conversation to context
   */
  async addConversation(conversationId: string, messages: ConversationContext['messages']): Promise<void> {
    if (!this.activeSession) {
      throw new Error('No active session');
    }

    const session = this.sessions.get(this.activeSession);
    if (!session) {
      throw new Error('Session not found');
    }

    const conversation: ConversationContext = {
      id: conversationId,
      messages,
      topic: this.detectTopic(messages),
    };

    session.conversations.push(conversation);

    await this.saveSession(this.activeSession);
    this.emit('conversation-added', conversation);
  }

  /**
   * Add action to history
   */
  async addAction(action: ActionHistory): Promise<void> {
    if (!this.activeSession) {
      throw new Error('No active session');
    }

    const session = this.sessions.get(this.activeSession);
    if (!session) {
      throw new Error('Session not found');
    }

    session.actions.push(action);

    // Keep only recent actions
    if (session.actions.length > this.maxHistoryItems) {
      session.actions = session.actions.slice(-this.maxHistoryItems);
    }

    await this.saveSession(this.activeSession);
    this.emit('action-added', action);
  }

  /**
   * Get session context
   */
  getSessionContext(sessionId: string): SessionContext | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * Get active session
   */
  getActiveSession(): SessionContext | null {
    return this.activeSession ? this.sessions.get(this.activeSession) || null : null;
  }

  /**
   * Extract imports from code
   */
  private extractImports(content: string, language: string): string[] {
    const imports: string[] = [];

    if (language === 'typescript' || language === 'javascript') {
      const importRegex = /import\s+.*?\s+from\s+['"](.+?)['"]/g;
      let match;
      while ((match = importRegex.exec(content)) !== null) {
        imports.push(match[1]);
      }
    } else if (language === 'python') {
      const importRegex = /(?:from\s+(\S+)\s+)?import\s+(.+)/g;
      let match;
      while ((match = importRegex.exec(content)) !== null) {
        imports.push(match[1] || match[2]);
      }
    }

    return imports;
  }

  /**
   * Extract exports from code
   */
  private extractExports(content: string, language: string): string[] {
    const exports: string[] = [];

    if (language === 'typescript' || language === 'javascript') {
      const exportRegex = /export\s+(?:default\s+)?(?:class|function|const|let|var)\s+(\w+)/g;
      let match;
      while ((match = exportRegex.exec(content)) !== null) {
        exports.push(match[1]);
      }
    }

    return exports;
  }

  /**
   * Extract functions from code
   */
  private extractFunctions(content: string, language: string): string[] {
    const functions: string[] = [];

    if (language === 'typescript' || language === 'javascript') {
      const funcRegex = /(?:function|const|let|var)\s+(\w+)\s*(?:=\s*)?(?:\(|=>)/g;
      let match;
      while ((match = funcRegex.exec(content)) !== null) {
        functions.push(match[1]);
      }
    }

    return functions;
  }

  /**
   * Extract classes from code
   */
  private extractClasses(content: string, language: string): string[] {
    const classes: string[] = [];

    if (language === 'typescript' || language === 'javascript') {
      const classRegex = /class\s+(\w+)/g;
      let match;
      while ((match = classRegex.exec(content)) !== null) {
        classes.push(match[1]);
      }
    }

    return classes;
  }

  /**
   * Extract variables from code
   */
  private extractVariables(content: string, language: string): string[] {
    const variables: string[] = [];

    if (language === 'typescript' || language === 'javascript') {
      const varRegex = /(?:const|let|var)\s+(\w+)\s*=/g;
      let match;
      while ((match = varRegex.exec(content)) !== null) {
        variables.push(match[1]);
      }
    }

    return variables;
  }

  /**
   * Extract symbols from file
   */
  private async extractSymbols(file: FileContext): Promise<void> {
    if (!this.currentContext) return;

    // Extract function symbols
    for (const func of file.functions) {
      const symbol: SymbolContext = {
        name: func,
        type: 'function',
        file: file.path,
        line: 0, // Would need proper parsing
        references: [],
      };
      this.currentContext.symbols.set(`${file.path}:${func}`, symbol);
    }

    // Extract class symbols
    for (const cls of file.classes) {
      const symbol: SymbolContext = {
        name: cls,
        type: 'class',
        file: file.path,
        line: 0,
        references: [],
      };
      this.currentContext.symbols.set(`${file.path}:${cls}`, symbol);
    }
  }

  /**
   * Detect changes between old and new content
   */
  private detectChanges(oldContent: string, newContent: string): EditHistory['changes'] {
    const changes: EditHistory['changes'] = [];
    const oldLines = oldContent.split('\n');
    const newLines = newContent.split('\n');

    // Simple line-by-line comparison
    const maxLines = Math.max(oldLines.length, newLines.length);
    for (let i = 0; i < maxLines; i++) {
      if (oldLines[i] !== newLines[i]) {
        if (!oldLines[i]) {
          changes.push({ type: 'insert', line: i + 1, content: newLines[i] });
        } else if (!newLines[i]) {
          changes.push({ type: 'delete', line: i + 1, content: oldLines[i] });
        } else {
          changes.push({ type: 'replace', line: i + 1, content: newLines[i] });
        }
      }
    }

    return changes;
  }

  /**
   * Extract keywords from query
   */
  private extractKeywords(query: string): string[] {
    // Remove common words and extract meaningful keywords
    const commonWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for']);
    return query
      .toLowerCase()
      .split(/\s+/)
      .filter(word => word.length > 2 && !commonWords.has(word));
  }

  /**
   * Detect conversation topic
   */
  private detectTopic(messages: ConversationContext['messages']): string {
    // Simple topic detection based on first user message
    const firstUserMessage = messages.find(m => m.role === 'user');
    if (firstUserMessage) {
      const words = firstUserMessage.content.split(' ').slice(0, 5);
      return words.join(' ');
    }
    return 'General';
  }

  /**
   * Trim context to stay within size limits
   */
  private async trimContext(): Promise<void> {
    if (!this.currentContext) return;

    let totalSize = 0;
    for (const file of this.currentContext.files.values()) {
      totalSize += file.content.length;
    }

    if (totalSize > this.maxContextSize) {
      // Remove oldest files
      const sortedFiles = Array.from(this.currentContext.files.entries())
        .sort((a, b) => a[1].lastModified.getTime() - b[1].lastModified.getTime());

      while (totalSize > this.maxContextSize && sortedFiles.length > 0) {
        const [path, file] = sortedFiles.shift()!;
        totalSize -= file.content.length;
        this.currentContext.files.delete(path);
      }
    }
  }

  /**
   * Save session to disk
   */
  private async saveSession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    const sessionFile = path.join(this.contextPath, `${sessionId}.json`);
    
    // Convert Maps to objects for JSON serialization
    const serializable = {
      ...session,
      codeContext: {
        ...session.codeContext,
        files: Array.from(session.codeContext.files.entries()),
        symbols: Array.from(session.codeContext.symbols.entries()),
        dependencies: Array.from(session.codeContext.dependencies.entries()),
      },
    };

    await fs.writeFile(sessionFile, JSON.stringify(serializable, null, 2));
  }

  /**
   * Load sessions from disk
   */
  private async loadSessions(): Promise<void> {
    try {
      const files = await fs.readdir(this.contextPath);
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          const sessionFile = path.join(this.contextPath, file);
          const content = await fs.readFile(sessionFile, 'utf-8');
          const data = JSON.parse(content);

          // Convert arrays back to Maps
          const session: SessionContext = {
            ...data,
            codeContext: {
              ...data.codeContext,
              files: new Map(data.codeContext.files),
              symbols: new Map(data.codeContext.symbols),
              dependencies: new Map(data.codeContext.dependencies),
            },
          };

          this.sessions.set(session.id, session);
        }
      }
    } catch (error) {
      // No existing sessions
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Dispose context manager
   */
  async dispose(): Promise<void> {
    if (this.activeSession) {
      await this.saveSession(this.activeSession);
    }
    this.emit('disposed');
  }
}
