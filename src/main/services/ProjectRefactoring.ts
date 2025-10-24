import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ClaudeAPIClient } from '../ai/ClaudeAPIClient';

export interface RefactoringOperation {
  id: string;
  type: 'rename' | 'move' | 'extract' | 'inline' | 'convert' | 'optimize';
  description: string;
  files: string[];
  changes: FileChange[];
  impact: 'low' | 'medium' | 'high';
  reversible: boolean;
}

export interface FileChange {
  file: string;
  type: 'modify' | 'create' | 'delete' | 'move';
  oldContent?: string;
  newContent?: string;
  newPath?: string;
}

export interface RefactoringResult {
  operation: RefactoringOperation;
  success: boolean;
  filesChanged: number;
  errors: string[];
  rollbackAvailable: boolean;
}

export interface BulkRefactoringOptions {
  pattern: string;
  replacement: string;
  filePattern?: string;
  dryRun?: boolean;
  useAI?: boolean;
}

/**
 * Project-Wide Refactoring Tools with AI Assistance
 */
export class ProjectRefactoring extends EventEmitter {
  private refactoringHistory: RefactoringOperation[] = [];
  private rollbackStack: Map<string, FileChange[]> = new Map();

  constructor(private claudeClient: ClaudeAPIClient) {
    super();
  }

  /**
   * Rename symbol across project
   */
  async renameSymbol(
    projectPath: string,
    oldName: string,
    newName: string,
    symbolType: 'function' | 'class' | 'variable' | 'interface'
  ): Promise<RefactoringResult> {
    try {
      this.emit('refactoring-started', { type: 'rename', oldName, newName });

      const files = await this.getProjectFiles(projectPath);
      const changes: FileChange[] = [];

      for (const file of files) {
        const content = await fs.readFile(file, 'utf-8');
        const newContent = this.renameInFile(content, oldName, newName, symbolType);

        if (newContent !== content) {
          changes.push({
            file,
            type: 'modify',
            oldContent: content,
            newContent,
          });
        }
      }

      const operation: RefactoringOperation = {
        id: this.generateId(),
        type: 'rename',
        description: `Rename ${symbolType} '${oldName}' to '${newName}'`,
        files: changes.map(c => c.file),
        changes,
        impact: changes.length > 10 ? 'high' : changes.length > 3 ? 'medium' : 'low',
        reversible: true,
      };

      // Apply changes
      for (const change of changes) {
        await fs.writeFile(change.file, change.newContent!, 'utf-8');
      }

      // Save for rollback
      this.rollbackStack.set(operation.id, changes);
      this.refactoringHistory.push(operation);

      const result: RefactoringResult = {
        operation,
        success: true,
        filesChanged: changes.length,
        errors: [],
        rollbackAvailable: true,
      };

      this.emit('refactoring-completed', result);

      return result;
    } catch (error: any) {
      this.emit('refactoring-error', error);
      throw new Error(`Rename refactoring failed: ${error.message}`);
    }
  }

  /**
   * Move files with automatic import updates
   */
  async moveFiles(
    files: string[],
    targetDirectory: string,
    updateImports: boolean = true
  ): Promise<RefactoringResult> {
    try {
      this.emit('refactoring-started', { type: 'move', files, targetDirectory });

      const changes: FileChange[] = [];

      // Move files
      for (const file of files) {
        const fileName = path.basename(file);
        const newPath = path.join(targetDirectory, fileName);

        changes.push({
          file,
          type: 'move',
          newPath,
        });
      }

      // Update imports if requested
      if (updateImports) {
        const projectFiles = await this.getProjectFiles(path.dirname(files[0]));
        
        for (const projectFile of projectFiles) {
          const content = await fs.readFile(projectFile, 'utf-8');
          let newContent = content;

          for (const change of changes) {
            newContent = this.updateImportsInFile(newContent, change.file, change.newPath!);
          }

          if (newContent !== content) {
            changes.push({
              file: projectFile,
              type: 'modify',
              oldContent: content,
              newContent,
            });
          }
        }
      }

      const operation: RefactoringOperation = {
        id: this.generateId(),
        type: 'move',
        description: `Move ${files.length} file(s) to ${targetDirectory}`,
        files: files,
        changes,
        impact: 'medium',
        reversible: true,
      };

      // Apply changes
      await fs.mkdir(targetDirectory, { recursive: true });
      
      for (const change of changes) {
        if (change.type === 'move') {
          await fs.rename(change.file, change.newPath!);
        } else if (change.type === 'modify') {
          await fs.writeFile(change.file, change.newContent!, 'utf-8');
        }
      }

      this.rollbackStack.set(operation.id, changes);
      this.refactoringHistory.push(operation);

      const result: RefactoringResult = {
        operation,
        success: true,
        filesChanged: changes.length,
        errors: [],
        rollbackAvailable: true,
      };

      this.emit('refactoring-completed', result);

      return result;
    } catch (error: any) {
      this.emit('refactoring-error', error);
      throw new Error(`Move refactoring failed: ${error.message}`);
    }
  }

