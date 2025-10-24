import { EventEmitter } from 'events';
import { ClaudeAPIClient } from './ClaudeAPIClient';
import { ContextManager } from './ContextManager';
import { AgentFramework, CodeAnalysisAgent, CodeGenerationAgent, DocumentationAgent } from './AgentFramework';
import { RAGEngine } from './RAGEngine';
import { NaturalLanguageProcessor } from './NaturalLanguageProcessor';

export interface AISystemConfig {
  apiKey: string;
  enableRealTimeAnalysis?: boolean;
  enableAutoFix?: boolean;
  enableAutoDocumentation?: boolean;
  enableVoiceCommands?: boolean;
}

export interface RealTimeAnalysisResult {
  issues: Array<{
    line: number;
    column: number;
    severity: 'error' | 'warning' | 'info';
    message: string;
    suggestion: string;
    autoFixAvailable: boolean;
  }>;
  suggestions: string[];
  score: number;
}

export interface IntelligentSuggestion {
  type: 'completion' | 'refactor' | 'optimization' | 'pattern';
  text: string;
  description: string;
  confidence: number;
  range?: { start: number; end: number };
}

/**
 * Comprehensive AI System - Integrates all AI components
 */
export class ComprehensiveAISystem extends EventEmitter {
  private claudeClient: ClaudeAPIClient;
  private contextManager: ContextManager;
  private agentFramework: AgentFramework;
  private ragEngine: RAGEngine;
  private nlpProcessor: NaturalLanguageProcessor;
  
  private config: AISystemConfig;
  private isInitialized: boolean = false;
  private activeAnalysis: Map<string, NodeJS.Timeout> = new Map();

  constructor(config: AISystemConfig) {
    super();
    this.config = {
      enableRealTimeAnalysis: true,
      enableAutoFix: true,
      enableAutoDocumentation: true,
      enableVoiceCommands: false,
      ...config,
    };

    // Initialize all components
    this.claudeClient = new ClaudeAPIClient({ apiKey: config.apiKey });
    this.contextManager = new ContextManager();
    this.agentFramework = new AgentFramework(this.claudeClient, this.contextManager);
    this.ragEngine = new RAGEngine(this.claudeClient);
    this.nlpProcessor = new NaturalLanguageProcessor(this.claudeClient, this.contextManager);

    this.setupEventHandlers();
  }

  /**
   * Initialize the AI system
   */
  async initialize(projectPath: string): Promise<void> {
    try {
      this.emit('initialization-started');

      // Initialize context manager
      await this.contextManager.initialize();
      await this.contextManager.createSession(projectPath);

      // Register built-in agents
      await this.agentFramework.registerAgent(new CodeAnalysisAgent());
      await this.agentFramework.registerAgent(new CodeGenerationAgent());
      await this.agentFramework.registerAgent(new DocumentationAgent());

      // Index project for RAG
      this.emit('indexing-started');
      const indexedCount = await this.ragEngine.indexRepository(projectPath);
      this.emit('indexing-completed', { count: indexedCount });

      this.isInitialized = true;
      this.emit('initialization-completed');
    } catch (error: any) {
      this.emit('initialization-failed', error);
      throw new Error(`Failed to initialize AI system: ${error.message}`);
    }
  }

  /**
   * Real-time code analysis
   */
  async analyzeCodeRealTime(
    filePath: string,
    code: string,
    language: string
  ): Promise<RealTimeAnalysisResult> {
    if (!this.config.enableRealTimeAnalysis) {
      return { issues: [], suggestions: [], score: 100 };
    }

    try {
      // Debounce analysis
      if (this.activeAnalysis.has(filePath)) {
        clearTimeout(this.activeAnalysis.get(filePath)!);
      }

      return new Promise((resolve) => {
        const timeout = setTimeout(async () => {
          this.activeAnalysis.delete(filePath);

          // Perform analysis
          const analysis = await this.claudeClient.analyzeCode(code, language, 'all');

          // Add context to issues
          const issues = analysis.issues.map(issue => ({
            ...issue,
            column: 0,
            autoFixAvailable: issue.severity === 'error',
          }));

          const result: RealTimeAnalysisResult = {
            issues,
            suggestions: analysis.suggestions || [],
            score: analysis.score,
          };

          this.emit('real-time-analysis', { filePath, result });
          resolve(result);
        }, 500); // 500ms debounce

        this.activeAnalysis.set(filePath, timeout);
      });
    } catch (error: any) {
      throw new Error(`Real-time analysis failed: ${error.message}`);
    }
  }

