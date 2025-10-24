import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ClaudeAPIClient } from '../ai/ClaudeAPIClient';

export interface FileTemplate {
  id: string;
  name: string;
  description: string;
  category: 'component' | 'service' | 'util' | 'test' | 'config' | 'custom';
  fileExtension: string;
  template: string;
  variables: TemplateVariable[];
  dependencies?: string[];
  relatedFiles?: RelatedFileTemplate[];
}

export interface TemplateVariable {
  name: string;
  type: 'string' | 'boolean' | 'select' | 'multiline';
  description: string;
  default?: any;
  options?: string[];
  required?: boolean;
}

export interface RelatedFileTemplate {
  name: string;
  template: string;
  path: string;
}

export interface ScaffoldOptions {
  name: string;
  path: string;
  template: FileTemplate;
  variables: Record<string, any>;
  createRelatedFiles?: boolean;
}

/**
 * File Template Engine with AI-Powered Generation
 */
export class FileTemplateEngine extends EventEmitter {
  private templates: Map<string, FileTemplate> = new Map();

  constructor(private claudeClient: ClaudeAPIClient) {
    super();
    this.initializeDefaultTemplates();
  }

  /**
   * Initialize default templates
   */
  private initializeDefaultTemplates(): void {
    // React Component Template
    this.registerTemplate({
      id: 'react-component',
      name: 'React Component',
      description: 'Create a new React functional component with TypeScript',
      category: 'component',
      fileExtension: 'tsx',
      template: `import React from 'react';
import './{{name}}.css';

export interface {{name}}Props {
  {{#if hasChildren}}
  children?: React.ReactNode;
  {{/if}}
  {{#each props}}
  {{this.name}}{{#if this.optional}}?{{/if}}: {{this.type}};
  {{/each}}
}

export const {{name}}: React.FC<{{name}}Props> = ({{#if hasProps}}props{{else}}{{/if}}) => {
  return (
    <div className="{{kebabCase name}}">
      {{#if hasChildren}}
      {props.children}
      {{else}}
      <h1>{{name}} Component</h1>
      {{/if}}
    </div>
  );
};

export default {{name}};
`,
      variables: [
        {
          name: 'name',
          type: 'string',
          description: 'Component name (PascalCase)',
          required: true,
        },
        {
          name: 'hasChildren',
          type: 'boolean',
          description: 'Accept children prop',
          default: false,
        },
        {
          name: 'hasProps',
          type: 'boolean',
          description: 'Has custom props',
          default: true,
        },
      ],
      relatedFiles: [
        {
          name: 'styles',
          path: '{{name}}.css',
          template: `.{{kebabCase name}} {
  /* Component styles */
}
`,
        },
        {
          name: 'test',
          path: '{{name}}.test.tsx',
          template: `import { render, screen } from '@testing-library/react';
import { {{name}} } from './{{name}}';

describe('{{name}}', () => {
  it('renders without crashing', () => {
    render(<{{name}} />);
  });
});
`,
        },
      ],
    });

    // Service Template
    this.registerTemplate({
      id: 'service',
      name: 'Service Class',
      description: 'Create a new service class with TypeScript',
      category: 'service',
      fileExtension: 'ts',
      template: `export class {{name}}Service {
  private baseUrl: string;

  constructor(baseUrl: string = '{{apiUrl}}') {
    this.baseUrl = baseUrl;
  }

  async get{{entityName}}(id: string): Promise<{{entityName}}> {
    const response = await fetch(\`\${this.baseUrl}/{{kebabCase entityName}}/\${id}\`);
    return response.json();
  }

  async getAll{{entityName}}s(): Promise<{{entityName}}[]> {
    const response = await fetch(\`\${this.baseUrl}/{{kebabCase entityName}}\`);
    return response.json();
  }

  async create{{entityName}}(data: Partial<{{entityName}}>): Promise<{{entityName}}> {
    const response = await fetch(\`\${this.baseUrl}/{{kebabCase entityName}}\`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.json();
  }

  async update{{entityName}}(id: string, data: Partial<{{entityName}}>): Promise<{{entityName}}> {
    const response = await fetch(\`\${this.baseUrl}/{{kebabCase entityName}}/\${id}\`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.json();
  }

  async delete{{entityName}}(id: string): Promise<void> {
    await fetch(\`\${this.baseUrl}/{{kebabCase entityName}}/\${id}\`, {
      method: 'DELETE',
    });
  }
}

export interface {{entityName}} {
  id: string;
  // Add your entity properties here
}
`,
      variables: [
        {
          name: 'name',
          type: 'string',
          description: 'Service name',
          required: true,
        },
        {
          name: 'entityName',
          type: 'string',
          description: 'Entity name (e.g., User, Product)',
          required: true,
        },
        {
          name: 'apiUrl',
          type: 'string',
          description: 'API base URL',
          default: '/api',
        },
      ],
    });

    // Test Template
    this.registerTemplate({
      id: 'test-suite',
      name: 'Test Suite',
      description: 'Create a comprehensive test suite',
      category: 'test',
      fileExtension: 'test.ts',
      template: `import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { {{targetName}} } from './{{targetFile}}';

describe('{{targetName}}', () => {
  beforeEach(() => {
    // Setup before each test
  });

  afterEach(() => {
    // Cleanup after each test
  });

  describe('{{featureName}}', () => {
    it('should {{testCase1}}', () => {
      // Arrange
      
      // Act
      
      // Assert
      expect(true).toBe(true);
    });

    it('should {{testCase2}}', () => {
      // Test implementation
    });

    it('should handle errors gracefully', () => {
      // Error handling test
    });
  });
});
`,
      variables: [
        {
          name: 'targetName',
          type: 'string',
          description: 'Name of the class/function to test',
          required: true,
        },
        {
          name: 'targetFile',
          type: 'string',
          description: 'File containing the target',
          required: true,
        },
        {
          name: 'featureName',
          type: 'string',
          description: 'Feature being tested',
          required: true,
        },
      ],
    });
  }

