import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ClaudeAPIClient } from '../ai/ClaudeAPIClient';

export interface OrganizationSuggestion {
  type: 'move' | 'rename' | 'group' | 'split' | 'merge';
  files: string[];
  targetPath?: string;
  newName?: string;
  reasoning: string;
  confidence: number;
  impact: 'low' | 'medium' | 'high';
}

export interface FileAnalysis {
  path: string;
  type: string;
  purpose: string;
  complexity: number;
  dependencies: string[];
  suggestedLocation: string;
  tags: string[];
}

export interface ProjectStructure {
  root: string;
  files: FileAnalysis[];
  suggestions: OrganizationSuggestion[];
  score: number;
  issues: string[];
}

/**
 * AI-Powered File Organizer
 * Analyzes project structure and suggests optimal organization
 */
export class AIFileOrganizer extends EventEmitter {
  constructor(private claudeClient: ClaudeAPIClient) {
    super();
  }

  /**
   * Analyze project structure and suggest improvements
   */
  async analyzeProjectStructure(projectPath: string): Promise<ProjectStructure> {
    try {
      this.emit('analysis-started', { projectPath });

      // Get all files
      const files = await this.getAllFiles(projectPath);
      
      // Analyze each file
      const fileAnalyses: FileAnalysis[] = [];
      for (const file of files.slice(0, 50)) { // Limit for demo
        const analysis = await this.analyzeFile(file, projectPath);
        fileAnalyses.push(analysis);
      }

      // Get organization suggestions from AI
      const suggestions = await this.getSuggestions(fileAnalyses, projectPath);

      // Calculate organization score
      const score = this.calculateOrganizationScore(fileAnalyses, suggestions);

      // Identify issues
      const issues = this.identifyIssues(fileAnalyses);

      const result: ProjectStructure = {
        root: projectPath,
        files: fileAnalyses,
        suggestions,
        score,
        issues,
      };

      this.emit('analysis-completed', result);

      return result;
    } catch (error: any) {
      this.emit('analysis-error', error);
      throw new Error(`Project analysis failed: ${error.message}`);
    }
  }

