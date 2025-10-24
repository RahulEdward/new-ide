import Anthropic from '@anthropic-ai/sdk';
import { EventEmitter } from 'events';

export interface AIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface AICompletionOptions {
  model?: string;
  maxTokens?: number;
  temperature?: number;
  stream?: boolean;
}

export interface AICodeAnalysis {
  explanation: string;
  suggestions: string[];
  complexity: 'low' | 'medium' | 'high';
  issues: Array<{
    line: number;
    severity: 'error' | 'warning' | 'info';
    message: string;
  }>;
}

export interface AIRefactorResult {
  originalCode: string;
  refactoredCode: string;
  changes: string[];
  explanation: string;
}

export class AIService extends EventEmitter {
  private client: Anthropic | null = null;
  private apiKey: string | null = null;
  private conversationHistory: Map<string, AIMessage[]> = new Map();
  private isInitialized: boolean = false;

  constructor() {
    super();
  }

  /**
   * Initialize the AI service with API key
   */
  async initialize(apiKey: string): Promise<void> {
    try {
      this.apiKey = apiKey;
      this.client = new Anthropic({
        apiKey: apiKey,
      });
      this.isInitialized = true;
      this.emit('initialized');
    } catch (error) {
      this.emit('error', error);
      throw new Error(`Failed to initialize AI service: ${error.message}`);
    }
  }

  /**
   * Check if service is initialized
   */
  isReady(): boolean {
    return this.isInitialized && this.client !== null;
  }

  /**
   * Send a message to Claude and get a response
   */
  async sendMessage(
    conversationId: string,
    message: string,
    options: AICompletionOptions = {}
  ): Promise<string> {
    if (!this.isReady()) {
      throw new Error('AI service not initialized');
    }

    try {
      // Get or create conversation history
      let history = this.conversationHistory.get(conversationId) || [];
      
      // Add user message to history
      history.push({ role: 'user', content: message });

      const response = await this.client!.messages.create({
        model: options.model || 'claude-3-5-sonnet-20241022',
        max_tokens: options.maxTokens || 4096,
        temperature: options.temperature || 0.7,
        messages: history,
      });

      const assistantMessage = response.content[0].text;

      // Add assistant response to history
      history.push({ role: 'assistant', content: assistantMessage });
      this.conversationHistory.set(conversationId, history);

      this.emit('message-sent', { conversationId, message, response: assistantMessage });

      return assistantMessage;
    } catch (error) {
      this.emit('error', error);
      throw new Error(`Failed to send message: ${error.message}`);
    }
  }

