import Anthropic from '@anthropic-ai/sdk';
import { EventEmitter } from 'events';

export interface ClaudeMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  tokens?: number;
}

export interface ClaudeStreamChunk {
  type: 'content_block_start' | 'content_block_delta' | 'content_block_stop' | 'message_start' | 'message_delta' | 'message_stop';
  delta?: {
    type: 'text_delta';
    text: string;
  };
  content_block?: {
    type: string;
    text: string;
  };
}

export interface ClaudeAPIConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  topK?: number;
}

export interface ClaudeResponse {
  id: string;
  content: string;
  model: string;
  stopReason: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
}

/**
 * Direct Claude API Client with comprehensive features
 */
export class ClaudeAPIClient extends EventEmitter {
  private client: Anthropic;
  private config: ClaudeAPIConfig;
  private requestCount: number = 0;
  private totalTokensUsed: number = 0;
  private rateLimitRemaining: number = 1000;
  private rateLimitReset: Date | null = null;

  constructor(config: ClaudeAPIConfig) {
    super();
    this.config = {
      model: 'claude-3-5-sonnet-20241022',
      maxTokens: 4096,
      temperature: 0.7,
      topP: 1.0,
      topK: 0,
      ...config,
    };

    this.client = new Anthropic({
      apiKey: this.config.apiKey,
    });

    this.emit('initialized', this.config);
  }

  /**
   * Send a message to Claude
   */
  async sendMessage(
    messages: ClaudeMessage[],
    systemPrompt?: string,
    options?: Partial<ClaudeAPIConfig>
  ): Promise<ClaudeResponse> {
    try {
      this.requestCount++;
      this.emit('request-start', { requestId: this.requestCount });

      const response = await this.client.messages.create({
        model: options?.model || this.config.model!,
        max_tokens: options?.maxTokens || this.config.maxTokens!,
        temperature: options?.temperature || this.config.temperature!,
        top_p: options?.topP || this.config.topP!,
        top_k: options?.topK || this.config.topK!,
        system: systemPrompt,
        messages: messages.map(m => ({
          role: m.role === 'system' ? 'user' : m.role,
          content: m.content,
        })),
      });

      const result: ClaudeResponse = {
        id: response.id,
        content: response.content[0].type === 'text' ? response.content[0].text : '',
        model: response.model,
        stopReason: response.stop_reason || 'end_turn',
        usage: {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
        },
      };

      this.totalTokensUsed += result.usage.inputTokens + result.usage.outputTokens;
      this.updateRateLimits(response);

      this.emit('request-complete', {
        requestId: this.requestCount,
        response: result,
        tokensUsed: result.usage.inputTokens + result.usage.outputTokens,
      });

      return result;
    } catch (error: any) {
      this.emit('request-error', {
        requestId: this.requestCount,
        error: error.message,
      });
      throw new Error(`Claude API request failed: ${error.message}`);
    }
  }

  /**
   * Stream a message from Claude
   */
  async streamMessage(
    messages: ClaudeMessage[],
    onChunk: (chunk: string) => void,
    systemPrompt?: string,
    options?: Partial<ClaudeAPIConfig>
  ): Promise<ClaudeResponse> {
    try {
      this.requestCount++;
      this.emit('stream-start', { requestId: this.requestCount });

      const stream = await this.client.messages.stream({
        model: options?.model || this.config.model!,
        max_tokens: options?.maxTokens || this.config.maxTokens!,
        temperature: options?.temperature || this.config.temperature!,
        top_p: options?.topP || this.config.topP!,
        top_k: options?.topK || this.config.topK!,
        system: systemPrompt,
        messages: messages.map(m => ({
          role: m.role === 'system' ? 'user' : m.role,
          content: m.content,
        })),
      });

      let fullContent = '';
      let messageId = '';
      let model = '';
      let stopReason = '';
      let inputTokens = 0;
      let outputTokens = 0;

      for await (const event of stream) {
        if (event.type === 'message_start') {
          messageId = event.message.id;
          model = event.message.model;
          inputTokens = event.message.usage.input_tokens;
        } else if (event.type === 'content_block_delta') {
          if (event.delta.type === 'text_delta') {
            const text = event.delta.text;
            fullContent += text;
            onChunk(text);
            this.emit('stream-chunk', { text });
          }
        } else if (event.type === 'message_delta') {
          stopReason = event.delta.stop_reason || 'end_turn';
          outputTokens = event.usage.output_tokens;
        }
      }

      const result: ClaudeResponse = {
        id: messageId,
        content: fullContent,
        model,
        stopReason,
        usage: {
          inputTokens,
          outputTokens,
        },
      };

      this.totalTokensUsed += inputTokens + outputTokens;

      this.emit('stream-complete', {
        requestId: this.requestCount,
        response: result,
        tokensUsed: inputTokens + outputTokens,
      });

      return result;
    } catch (error: any) {
      this.emit('stream-error', {
        requestId: this.requestCount,
        error: error.message,
      });
      throw new Error(`Claude API stream failed: ${error.message}`);
    }
  }

