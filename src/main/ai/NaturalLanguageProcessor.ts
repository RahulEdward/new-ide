import { EventEmitter } from 'events';
import { ClaudeAPIClient } from './ClaudeAPIClient';
import { ContextManager } from './ContextManager';

export interface NLPIntent {
  action: 'generate' | 'modify' | 'explain' | 'fix' | 'refactor' | 'document' | 'search' | 'navigate';
  target?: string;
  parameters: Record<string, any>;
  confidence: number;
}

export interface CodeGenerationRequest {
  description: string;
  language: string;
  context?: string;
  style?: 'functional' | 'object-oriented' | 'procedural';
  includeTests?: boolean;
  includeComments?: boolean;
}

export interface CodeModificationRequest {
  code: string;
  instruction: string;
  language: string;
  preserveStructure?: boolean;
}

export interface VoiceCommand {
  transcript: string;
  confidence: number;
  timestamp: Date;
}

/**
 * Natural Language Processor - Voice and text to code conversion
 */
export class NaturalLanguageProcessor extends EventEmitter {
  private intentPatterns: Map<string, RegExp[]> = new Map();
  private commandHistory: VoiceCommand[] = [];

  constructor(
    private claudeClient: ClaudeAPIClient,
    private contextManager: ContextManager
  ) {
    super();
    this.initializeIntentPatterns();
  }

  /**
   * Process natural language input
   */
  async processInput(input: string): Promise<{
    intent: NLPIntent;
    response: any;
  }> {
    try {
      // Detect intent
      const intent = await this.detectIntent(input);
      
      this.emit('intent-detected', intent);
      
      // Execute based on intent
      let response: any;
      
      switch (intent.action) {
        case 'generate':
          response = await this.handleGenerate(input, intent);
          break;
        case 'modify':
          response = await this.handleModify(input, intent);
          break;
        case 'explain':
          response = await this.handleExplain(input, intent);
          break;
        case 'fix':
          response = await this.handleFix(input, intent);
          break;
        case 'refactor':
          response = await this.handleRefactor(input, intent);
          break;
        case 'document':
          response = await this.handleDocument(input, intent);
          break;
        case 'search':
          response = await this.handleSearch(input, intent);
          break;
        case 'navigate':
          response = await this.handleNavigate(input, intent);
          break;
        default:
          response = await this.handleGeneral(input);
      }
      
      this.emit('input-processed', { input, intent, response });
      
      return { intent, response };
    } catch (error: any) {
      throw new Error(`Failed to process input: ${error.message}`);
    }
  }

  /**
   * Process voice command
   */
  async processVoiceCommand(transcript: string, confidence: number): Promise<any> {
    const command: VoiceCommand = {
      transcript,
      confidence,
      timestamp: new Date(),
    };
    
    this.commandHistory.push(command);
    
    // Keep only recent commands
    if (this.commandHistory.length > 100) {
      this.commandHistory = this.commandHistory.slice(-100);
    }
    
    this.emit('voice-command', command);
    
    // Process as normal input
    return this.processInput(transcript);
  }

  /**
   * Convert text to code
   */
  async textToCode(request: CodeGenerationRequest): Promise<{
    code: string;
    explanation: string;
    tests?: string;
  }> {
    try {
      // Get relevant context
      const context = await this.contextManager.getRelevantContext(request.description);
      
      // Build prompt
      let prompt = `Generate ${request.language} code for: ${request.description}\n\n`;
      
      if (request.style) {
        prompt += `Style: ${request.style}\n`;
      }
      
      if (request.includeComments) {
        prompt += `Include detailed comments\n`;
      }
      
      if (context) {
        prompt += `\nContext:\n${context}\n`;
      }
      
      // Generate code
      const result = await this.claudeClient.generateCode(
        request.description,
        request.language,
        context
      );
      
      let tests: string | undefined;
      
      // Generate tests if requested
      if (request.includeTests) {
        tests = await this.claudeClient.generateTests(
          result.code,
          request.language
        );
      }
      
      return {
        code: result.code,
        explanation: result.explanation,
        tests,
      };
    } catch (error: any) {
      throw new Error(`Text to code conversion failed: ${error.message}`);
    }
  }