  /**
   * Stream a response from Claude
   */
  async streamMessage(
    conversationId: string,
    message: string,
    onChunk: (chunk: string) => void,
    options: AICompletionOptions = {}
  ): Promise<void> {
    if (!this.isReady()) {
      throw new Error('AI service not initialized');
    }

    try {
      let history = this.conversationHistory.get(conversationId) || [];
      history.push({ role: 'user', content: message });

      const stream = await this.client!.messages.stream({
        model: options.model || 'claude-3-5-sonnet-20241022',
        max_tokens: options.maxTokens || 4096,
        temperature: options.temperature || 0.7,
        messages: history,
      });

      let fullResponse = '';

      for await (const chunk of stream) {
        if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
          const text = chunk.delta.text;
          fullResponse += text;
          onChunk(text);
        }
      }

      history.push({ role: 'assistant', content: fullResponse });
      this.conversationHistory.set(conversationId, history);

      this.emit('stream-complete', { conversationId, response: fullResponse });
    } catch (error) {
      this.emit('error', error);
      throw new Error(`Failed to stream message: ${error.message}`);
    }
  }

  /**
   * Explain code using AI
   */
  async explainCode(code: string, language: string): Promise<string> {
    const prompt = `Explain the following ${language} code in detail. Include:
1. What the code does
2. Key concepts used
3. Potential improvements
4. Any issues or concerns

Code:
\`\`\`${language}
${code}
\`\`\``;

    return this.sendMessage('code-explanation', prompt);
  }

  /**
   * Analyze code for issues and suggestions
   */
  async analyzeCode(code: string, language: string): Promise<AICodeAnalysis> {
    const prompt = `Analyze the following ${language} code and provide:
1. A brief explanation
2. Suggestions for improvement
3. Complexity assessment (low/medium/high)
4. Any issues found (with line numbers if possible)

Return the response in JSON format with keys: explanation, suggestions (array), complexity, issues (array with line, severity, message).

Code:
\`\`\`${language}
${code}
\`\`\``;

    const response = await this.sendMessage('code-analysis', prompt);
    
    try {
      // Extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (error) {
      // Fallback if JSON parsing fails
    }

    return {
      explanation: response,
      suggestions: [],
      complexity: 'medium',
      issues: [],
    };
  }

  /**
   * Refactor code using AI
   */
  async refactorCode(code: string, language: string, instructions?: string): Promise<AIRefactorResult> {
    const prompt = `Refactor the following ${language} code${instructions ? ` with these instructions: ${instructions}` : ''}.

Provide:
1. The refactored code
2. List of changes made
3. Explanation of improvements

Original Code:
\`\`\`${language}
${code}
\`\`\`

Return the response in JSON format with keys: refactoredCode, changes (array), explanation.`;

    const response = await this.sendMessage('code-refactor', prompt);
    
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        return {
          originalCode: code,
          ...result,
        };
      }
    } catch (error) {
      // Fallback
    }

    return {
      originalCode: code,
      refactoredCode: code,
      changes: [],
      explanation: response,
    };
  }

  /**
   * Generate code from description
   */
  async generateCode(description: string, language: string): Promise<string> {
    const prompt = `Generate ${language} code based on this description:

${description}

Provide clean, well-commented, production-ready code.`;

    return this.sendMessage('code-generation', prompt);
  }

  /**
   * Generate unit tests for code
   */
  async generateTests(code: string, language: string, framework?: string): Promise<string> {
    const testFramework = framework || this.getDefaultTestFramework(language);
    
    const prompt = `Generate comprehensive unit tests for the following ${language} code using ${testFramework}.

Code:
\`\`\`${language}
${code}
\`\`\`

Include:
1. Test setup
2. Multiple test cases
3. Edge cases
4. Proper assertions`;

    return this.sendMessage('test-generation', prompt);
  }

  /**
   * Generate documentation for code
   */
  async generateDocumentation(code: string, language: string): Promise<string> {
    const prompt = `Generate comprehensive documentation for the following ${language} code.

Include:
1. Overview
2. Function/method descriptions
3. Parameters and return values
4. Usage examples
5. Notes and warnings

Code:
\`\`\`${language}
${code}
\`\`\``;

    return this.sendMessage('documentation-generation', prompt);
  }

  /**
   * Generate commit message from diff
   */
  async generateCommitMessage(diff: string): Promise<string> {
    const prompt = `Generate a concise, meaningful git commit message for the following changes.

Follow conventional commits format (feat:, fix:, docs:, etc.)

Diff:
\`\`\`
${diff}
\`\`\`

Provide only the commit message, no explanation.`;

    return this.sendMessage('commit-message', prompt);
  }

  /**
   * Fix code issues
   */
  async fixCode(code: string, language: string, issue: string): Promise<string> {
    const prompt = `Fix the following issue in this ${language} code:

Issue: ${issue}

Code:
\`\`\`${language}
${code}
\`\`\`

Provide the fixed code with comments explaining the changes.`;

    return this.sendMessage('code-fix', prompt);
  }

  /**
   * Clear conversation history
   */
  clearConversation(conversationId: string): void {
    this.conversationHistory.delete(conversationId);
    this.emit('conversation-cleared', conversationId);
  }

  /**
   * Get conversation history
   */
  getConversationHistory(conversationId: string): AIMessage[] {
    return this.conversationHistory.get(conversationId) || [];
  }

  /**
   * Get all conversation IDs
   */
  getConversationIds(): string[] {
    return Array.from(this.conversationHistory.keys());
  }

  /**
   * Get default test framework for language
   */
  private getDefaultTestFramework(language: string): string {
    const frameworks: Record<string, string> = {
      javascript: 'Jest',
      typescript: 'Jest',
      python: 'pytest',
      java: 'JUnit',
      csharp: 'NUnit',
      go: 'testing',
      rust: 'cargo test',
      ruby: 'RSpec',
      php: 'PHPUnit',
    };

    return frameworks[language.toLowerCase()] || 'standard testing framework';
  }

  /**
   * Dispose of the service
   */
  dispose(): void {
    this.conversationHistory.clear();
    this.client = null;
    this.isInitialized = false;
    this.emit('disposed');
  }
}