  /**
   * Extract function/component with AI assistance
   */
  async extractFunction(
    file: string,
    selectedCode: string,
    newFunctionName: string
  ): Promise<RefactoringResult> {
    try {
      this.emit('refactoring-started', { type: 'extract', file, newFunctionName });

      const content = await fs.readFile(file, 'utf-8');
      const language = path.extname(file).substring(1);

      // Use AI to extract function properly
      const systemPrompt = `You are a refactoring expert. Extract the selected code into a new function with proper parameters and return values.`;

      const messages = [
        {
          role: 'user' as const,
          content: `Extract this code into a function named '${newFunctionName}':\n\n${selectedCode}\n\nOriginal file:\n${content}\n\nReturn the modified file content.`,
          timestamp: new Date(),
        },
      ];

      const response = await this.claudeClient.sendMessage(messages, systemPrompt, {
        temperature: 0.3,
      });

      const codeMatch = response.content.match(/```[\w]*\n([\s\S]*?)```/);
      const newContent = codeMatch ? codeMatch[1].trim() : content;

      const changes: FileChange[] = [{
        file,
        type: 'modify',
        oldContent: content,
        newContent,
      }];

      const operation: RefactoringOperation = {
        id: this.generateId(),
        type: 'extract',
        description: `Extract function '${newFunctionName}' in ${path.basename(file)}`,
        files: [file],
        changes,
        impact: 'low',
        reversible: true,
      };

      await fs.writeFile(file, newContent, 'utf-8');

      this.rollbackStack.set(operation.id, changes);
      this.refactoringHistory.push(operation);

      const result: RefactoringResult = {
        operation,
        success: true,
        filesChanged: 1,
        errors: [],
        rollbackAvailable: true,
      };

      this.emit('refactoring-completed', result);

      return result;
    } catch (error: any) {
      this.emit('refactoring-error', error);
      throw new Error(`Extract function refactoring failed: ${error.message}`);
    }
  }

  /**
   * Bulk refactoring with AI assistance
   */
  async bulkRefactor(
    projectPath: string,
    options: BulkRefactoringOptions
  ): Promise<RefactoringResult> {
    try {
      this.emit('refactoring-started', { type: 'optimize', options });

      const files = await this.getProjectFiles(projectPath, options.filePattern);
      const changes: FileChange[] = [];
      const errors: string[] = [];

      for (const file of files) {
        try {
          const content = await fs.readFile(file, 'utf-8');
          let newContent: string;

          if (options.useAI) {
            // Use AI for intelligent refactoring
            newContent = await this.aiRefactorFile(content, options);
          } else {
            // Simple find/replace
            const regex = new RegExp(options.pattern, 'g');
            newContent = content.replace(regex, options.replacement);
          }

          if (newContent !== content) {
            changes.push({
              file,
              type: 'modify',
              oldContent: content,
              newContent,
            });

            if (!options.dryRun) {
              await fs.writeFile(file, newContent, 'utf-8');
            }
          }
        } catch (error: any) {
          errors.push(`${file}: ${error.message}`);
        }
      }

      const operation: RefactoringOperation = {
        id: this.generateId(),
        type: 'optimize',
        description: `Bulk refactor: ${options.pattern} → ${options.replacement}`,
        files: changes.map(c => c.file),
        changes,
        impact: changes.length > 20 ? 'high' : 'medium',
        reversible: !options.dryRun,
      };

      if (!options.dryRun) {
        this.rollbackStack.set(operation.id, changes);
        this.refactoringHistory.push(operation);
      }

      const result: RefactoringResult = {
        operation,
        success: errors.length === 0,
        filesChanged: changes.length,
        errors,
        rollbackAvailable: !options.dryRun,
      };

      this.emit('refactoring-completed', result);

      return result;
    } catch (error: any) {
      this.emit('refactoring-error', error);
      throw new Error(`Bulk refactoring failed: ${error.message}`);
    }
  }