  /**
   * Modify code with natural language
   */
  async modifyCodeWithNL(request: CodeModificationRequest): Promise<{
    modifiedCode: string;
    changes: string[];
    explanation: string;
  }> {
    try {
      const systemPrompt = `You are a code modification assistant. Modify the code according to the instruction while ${
        request.preserveStructure ? 'preserving the overall structure' : 'making any necessary structural changes'
      }.`;
      
      const messages = [
        {
          role: 'user' as const,
          content: `Instruction: ${request.instruction}\n\nOriginal Code:\n\`\`\`${request.language}\n${request.code}\n\`\`\`\n\nProvide the modified code and explain the changes.`,
          timestamp: new Date(),
        },
      ];
      
      const response = await this.claudeClient.sendMessage(messages, systemPrompt);
      
      // Extract modified code
      const codeMatch = response.content.match(/```[\w]*\n([\s\S]*?)```/);
      const modifiedCode = codeMatch ? codeMatch[1].trim() : request.code;
      
      // Extract explanation
      const explanation = response.content.replace(/```[\w]*\n[\s\S]*?```/g, '').trim();
      
      // Detect changes
      const changes = this.detectCodeChanges(request.code, modifiedCode);
      
      return {
        modifiedCode,
        changes,
        explanation,
      };
    } catch (error: any) {
      throw new Error(`Code modification failed: ${error.message}`);
    }
  }

  /**
   * Parse complex natural language query
   */
  async parseComplexQuery(query: string): Promise<{
    mainIntent: string;
    subIntents: string[];
    entities: Record<string, string>;
    requirements: string[];
  }> {
    const systemPrompt = `You are a query parser. Parse the natural language query and extract:
1. Main intent (what the user wants to do)
2. Sub-intents (additional actions)
3. Entities (specific things mentioned)
4. Requirements (constraints or specifications)

Return as JSON.`;
    
    const messages = [
      {
        role: 'user' as const,
        content: `Parse this query: "${query}"`,
        timestamp: new Date(),
      },
    ];
    
    const response = await this.claudeClient.sendMessage(messages, systemPrompt, {
      temperature: 0.3,
    });
    
    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      // Fallback
    }
    