  /**
   * Suggest smart folder grouping
   */
  async suggestFolderGrouping(files: string[]): Promise<Map<string, string[]>> {
    const systemPrompt = `You are a project organization expert. Group files into logical folders based on their purpose and relationships.`;

    const fileList = files.map(f => path.basename(f)).join('\n');
    
    const messages = [
      {
        role: 'user' as const,
        content: `Group these files into logical folders:\n\n${fileList}\n\nReturn JSON with folder names as keys and file arrays as values.`,
        timestamp: new Date(),
      },
    ];

    const response = await this.claudeClient.sendMessage(messages, systemPrompt, {
      temperature: 0.3,
    });

    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const groups = JSON.parse(jsonMatch[0]);
        return new Map(Object.entries(groups));
      }
    } catch (e) {
      // Fallback grouping
    }

    // Default grouping by extension
    const groups = new Map<string, string[]>();
    for (const file of files) {
      const ext = path.extname(file);
      const group = ext || 'other';
      if (!groups.has(group)) {
        groups.set(group, []);
      }
      groups.get(group)!.push(file);
    }

    return groups;
  }

  /**
   * Analyze individual file
   */
  private async analyzeFile(filePath: string, projectRoot: string): Promise<FileAnalysis> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const ext = path.extname(filePath);
      const relativePath = path.relative(projectRoot, filePath);

      // Extract dependencies
      const dependencies = this.extractDependencies(content);

      // Determine file type and purpose
      const { type, purpose } = this.classifyFile(filePath, content);

      // Calculate complexity
      const complexity = this.calculateComplexity(content);

      // Suggest location
      const suggestedLocation = this.suggestLocation(type, purpose, relativePath);

      // Generate tags
      const tags = this.generateTags(filePath, content, type);

      return {
        path: filePath,
        type,
        purpose,
        complexity,
        dependencies,
        suggestedLocation,
        tags,
      };
    } catch (error) {
      return {
        path: filePath,
        type: 'unknown',
        purpose: 'unknown',
        complexity: 0,
        dependencies: [],
        suggestedLocation: filePath,
        tags: [],
      };
    }
  }

  /**
   * Get organization suggestions from AI
   */
  private async getSuggestions(
    files: FileAnalysis[],
    projectRoot: string
  ): Promise<OrganizationSuggestion[]> {
    const systemPrompt = `You are a project organization expert. Analyze the file structure and suggest improvements.`;

    const filesSummary = files.map(f => ({
      path: f.path,
      type: f.type,
      purpose: f.purpose,
      currentLocation: path.dirname(f.path),
      suggestedLocation: f.suggestedLocation,
    }));

    const messages = [
      {
        role: 'user' as const,
        content: `Analyze this project structure and suggest organization improvements:\n\n${JSON.stringify(filesSummary, null, 2)}\n\nProvide 3-5 specific suggestions with reasoning.`,
        timestamp: new Date(),
      },
    ];

    const response = await this.claudeClient.sendMessage(messages, systemPrompt, {
      temperature: 0.5,
      maxTokens: 2000,
    });

    // Parse suggestions (simplified)
    const suggestions: OrganizationSuggestion[] = [];

    // Example suggestions based on analysis
    const misplacedFiles = files.filter(f => {
      const currentDir = path.dirname(f.path);
      const suggestedDir = path.dirname(f.suggestedLocation);
      return currentDir !== suggestedDir;
    });

    if (misplacedFiles.length > 0) {
      suggestions.push({
        type: 'move',
        files: misplacedFiles.map(f => f.path),
        targetPath: misplacedFiles[0].suggestedLocation,
        reasoning: 'These files would be better organized in their suggested locations based on their purpose and type.',
        confidence: 0.8,
        impact: 'medium',
      });
    }

    // Group similar files
    const componentFiles = files.filter(f => f.type === 'component');
    if (componentFiles.length > 5) {
      suggestions.push({
        type: 'group',
        files: componentFiles.map(f => f.path),
        targetPath: path.join(projectRoot, 'src', 'components'),
        reasoning: 'Consolidate all React components into a single components directory for better organization.',
        confidence: 0.9,
        impact: 'high',
      });
    }

    return suggestions;
  }

  /**
   * Calculate organization score (0-100)
   */
  private calculateOrganizationScore(
    files: FileAnalysis[],
    suggestions: OrganizationSuggestion[]
  ): number {
    let score = 100;

    // Deduct points for misplaced files
    const misplacedCount = files.filter(f => {
      const currentDir = path.dirname(f.path);
      const suggestedDir = path.dirname(f.suggestedLocation);
      return currentDir !== suggestedDir;
    }).length;

    score -= misplacedCount * 2;

    // Deduct points for high-impact suggestions
    const highImpactSuggestions = suggestions.filter(s => s.impact === 'high').length;
    score -= highImpactSuggestions * 10;

    // Deduct points for medium-impact suggestions
    const mediumImpactSuggestions = suggestions.filter(s => s.impact === 'medium').length;
    score -= mediumImpactSuggestions * 5;

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Identify organizational issues
   */
  private identifyIssues(files: FileAnalysis[]): string[] {
    const issues: string[] = [];

    // Check for deeply nested files
    const deepFiles = files.filter(f => f.path.split(path.sep).length > 6);
    if (deepFiles.length > 0) {
      issues.push(`${deepFiles.length} files are too deeply nested (>6 levels)`);
    }

    // Check for files in root
    const rootFiles = files.filter(f => path.dirname(f.path).split(path.sep).length === 1);
    if (rootFiles.length > 10) {
      issues.push(`Too many files in root directory (${rootFiles.length})`);
    }

    // Check for mixed concerns
    const typeGroups = new Map<string, string[]>();
    for (const file of files) {
      const dir = path.dirname(file.path);
      if (!typeGroups.has(dir)) {
        typeGroups.set(dir, []);
      }
      typeGroups.get(dir)!.push(file.type);
    }

    for (const [dir, types] of typeGroups.entries()) {
      const uniqueTypes = new Set(types);
      if (uniqueTypes.size > 3) {
        issues.push(`Directory ${dir} contains mixed file types (${uniqueTypes.size} different types)`);
      }
    }

    return issues;
  }

  /**
   * Extract dependencies from file content
   */
  private extractDependencies(content: string): string[] {
    const dependencies: string[] = [];

    // Extract imports
    const importRegex = /import\s+.*?\s+from\s+['"](.+?)['"]/g;
    let match;
    while ((match = importRegex.exec(content)) !== null) {
      dependencies.push(match[1]);
    }

    // Extract requires
    const requireRegex = /require\(['"](.+?)['"]\)/g;
    while ((match = requireRegex.exec(content)) !== null) {
      dependencies.push(match[1]);
    }

    return [...new Set(dependencies)];
  }

  /**
   * Classify file type and purpose
   */
  private classifyFile(filePath: string, content: string): { type: string; purpose: string } {
    const ext = path.extname(filePath).toLowerCase();
    const basename = path.basename(filePath, ext).toLowerCase();

    // Component detection
    if (['.tsx', '.jsx'].includes(ext) && /export\s+(default\s+)?(?:function|const|class)/.test(content)) {
      return { type: 'component', purpose: 'UI component' };
    }

    // Service detection
    if (filePath.includes('service') || filePath.includes('api')) {
      return { type: 'service', purpose: 'Business logic/API' };
    }

    // Utility detection
    if (filePath.includes('util') || filePath.includes('helper')) {
      return { type: 'utility', purpose: 'Helper functions' };
    }

    // Test detection
    if (basename.includes('.test') || basename.includes('.spec')) {
      return { type: 'test', purpose: 'Unit tests' };
    }

    // Config detection
    if (['.json', '.yaml', '.yml', '.env'].includes(ext) || basename.includes('config')) {
      return { type: 'config', purpose: 'Configuration' };
    }

    // Style detection
    if (['.css', '.scss', '.sass', '.less'].includes(ext)) {
      return { type: 'style', purpose: 'Styling' };
    }

    return { type: 'other', purpose: 'General file' };
  }

  /**
   * Calculate file complexity
   */
  private calculateComplexity(content: string): number {
    let complexity = 0;

    // Count lines
    const lines = content.split('\n').length;
    complexity += lines / 10;

    // Count functions
    const functionCount = (content.match(/function\s+\w+|const\s+\w+\s*=\s*\(/g) || []).length;
    complexity += functionCount * 2;

    // Count classes
    const classCount = (content.match(/class\s+\w+/g) || []).length;
    complexity += classCount * 5;

    // Count conditionals
    const conditionalCount = (content.match(/if\s*\(|switch\s*\(|case\s+/g) || []).length;
    complexity += conditionalCount;

    return Math.min(100, complexity);
  }

  /**
   * Suggest optimal location for file
   */
  private suggestLocation(type: string, purpose: string, currentPath: string): string {
    const locationMap: Record<string, string> = {
      component: 'src/components',
      service: 'src/services',
      utility: 'src/utils',
      test: 'tests',
      config: 'config',
      style: 'src/styles',
    };

    const suggestedDir = locationMap[type] || 'src';
    const filename = path.basename(currentPath);

    return path.join(suggestedDir, filename);
  }

  /**
   * Generate tags for file
   */
  private generateTags(filePath: string, content: string, type: string): string[] {
    const tags: string[] = [type];

    const ext = path.extname(filePath).toLowerCase();
    if (ext) {
      tags.push(ext.substring(1));
    }

    // Add framework tags
    if (content.includes('react')) tags.push('react');
    if (content.includes('vue')) tags.push('vue');
    if (content.includes('angular')) tags.push('angular');

    // Add feature tags
    if (content.includes('auth') || content.includes('login')) tags.push('authentication');
    if (content.includes('api') || content.includes('fetch')) tags.push('api');
    if (content.includes('test') || content.includes('expect')) tags.push('testing');

    return [...new Set(tags)];
  }

  /**
   * Get all files in directory recursively
   */
  private async getAllFiles(dirPath: string, files: string[] = []): Promise<string[]> {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);

        // Skip node_modules, .git, etc.
        if (entry.name.startsWith('.') || entry.name === 'node_modules') {
          continue;
        }

        if (entry.isDirectory()) {
          await this.getAllFiles(fullPath, files);
        } else if (entry.isFile()) {
          files.push(fullPath);
        }
      }

      return files;
    } catch (error) {
      return files;
    }
  }
}
