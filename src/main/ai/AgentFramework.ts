import { EventEmitter } from 'events';
import { ClaudeAPIClient } from './ClaudeAPIClient';
import { ContextManager } from './ContextManager';

export interface Agent {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  version: string;
  author: string;
  enabled: boolean;
  config: Record<string, any>;
}

export interface AgentPlugin {
  manifest: Agent;
  activate: (context: AgentContext) => Promise<void>;
  deactivate: () => Promise<void>;
  execute: (task: AgentTask) => Promise<AgentResult>;
}

export interface AgentContext {
  claudeClient: ClaudeAPIClient;
  contextManager: ContextManager;
  registerCommand: (command: string, handler: AgentCommandHandler) => void;
  registerTrigger: (event: string, handler: AgentTriggerHandler) => void;
  getWorkspaceFiles: () => Promise<string[]>;
  readFile: (path: string) => Promise<string>;
  writeFile: (path: string, content: string) => Promise<void>;
  showNotification: (message: string, type: 'info' | 'warning' | 'error') => void;
}

export interface AgentTask {
  id: string;
  type: string;
  input: any;
  context?: any;
  priority?: 'low' | 'medium' | 'high';
}

export interface AgentResult {
  success: boolean;
  output: any;
  error?: string;
  metadata?: Record<string, any>;
}

export type AgentCommandHandler = (args: any) => Promise<AgentResult>;
export type AgentTriggerHandler = (event: any) => Promise<void>;

/**
 * Agent Framework - Plugin system for custom AI agents
 */
export class AgentFramework extends EventEmitter {
  private agents: Map<string, AgentPlugin> = new Map();
  private commands: Map<string, AgentCommandHandler> = new Map();
  private triggers: Map<string, AgentTriggerHandler[]> = new Map();
  private taskQueue: AgentTask[] = [];
  private isProcessing: boolean = false;

  constructor(
    private claudeClient: ClaudeAPIClient,
    private contextManager: ContextManager
  ) {
    super();
  }

  /**
   * Register a new agent
   */
  async registerAgent(plugin: AgentPlugin): Promise<void> {
    try {
      const context = this.createAgentContext(plugin.manifest.id);
      
      await plugin.activate(context);
      
      this.agents.set(plugin.manifest.id, plugin);
      
      this.emit('agent-registered', plugin.manifest);
    } catch (error: any) {
      throw new Error(`Failed to register agent ${plugin.manifest.name}: ${error.message}`);
    }
  }