    return {
      mainIntent: query,
      subIntents: [],
      entities: {},
      requirements: [],
    };
  }

  /**
   * Detect intent from input
   */
  private async detectIntent(input: string): Promise<NLPIntent> {
    const lowerInput = input.toLowerCase();
    
    // Check patterns
    for (const [action, patterns] of this.intentPatterns.entries()) {
      for (const pattern of patterns) {
        if (pattern.test(lowerInput)) {
          return {
            action: action as NLPIntent['action'],
            parameters: this.extractParameters(input, pattern),
            confidence: 0.9,
          };
        }
      }
    }
    
    // Use Claude for complex intent detection
    const systemPrompt = `Detect the intent from the user input. Return JSON with: action, target, parameters, confidence.
Actions: generate, modify, explain, fix, refactor, document, search, navigate`;
    
    const messages = [
      {
        role: 'user' as const,
        content: input,
        timestamp: new Date(),
      },
    ];
    
    const response = await this.claudeClient.sendMessage(messages, systemPrompt, {
      temperature: 0.3,
      maxTokens: 200,
    });
    
    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      // Fallback
    }
    
    return {
      action: 'generate',
      parameters: {},
      confidence: 0.5,
    };
  }

  /**
   * Initialize intent patterns
   */
  private initializeIntentPatterns(): void {
    this.intentPatterns.set('generate', [
      /^(create|generate|make|build|write)\s+(a\s+)?(function|class|component|module|file)/i,
      /^(create|generate|make)\s+.*\s+(for|that|to)/i,
    ]);
    
    this.intentPatterns.set('modify', [
      /^(change|modify|update|edit|alter)\s+/i,
      /^(add|remove|delete)\s+.*\s+(to|from)/i,
    ]);
    
    this.intentPatterns.set('explain', [
      /^(explain|describe|what\s+does|what\s+is|how\s+does)/i,
      /^(tell\s+me\s+about|show\s+me\s+how)/i,
    ]);
    
    this.intentPatterns.set('fix', [
      /^(fix|repair|correct|debug)\s+/i,
      /^(solve|resolve)\s+.*\s+(error|bug|issue|problem)/i,
    ]);
    
    this.intentPatterns.set('refactor', [
      /^(refactor|improve|optimize|clean\s+up)/i,
      /^(make\s+.*\s+(better|cleaner|faster))/i,
    ]);
    
    this.intentPatterns.set('document', [
      /^(document|add\s+documentation|write\s+docs)/i,
      /^(add\s+comments|comment\s+this)/i,
    ]);
    
    this.intentPatterns.set('search', [
      /^(find|search|look\s+for|where\s+is)/i,
      /^(show\s+me|locate)/i,
    ]);
    
    this.intentPatterns.set('navigate', [
      /^(go\s+to|open|navigate\s+to)/i,
      /^(jump\s+to|switch\s+to)/i,
    ]);
  }

  /**
   * Extract parameters from input
   */
  private extractParameters(input: string, pattern: RegExp): Record<string, any> {
    const match = pattern.exec(input);
    const parameters: Record<string, any> = {};
    
    if (match) {
      // Extract captured groups
      for (let i = 1; i < match.length; i++) {
        parameters[`param${i}`] = match[i];
      }
    }
    
    return parameters;
  }

  /**
   * Handle generate intent
   */
  private async handleGenerate(input: string, intent: NLPIntent): Promise<any> {
    const language = this.detectLanguageFromInput(input);
    const context = await this.contextManager.getRelevantContext(input);
    
    return this.textToCode({
      description: input,
      language,
      context,
      includeComments: true,
    });
  }

  /**
   * Handle modify intent
   */
  private async handleModify(input: string, intent: NLPIntent): Promise<any> {
    // Would need current file context
    return { message: 'Modification intent detected', instruction: input };
  }

  /**
   * Handle explain intent
   */
  private async handleExplain(input: string, intent: NLPIntent): Promise<any> {
    // Would need code to explain from context
    return { message: 'Explanation intent detected', query: input };
  }

  /**
   * Handle fix intent
   */
  private async handleFix(input: string, intent: NLPIntent): Promise<any> {
    return { message: 'Fix intent detected', issue: input };
  }

  /**
   * Handle refactor intent
   */
  private async handleRefactor(input: string, intent: NLPIntent): Promise<any> {
    return { message: 'Refactor intent detected', instruction: input };
  }

  /**
   * Handle document intent
   */
  private async handleDocument(input: string, intent: NLPIntent): Promise<any> {
    return { message: 'Documentation intent detected', request: input };
  }

  /**
   * Handle search intent
   */
  private async handleSearch(input: string, intent: NLPIntent): Promise<any> {
    return { message: 'Search intent detected', query: input };
  }

  /**
   * Handle navigate intent
   */
  private async handleNavigate(input: string, intent: NLPIntent): Promise<any> {
    return { message: 'Navigation intent detected', target: input };
  }

  /**
   * Handle general query
   */
  private async handleGeneral(input: string): Promise<any> {
    const messages = [
      {
        role: 'user' as const,
        content: input,
        timestamp: new Date(),
      },
    ];
    
    const response = await this.claudeClient.sendMessage(messages);
    return { message: response.content };
  }

  /**
   * Detect language from input
   */
  private detectLanguageFromInput(input: string): string {
    const lowerInput = input.toLowerCase();
    
    if (lowerInput.includes('typescript') || lowerInput.includes('tsx')) return 'typescript';
    if (lowerInput.includes('javascript') || lowerInput.includes('jsx')) return 'javascript';
    if (lowerInput.includes('python')) return 'python';
    if (lowerInput.includes('java')) return 'java';
    if (lowerInput.includes('c++') || lowerInput.includes('cpp')) return 'cpp';
    if (lowerInput.includes('rust')) return 'rust';
    if (lowerInput.includes('go')) return 'go';
    
    return 'typescript'; // Default
  }

  /**
   * Detect code changes
   */
  private detectCodeChanges(oldCode: string, newCode: string): string[] {
    const changes: string[] = [];
    
    if (oldCode.length !== newCode.length) {
      changes.push(`Code length changed from ${oldCode.length} to ${newCode.length} characters`);
    }
    
    const oldLines = oldCode.split('\n');
    const newLines = newCode.split('\n');
    
    if (oldLines.length !== newLines.length) {
      changes.push(`Line count changed from ${oldLines.length} to ${newLines.length}`);
    }
    
    return changes;
  }

  /**
   * Get command history
   */
  getCommandHistory(): VoiceCommand[] {
    return this.commandHistory;
  }
}