  /**
   * Rollback refactoring operation
   */
  async rollback(operationId: string): Promise<boolean> {
    try {
      const changes = this.rollbackStack.get(operationId);
      if (!changes) {
        throw new Error('No rollback data available for this operation');
      }

      this.emit('rollback-started', { operationId });

      for (const change of changes) {
        if (change.type === 'modify' && change.oldContent) {
          await fs.writeFile(change.file, change.oldContent, 'utf-8');
        } else if (change.type === 'move' && change.newPath) {
          await fs.rename(change.newPath, change.file);
        }
      }

      this.rollbackStack.delete(operationId);
      this.emit('rollback-completed', { operationId });

      return true;
    } catch (error: any) {
      this.emit('rollback-error', error);
      throw new Error(`Rollback failed: ${error.message}`);
    }
  }

  /**
   * Rename symbol in file
   */
  private renameInFile(
    content: string,
    oldName: string,
    newName: string,
    symbolType: string
  ): string {
    let result = content;

    // Word boundary regex for precise matching
    const regex = new RegExp(`\\b${oldName}\\b`, 'g');
    result = result.replace(regex, newName);

    return result;
  }

  /**
   * Update imports in file
   */
  private updateImportsInFile(content: string, oldPath: string, newPath: string): string {
    let result = content;

    // Calculate relative paths
    const oldImport = this.getRelativeImport(oldPath);
    const newImport = this.getRelativeImport(newPath);

    // Update ES6 imports
    result = result.replace(
      new RegExp(`from\\s+['"]${oldImport}['"]`, 'g'),
      `from '${newImport}'`
    );

    // Update require statements
    result = result.replace(
      new RegExp(`require\\(['"]${oldImport}['"]\\)`, 'g'),
      `require('${newImport}')`
    );

    return result;
  }

  /**
   * Get relative import path
   */
  private getRelativeImport(filePath: string): string {
    const parsed = path.parse(filePath);
    return `./${parsed.name}`;
  }

  /**
   * AI-powered file refactoring
   */
  private async aiRefactorFile(content: string, options: BulkRefactoringOptions): Promise<string> {
    const systemPrompt = `You are a code refactoring expert. Apply the requested refactoring while maintaining functionality.`;

    const messages = [
      {
        role: 'user' as const,
        content: `Refactor this code:\nPattern: ${options.pattern}\nReplacement: ${options.replacement}\n\nCode:\n${content}\n\nReturn only the refactored code.`,
        timestamp: new Date(),
      },
    ];

    const response = await this.claudeClient.sendMessage(messages, systemPrompt, {
      temperature: 0.3,
      maxTokens: 3000,
    });

    const codeMatch = response.content.match(/```[\w]*\n([\s\S]*?)```/);
    return codeMatch ? codeMatch[1].trim() : content;
  }

  /**
   * Get project files
   */
  private async getProjectFiles(dirPath: string, pattern?: string): Promise<string[]> {
    const files: string[] = [];

    const traverse = async (dir: string) => {
      const entries = await fs.readdir(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);

        if (entry.name.startsWith('.') || entry.name === 'node_modules') {
          continue;
        }

        if (entry.isDirectory()) {
          await traverse(fullPath);
        } else if (entry.isFile()) {
          if (!pattern || new RegExp(pattern).test(fullPath)) {
            files.push(fullPath);
          }
        }
      }
    };

    await traverse(dirPath);
    return files;
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `refactor-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get refactoring history
   */
  getHistory(): RefactoringOperation[] {
    return this.refactoringHistory;
  }

  /**
   * Clear history
   */
  clearHistory(): void {
    this.refactoringHistory = [];
    this.rollbackStack.clear();
    this.emit('history-cleared');
  }
}