  /**
   * Unregister an agent
   */
  async unregisterAgent(agentId: string): Promise<void> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent not found: ${agentId}`);
    }

    try {
      await agent.deactivate();
      this.agents.delete(agentId);
      
      // Remove agent's commands
      for (const [cmd, handler] of this.commands.entries()) {
        if (cmd.startsWith(`${agentId}:`)) {
          this.commands.delete(cmd);
        }
      }
      
      this.emit('agent-unregistered', agent.manifest);
    } catch (error: any) {
      throw new Error(`Failed to unregister agent: ${error.message}`);
    }
  }

  /**
   * Execute agent task
   */
  async executeTask(task: AgentTask): Promise<AgentResult> {
    // Add to queue
    this.taskQueue.push(task);
    
    // Process queue if not already processing
    if (!this.isProcessing) {
      return this.processQueue();
    }

    // Wait for task to be processed
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        const processedTask = this.taskQueue.find(t => t.id === task.id);
        if (!processedTask) {
          clearInterval(checkInterval);
          resolve({ success: true, output: null });
        }
      }, 100);
    });
  }

  /**
   * Execute command
   */
  async executeCommand(command: string, args: any): Promise<AgentResult> {
    const handler = this.commands.get(command);
    if (!handler) {
      return {
        success: false,
        error: `Command not found: ${command}`,
      };
    }

    try {
      const result = await handler(args);
      this.emit('command-executed', { command, args, result });
      return result;
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Trigger event
   */
  async triggerEvent(event: string, data: any): Promise<void> {
    const handlers = this.triggers.get(event) || [];
    
    for (const handler of handlers) {
      try {
        await handler(data);
      } catch (error) {
        console.error(`Error in trigger handler for ${event}:`, error);
      }
    }
    
    this.emit('event-triggered', { event, data });
  }

  /**
   * Get all registered agents
   */
  getAgents(): Agent[] {
    return Array.from(this.agents.values()).map(p => p.manifest);
  }

  /**
   * Get agent by ID
   */
  getAgent(agentId: string): Agent | undefined {
    return this.agents.get(agentId)?.manifest;
  }

  /**
   * Create agent context
   */
  private createAgentContext(agentId: string): AgentContext {
    return {
      claudeClient: this.claudeClient,
      contextManager: this.contextManager,
      
      registerCommand: (command: string, handler: AgentCommandHandler) => {
        this.commands.set(`${agentId}:${command}`, handler);
      },
      
      registerTrigger: (event: string, handler: AgentTriggerHandler) => {
        if (!this.triggers.has(event)) {
          this.triggers.set(event, []);
        }
        this.triggers.get(event)!.push(handler);
      },
      
      getWorkspaceFiles: async () => {
        // Implementation would get files from workspace
        return [];
      },
      
      readFile: async (path: string) => {
        // Implementation would read file
        return '';
      },
      
      writeFile: async (path: string, content: string) => {
        // Implementation would write file
      },
      
      showNotification: (message: string, type: 'info' | 'warning' | 'error') => {
        this.emit('notification', { message, type });
      },
    };
  }

  /**
   * Process task queue
   */
  private async processQueue(): Promise<AgentResult> {
    this.isProcessing = true;
    
    while (this.taskQueue.length > 0) {
      const task = this.taskQueue.shift()!;
      
      try {
        // Find agent that can handle this task
        const agent = this.findAgentForTask(task);
        
        if (!agent) {
          this.emit('task-failed', { task, error: 'No agent found for task' });
          continue;
        }
        
        this.emit('task-started', task);
        
        const result = await agent.execute(task);
        
        this.emit('task-completed', { task, result });
        
        if (this.taskQueue.length === 0) {
          this.isProcessing = false;
          return result;
        }
      } catch (error: any) {
        this.emit('task-failed', { task, error: error.message });
      }
    }
    
    this.isProcessing = false;
    return { success: true, output: null };
  }

  /**
   * Find agent that can handle task
   */
  private findAgentForTask(task: AgentTask): AgentPlugin | undefined {
    for (const agent of this.agents.values()) {
      if (agent.manifest.capabilities.includes(task.type)) {
        return agent;
      }
    }
    return undefined;
  }
}

/**
 * Built-in Code Analysis Agent
 */
export class CodeAnalysisAgent implements AgentPlugin {
  manifest: Agent = {
    id: 'code-analysis',
    name: 'Code Analysis Agent',
    description: 'Analyzes code for quality, security, and performance issues',
    capabilities: ['analyze', 'lint', 'security-scan'],
    version: '1.0.0',
    author: 'IDE Team',
    enabled: true,
    config: {},
  };

  private context?: AgentContext;

  async activate(context: AgentContext): Promise<void> {
    this.context = context;
    
    context.registerCommand('analyze', async (args) => {
      const { code, language } = args;
      const analysis = await context.claudeClient.analyzeCode(code, language, 'all');
      return { success: true, output: analysis };
    });

    context.registerTrigger('file-saved', async (event) => {
      // Auto-analyze on file save
      const { file, content, language } = event;
      const analysis = await context.claudeClient.analyzeCode(content, language, 'all');
      
      if (analysis.issues.length > 0) {
        context.showNotification(
          `Found ${analysis.issues.length} issues in ${file}`,
          'warning'
        );
      }
    });
  }

  async deactivate(): Promise<void> {
    // Cleanup
  }

  async execute(task: AgentTask): Promise<AgentResult> {
    if (!this.context) {
      return { success: false, error: 'Agent not activated' };
    }

    const { code, language } = task.input;
    const analysis = await this.context.claudeClient.analyzeCode(code, language, 'all');
    
    return {
      success: true,
      output: analysis,
      metadata: {
        issueCount: analysis.issues.length,
        score: analysis.score,
      },
    };
  }
}

/**
 * Built-in Code Generation Agent
 */
export class CodeGenerationAgent implements AgentPlugin {
  manifest: Agent = {
    id: 'code-generation',
    name: 'Code Generation Agent',
    description: 'Generates code from natural language descriptions',
    capabilities: ['generate', 'scaffold', 'boilerplate'],
    version: '1.0.0',
    author: 'IDE Team',
    enabled: true,
    config: {},
  };

  private context?: AgentContext;

  async activate(context: AgentContext): Promise<void> {
    this.context = context;
    
    context.registerCommand('generate', async (args) => {
      const { description, language, context: codeContext } = args;
      const result = await context.claudeClient.generateCode(description, language, codeContext);
      return { success: true, output: result };
    });
  }

  async deactivate(): Promise<void> {
    // Cleanup
  }

  async execute(task: AgentTask): Promise<AgentResult> {
    if (!this.context) {
      return { success: false, error: 'Agent not activated' };
    }

    const { description, language, context } = task.input;
    const result = await this.context.claudeClient.generateCode(description, language, context);
    
    return {
      success: true,
      output: result,
    };
  }
}

/**
 * Built-in Documentation Agent
 */
export class DocumentationAgent implements AgentPlugin {
  manifest: Agent = {
    id: 'documentation',
    name: 'Documentation Agent',
    description: 'Generates and maintains code documentation',
    capabilities: ['document', 'explain', 'readme'],
    version: '1.0.0',
    author: 'IDE Team',
    enabled: true,
    config: {},
  };

  private context?: AgentContext;

  async activate(context: AgentContext): Promise<void> {
    this.context = context;
    
    context.registerCommand('document', async (args) => {
      const { code, language, format } = args;
      const docs = await context.claudeClient.generateDocumentation(code, language, format);
      return { success: true, output: docs };
    });

    context.registerCommand('explain', async (args) => {
      const { code, language, level } = args;
      const explanation = await context.claudeClient.explainCode(code, language, level);
      return { success: true, output: explanation };
    });
  }

  async deactivate(): Promise<void> {
    // Cleanup
  }

  async execute(task: AgentTask): Promise<AgentResult> {
    if (!this.context) {
      return { success: false, error: 'Agent not activated' };
    }

    if (task.type === 'document') {
      const { code, language, format } = task.input;
      const docs = await this.context.claudeClient.generateDocumentation(code, language, format);
      return { success: true, output: docs };
    } else if (task.type === 'explain') {
      const { code, language, level } = task.input;
      const explanation = await this.context.claudeClient.explainCode(code, language, level);
      return { success: true, output: explanation };
    }

    return { success: false, error: 'Unknown task type' };
  }
}