  /**
   * Intelligent error detection and fixing
   */
  async detectAndFixError(
    code: string,
    language: string,
    error: string
  ): Promise<{
    fixedCode: string;
    explanation: string;
    confidence: number;
  }> {
    try {
      this.emit('error-fix-started', { error });

      const result = await this.claudeClient.fixCode(code, language, error);

      const response = {
        fixedCode: result.fixedCode,
        explanation: result.explanation,
        confidence: 0.85,
      };

      this.emit('error-fix-completed', response);

      return response;
    } catch (error: any) {
      throw new Error(`Error fixing failed: ${error.message}`);
    }
  }

  /**
   * Auto-generate documentation
   */
  async autoGenerateDocumentation(
    code: string,
    language: string,
    format: 'jsdoc' | 'markdown' | 'inline' = 'jsdoc'
  ): Promise<string> {
    if (!this.config.enableAutoDocumentation) {
      return '';
    }

    try {
      this.emit('documentation-generation-started');

      const docs = await this.claudeClient.generateDocumentation(code, language, format);

      this.emit('documentation-generation-completed', { docs });

      return docs;
    } catch (error: any) {
      throw new Error(`Documentation generation failed: ${error.message}`);
    }
  }

  /**
   * Code explanation and learning assistance
   */
  async explainCodeForLearning(
    code: string,
    language: string,
    userLevel: 'beginner' | 'intermediate' | 'expert' = 'intermediate'
  ): Promise<{
    explanation: string;
    keyConceptsexamples: string[];
    relatedTopics: string[];
  }> {
    try {
      const explanation = await this.claudeClient.explainCode(code, language, userLevel);

      // Extract key concepts and examples using Claude
      const systemPrompt = `Extract key concepts, examples, and related topics from the explanation. Return as JSON.`;
      
      const messages = [
        {
          role: 'user' as const,
          content: `Explanation: ${explanation}\n\nExtract: key concepts (array), examples (array), related topics (array)`,
          timestamp: new Date(),
        },
      ];

      const response = await this.claudeClient.sendMessage(messages, systemPrompt, {
        temperature: 0.3,
      });

      let parsed = {
        keyConcepts: ['Core functionality'],
        examples: ['See code above'],
        relatedTopics: ['Related patterns'],
      };

      try {
        const jsonMatch = response.content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        // Use defaults
      }

      return {
        explanation,
        keyConcepts: parsed.keyConcepts,
        examples: parsed.examples,
        relatedTopics: parsed.relatedTopics,
      };
    } catch (error: any) {
      throw new Error(`Code explanation failed: ${error.message}`);
    }
  }

  /**
   * Project architecture recommendations
   */
  async getArchitectureRecommendations(
    projectDescription: string,
    currentFiles?: string[]
  ): Promise<{
    recommendations: Array<{
      category: string;
      suggestion: string;
      priority: 'high' | 'medium' | 'low';
      reasoning: string;
    }>;
    proposedStructure: string;
    bestPractices: string[];
  }> {
    try {
      this.emit('architecture-analysis-started');

      const currentStructure = currentFiles ? currentFiles.join('\n') : undefined;
      
      const result = await this.claudeClient.suggestArchitecture(
        projectDescription,
        currentStructure
      );

      const recommendations = result.recommendations.map((rec, index) => ({
        category: 'Architecture',
        suggestion: rec,
        priority: (index === 0 ? 'high' : index === 1 ? 'medium' : 'low') as 'high' | 'medium' | 'low',
        reasoning: result.reasoning,
      }));

      const response = {
        recommendations,
        proposedStructure: result.architecture,
        bestPractices: [
          'Follow SOLID principles',
          'Implement proper error handling',
          'Use dependency injection',
          'Write comprehensive tests',
        ],
      };

      this.emit('architecture-analysis-completed', response);

      return response;
    } catch (error: any) {
      throw new Error(`Architecture analysis failed: ${error.message}`);
    }
  }

  /**
   * Intelligent code completion
   */
  async getIntelligentSuggestions(
    code: string,
    cursorPosition: number,
    language: string
  ): Promise<IntelligentSuggestion[]> {
    try {
      // Get context around cursor
      const contextBefore = code.substring(Math.max(0, cursorPosition - 200), cursorPosition);
      const contextAfter = code.substring(cursorPosition, Math.min(code.length, cursorPosition + 100));

      // Get relevant context from RAG
      const ragContext = await this.ragEngine.getContext(contextBefore, 1000);

      // Generate suggestions
      const systemPrompt = `You are a code completion assistant. Provide intelligent code suggestions based on context.`;
      
      const messages = [
        {
          role: 'user' as const,
          content: `Language: ${language}\n\nCode before cursor:\n${contextBefore}\n\nCode after cursor:\n${contextAfter}\n\nContext:\n${ragContext}\n\nProvide 3-5 intelligent suggestions for what should come next.`,
          timestamp: new Date(),
        },
      ];

      const response = await this.claudeClient.sendMessage(messages, systemPrompt, {
        temperature: 0.7,
        maxTokens: 500,
      });

      // Parse suggestions (simplified)
      const suggestions: IntelligentSuggestion[] = [
        {
          type: 'completion',
          text: response.content.substring(0, 100),
          description: 'AI-suggested completion',
          confidence: 0.8,
        },
      ];

      return suggestions;
    } catch (error: any) {
      return [];
    }
  }