  /**
   * Register a new template
   */
  registerTemplate(template: FileTemplate): void {
    this.templates.set(template.id, template);
    this.emit('template-registered', template);
  }

  /**
   * Generate file from template using AI
   */
  async generateFromTemplate(options: ScaffoldOptions): Promise<string> {
    try {
      this.emit('generation-started', options);

      // Process template with variables
      let content = this.processTemplate(options.template.template, options.variables);

      // Use AI to enhance the generated code
      if (options.template.category !== 'config') {
        content = await this.enhanceWithAI(content, options);
      }

      // Create the file
      const filePath = path.join(
        options.path,
        `${options.name}.${options.template.fileExtension}`
      );

      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, content, 'utf-8');

      // Create related files if requested
      if (options.createRelatedFiles && options.template.relatedFiles) {
        for (const relatedFile of options.template.relatedFiles) {
          const relatedContent = this.processTemplate(relatedFile.template, options.variables);
          const relatedPath = path.join(
            options.path,
            this.processTemplate(relatedFile.path, options.variables)
          );

          await fs.mkdir(path.dirname(relatedPath), { recursive: true });
          await fs.writeFile(relatedPath, relatedContent, 'utf-8');
        }
      }

      this.emit('generation-completed', { filePath, content });

      return filePath;
    } catch (error: any) {
      this.emit('generation-error', error);
      throw new Error(`Template generation failed: ${error.message}`);
    }
  }

  /**
   * Generate custom template using AI
   */
  async generateCustomTemplate(description: string, fileType: string): Promise<FileTemplate> {
    try {
      const systemPrompt = `You are a code template generator. Create a reusable file template based on the description.`;

      const messages = [
        {
          role: 'user' as const,
          content: `Create a ${fileType} file template for: ${description}\n\nInclude:\n1. Template code with {{variables}}\n2. List of variables needed\n3. Description\n\nReturn as JSON.`,
          timestamp: new Date(),
        },
      ];

      const response = await this.claudeClient.sendMessage(messages, systemPrompt, {
        temperature: 0.7,
      });

      // Parse AI response
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const templateData = JSON.parse(jsonMatch[0]);

        const template: FileTemplate = {
          id: `custom-${Date.now()}`,
          name: templateData.name || 'Custom Template',
          description: templateData.description || description,
          category: 'custom',
          fileExtension: fileType,
          template: templateData.template || '',
          variables: templateData.variables || [],
        };

        this.registerTemplate(template);
        return template;
      }

      throw new Error('Failed to parse AI response');
    } catch (error: any) {
      throw new Error(`Custom template generation failed: ${error.message}`);
    }
  }

  /**
   * Process template with variables
   */
  private processTemplate(template: string, variables: Record<string, any>): string {
    let result = template;

    // Replace simple variables
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{{${key}}}`, 'g');
      result = result.replace(regex, String(value));
    }

    // Handle kebab-case helper
    result = result.replace(/{{kebabCase\s+(\w+)}}/g, (_, varName) => {
      const value = variables[varName] || varName;
      return this.toKebabCase(String(value));
    });

    // Handle conditional blocks
    result = result.replace(/{{#if\s+(\w+)}}([\s\S]*?){{\/if}}/g, (_, varName, content) => {
      return variables[varName] ? content : '';
    });

    // Handle loops (simplified)
    result = result.replace(/{{#each\s+(\w+)}}([\s\S]*?){{\/each}}/g, (_, varName, content) => {
      const items = variables[varName] || [];
      return items.map((item: any) => {
        let itemContent = content;
        for (const [key, value] of Object.entries(item)) {
          itemContent = itemContent.replace(new RegExp(`{{this\\.${key}}}`, 'g'), String(value));
        }
        return itemContent;
      }).join('');
    });

    return result;
  }

  /**
   * Enhance generated code with AI
   */
  private async enhanceWithAI(content: string, options: ScaffoldOptions): Promise<string> {
    try {
      const systemPrompt = `You are a code quality expert. Enhance the generated code with best practices, proper error handling, and documentation.`;

      const messages = [
        {
          role: 'user' as const,
          content: `Enhance this ${options.template.category} code:\n\n${content}\n\nAdd:\n1. JSDoc comments\n2. Error handling\n3. Type safety improvements\n\nReturn only the enhanced code.`,
          timestamp: new Date(),
        },
      ];

      const response = await this.claudeClient.sendMessage(messages, systemPrompt, {
        temperature: 0.5,
        maxTokens: 2000,
      });

      // Extract code from response
      const codeMatch = response.content.match(/```[\w]*\n([\s\S]*?)```/);
      if (codeMatch) {
        return codeMatch[1].trim();
      }

      return content; // Return original if enhancement fails
    } catch (error) {
      return content; // Return original on error
    }
  }

  /**
   * Convert string to kebab-case
   */
  private toKebabCase(str: string): string {
    return str
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .replace(/[\s_]+/g, '-')
      .toLowerCase();
  }

  /**
   * Get all templates
   */
  getTemplates(): FileTemplate[] {
    return Array.from(this.templates.values());
  }

  /**
   * Get templates by category
   */
  getTemplatesByCategory(category: FileTemplate['category']): FileTemplate[] {
    return Array.from(this.templates.values()).filter(t => t.category === category);
  }

  /**
   * Get template by ID
   */
  getTemplate(id: string): FileTemplate | undefined {
    return this.templates.get(id);
  }

  /**
   * Delete template
   */
  deleteTemplate(id: string): boolean {
    const deleted = this.templates.delete(id);
    if (deleted) {
      this.emit('template-deleted', id);
    }
    return deleted;
  }
}