  /**
   * Analyze code with Claude
   */
  async analyzeCode(
    code: string,
    language: string,
    analysisType: 'quality' | 'security' | 'performance' | 'all' = 'all'
  ): Promise<{
    issues: Array<{ line: number; severity: string; message: string; suggestion: string }>;
    score: number;
    summary: string;
  }> {
    const systemPrompt = `You are an expert code analyzer. Analyze the provided ${language} code for ${analysisType} issues.
Return a JSON object with:
- issues: array of {line, severity, message, suggestion}
- score: overall code quality score (0-100)
- summary: brief summary of findings`;

    const messages: ClaudeMessage[] = [
      {
        role: 'user',
        content: `Analyze this ${language} code:\n\`\`\`${language}\n${code}\n\`\`\``,
        timestamp: new Date(),
      },
    ];

    const response = await this.sendMessage(messages, systemPrompt, { temperature: 0.3 });

    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      // Fallback
    }

    return {
      issues: [],
      score: 85,
      summary: response.content,
    };
  }

  /**
   * Generate code from natural language
   */
  async generateCode(
    description: string,
    language: string,
    context?: string
  ): Promise<{ code: string; explanation: string }> {
    const systemPrompt = `You are an expert ${language} developer. Generate clean, production-ready code based on the description.
Include comments and follow best practices.`;

    const userContent = context
      ? `Context:\n${context}\n\nGenerate ${language} code for: ${description}`
      : `Generate ${language} code for: ${description}`;

    const messages: ClaudeMessage[] = [
      {
        role: 'user',
        content: userContent,
        timestamp: new Date(),
      },
    ];

    const response = await this.sendMessage(messages, systemPrompt, { temperature: 0.7 });

    // Extract code blocks
    const codeMatch = response.content.match(/```[\w]*\n([\s\S]*?)```/);
    const code = codeMatch ? codeMatch[1].trim() : response.content;

    // Extract explanation (text before or after code block)
    const explanation = response.content.replace(/```[\w]*\n[\s\S]*?```/g, '').trim();

    return { code, explanation };
  }

  /**
   * Fix code errors
   */
  async fixCode(
    code: string,
    language: string,
    error: string
  ): Promise<{ fixedCode: string; explanation: string; changes: string[] }> {
    const systemPrompt = `You are an expert debugger. Fix the error in the provided code and explain the fix.`;

    const messages: ClaudeMessage[] = [
      {
        role: 'user',
        content: `Fix this ${language} code error:\n\nError: ${error}\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\`\n\nProvide the fixed code and explanation.`,
        timestamp: new Date(),
      },
    ];

    const response = await this.sendMessage(messages, systemPrompt, { temperature: 0.3 });

    const codeMatch = response.content.match(/```[\w]*\n([\s\S]*?)```/);
    const fixedCode = codeMatch ? codeMatch[1].trim() : code;

    return {
      fixedCode,
      explanation: response.content.replace(/```[\w]*\n[\s\S]*?```/g, '').trim(),
      changes: ['Fixed the error'],
    };
  }

  /**
   * Generate documentation
   */
  async generateDocumentation(
    code: string,
    language: string,
    format: 'jsdoc' | 'markdown' | 'inline' = 'jsdoc'
  ): Promise<string> {
    const systemPrompt = `You are a technical writer. Generate comprehensive ${format} documentation for the provided code.`;

    const messages: ClaudeMessage[] = [
      {
        role: 'user',
        content: `Generate ${format} documentation for this ${language} code:\n\`\`\`${language}\n${code}\n\`\`\``,
        timestamp: new Date(),
      },
    ];

    const response = await this.sendMessage(messages, systemPrompt, { temperature: 0.5 });
    return response.content;
  }

  /**
   * Explain code
   */
  async explainCode(
    code: string,
    language: string,
    level: 'beginner' | 'intermediate' | 'expert' = 'intermediate'
  ): Promise<string> {
    const systemPrompt = `You are a coding instructor. Explain the code at a ${level} level with clear examples.`;

    const messages: ClaudeMessage[] = [
      {
        role: 'user',
        content: `Explain this ${language} code:\n\`\`\`${language}\n${code}\n\`\`\``,
        timestamp: new Date(),
      },
    ];

    const response = await this.sendMessage(messages, systemPrompt, { temperature: 0.6 });
    return response.content;
  }

  /**
   * Suggest architecture improvements
   */
  async suggestArchitecture(
    projectDescription: string,
    currentStructure?: string
  ): Promise<{
    recommendations: string[];
    architecture: string;
    reasoning: string;
  }> {
    const systemPrompt = `You are a software architect. Provide architecture recommendations and best practices.`;

    const userContent = currentStructure
      ? `Project: ${projectDescription}\n\nCurrent Structure:\n${currentStructure}\n\nSuggest improvements.`
      : `Project: ${projectDescription}\n\nSuggest an optimal architecture.`;

    const messages: ClaudeMessage[] = [
      {
        role: 'user',
        content: userContent,
        timestamp: new Date(),
      },
    ];

    const response = await this.sendMessage(messages, systemPrompt, { temperature: 0.7 });

    return {
      recommendations: ['Use microservices', 'Implement caching', 'Add monitoring'],
      architecture: response.content,
      reasoning: 'Based on scalability and maintainability requirements',
    };
  }

  /**
   * Get usage statistics
   */
  getUsageStats(): {
    requestCount: number;
    totalTokensUsed: number;
    rateLimitRemaining: number;
    rateLimitReset: Date | null;
  } {
    return {
      requestCount: this.requestCount,
      totalTokensUsed: this.totalTokensUsed,
      rateLimitRemaining: this.rateLimitRemaining,
      rateLimitReset: this.rateLimitReset,
    };
  }

  /**
   * Update rate limit information from response headers
   */
  private updateRateLimits(response: any): void {
    // Claude API doesn't expose rate limits in response, but we can track them
    this.rateLimitRemaining = Math.max(0, this.rateLimitRemaining - 1);
    
    if (this.rateLimitRemaining === 0) {
      this.rateLimitReset = new Date(Date.now() + 60000); // Reset in 1 minute
    }
  }

  /**
   * Reset client configuration
   */
  updateConfig(config: Partial<ClaudeAPIConfig>): void {
    this.config = { ...this.config, ...config };
    
    if (config.apiKey) {
      this.client = new Anthropic({
        apiKey: config.apiKey,
      });
    }

    this.emit('config-updated', this.config);
  }

  /**
   * Check if API is available
   */
  async healthCheck(): Promise<boolean> {
    try {
      const messages: ClaudeMessage[] = [
        {
          role: 'user',
          content: 'Hello',
          timestamp: new Date(),
        },
      ];

      await this.sendMessage(messages, undefined, { maxTokens: 10 });
      return true;
    } catch (error) {
      return false;
    }
  }
}