  /**
   * Process natural language command
   */
  async processNaturalLanguage(input: string): Promise<any> {
    try {
      const result = await this.nlpProcessor.processInput(input);
      this.emit('nl-processed', result);
      return result;
    } catch (error: any) {
      throw new Error(`Natural language processing failed: ${error.message}`);
    }
  }

  /**
   * Process voice command
   */
  async processVoiceCommand(transcript: string, confidence: number): Promise<any> {
    if (!this.config.enableVoiceCommands) {
      throw new Error('Voice commands are disabled');
    }

    try {
      const result = await this.nlpProcessor.processVoiceCommand(transcript, confidence);
      this.emit('voice-command-processed', result);
      return result;
    } catch (error: any) {
      throw new Error(`Voice command processing failed: ${error.message}`);
    }
  }

  /**
   * Search codebase with natural language
   */
  async searchWithNaturalLanguage(query: string): Promise<any[]> {
    try {
      const results = await this.ragEngine.search({
        query,
        maxResults: 10,
      });

      return results.map(r => ({
        file: r.document.metadata.source,
        score: r.score,
        relevantContent: r.relevantChunks.map(c => c.content).join('\n\n'),
      }));
    } catch (error: any) {
      throw new Error(`Search failed: ${error.message}`);
    }
  }

  /**
   * Add file to context
   */
  async addFileToContext(filePath: string, content: string, language: string): Promise<void> {
    await this.contextManager.addFileToContext(filePath, content, language);
    
    // Also index for RAG
    await this.ragEngine.indexDocument(content, {
      source: filePath,
      type: 'code',
      language,
      created: new Date(),
      modified: new Date(),
      tags: [language],
    });
  }

  /**
   * Update file in context
   */
  async updateFileInContext(filePath: string, content: string): Promise<void> {
    await this.contextManager.updateFileInContext(filePath, content);
  }

  /**
   * Execute agent command
   */
  async executeAgentCommand(command: string, args: any): Promise<any> {
    return this.agentFramework.executeCommand(command, args);
  }

  /**
   * Get system statistics
   */
  getStatistics(): {
    claude: any;
    rag: any;
    agents: any;
    context: any;
  } {
    return {
      claude: this.claudeClient.getUsageStats(),
      rag: this.ragEngine.getStats(),
      agents: {
        count: this.agentFramework.getAgents().length,
        agents: this.agentFramework.getAgents(),
      },
      context: {
        session: this.contextManager.getActiveSession(),
      },
    };
  }

  /**
   * Setup event handlers
   */
  private setupEventHandlers(): void {
    // Forward Claude events
    this.claudeClient.on('request-complete', (data) => {
      this.emit('ai-request-complete', data);
    });

    this.claudeClient.on('stream-chunk', (data) => {
      this.emit('ai-stream-chunk', data);
    });

    // Forward context events
    this.contextManager.on('file-added', (data) => {
      this.emit('context-file-added', data);
    });

    // Forward agent events
    this.agentFramework.on('task-completed', (data) => {
      this.emit('agent-task-completed', data);
    });

    // Forward RAG events
    this.ragEngine.on('document-indexed', (data) => {
      this.emit('document-indexed', data);
    });

    // Forward NLP events
    this.nlpProcessor.on('intent-detected', (data) => {
      this.emit('intent-detected', data);
    });
  }

  /**
   * Check if system is ready
   */
  isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<AISystemConfig>): void {
    this.config = { ...this.config, ...config };
    
    if (config.apiKey) {
      this.claudeClient.updateConfig({ apiKey: config.apiKey });
    }

    this.emit('config-updated', this.config);
  }

  /**
   * Dispose system
   */
  async dispose(): Promise<void> {
    // Clear active analysis timers
    for (const timeout of this.activeAnalysis.values()) {
      clearTimeout(timeout);
    }
    this.activeAnalysis.clear();

    // Dispose components
    await this.contextManager.dispose();
    this.ragEngine.clear();

    this.emit('disposed');
  }
}
