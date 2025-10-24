import React, { useState, useCallback, useRef } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  MiniMap,
  addEdge,
  Connection,
  useNodesState,
  useEdgesState,
} from 'reactflow';
import 'reactflow/dist/style.css';
import './VisualAgentBuilder.css';

export interface AgentNode {
  id: string;
  type: 'trigger' | 'skill' | 'condition' | 'action' | 'output';
  data: {
    label: string;
    config: any;
    icon: string;
  };
  position: { x: number; y: number };
}

export interface AgentSkill {
  id: string;
  name: string;
  description: string;
  category: 'code' | 'debug' | 'test' | 'docs' | 'security' | 'performance';
  parameters: SkillParameter[];
  icon: string;
}

export interface SkillParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  required: boolean;
  default?: any;
  description: string;
}

export interface AgentDefinition {
  id: string;
  name: string;
  description: string;
  type: 'code-gen' | 'debugger' | 'architect' | 'tester' | 'documenter' | 'security' | 'optimizer';
  workflow: AgentNode[];
  connections: Edge[];
  prompts: PromptTemplate[];
  capabilities: string[];
  config: AgentConfig;
}

export interface PromptTemplate {
  id: string;
  name: string;
  template: string;
  variables: string[];
  systemPrompt?: string;
}

export interface AgentConfig {
  temperature: number;
  maxTokens: number;
  topP: number;
  frequencyPenalty: number;
  presencePenalty: number;
  timeout: number;
}

export interface VisualAgentBuilderProps {
  onSave: (agent: AgentDefinition) => void;
  onTest: (agent: AgentDefinition) => Promise<any>;
  initialAgent?: AgentDefinition;
}

const availableSkills: AgentSkill[] = [
  {
    id: 'code-analysis',
    name: 'Code Analysis',
    description: 'Analyze code quality and structure',
    category: 'code',
    icon: '🔍',
    parameters: [
      { name: 'code', type: 'string', required: true, description: 'Code to analyze' },
      { name: 'language', type: 'string', required: true, description: 'Programming language' },
    ],
  },
  {
    id: 'code-generation',
    name: 'Code Generation',
    description: 'Generate code from description',
    category: 'code',
    icon: '✨',
    parameters: [
      { name: 'description', type: 'string', required: true, description: 'What to generate' },
      { name: 'language', type: 'string', required: true, description: 'Target language' },
    ],
  },
  {
    id: 'bug-detection',
    name: 'Bug Detection',
    description: 'Find bugs and issues in code',
    category: 'debug',
    icon: '🐛',
    parameters: [
      { name: 'code', type: 'string', required: true, description: 'Code to check' },
    ],
  },
  {
    id: 'test-generation',
    name: 'Test Generation',
    description: 'Generate unit tests',
    category: 'test',
    icon: '🧪',
    parameters: [
      { name: 'code', type: 'string', required: true, description: 'Code to test' },
      { name: 'framework', type: 'string', required: false, description: 'Test framework' },
    ],
  },
  {
    id: 'documentation',
    name: 'Documentation',
    description: 'Generate documentation',
    category: 'docs',
    icon: '📚',
    parameters: [
      { name: 'code', type: 'string', required: true, description: 'Code to document' },
      { name: 'format', type: 'string', required: false, description: 'Doc format' },
    ],
  },
  {
    id: 'security-scan',
    name: 'Security Scan',
    description: 'Scan for security vulnerabilities',
    category: 'security',
    icon: '🔒',
    parameters: [
      { name: 'code', type: 'string', required: true, description: 'Code to scan' },
    ],
  },
  {
    id: 'performance-analysis',
    name: 'Performance Analysis',
    description: 'Analyze performance bottlenecks',
    category: 'performance',
    icon: '⚡',
    parameters: [
      { name: 'code', type: 'string', required: true, description: 'Code to analyze' },
    ],
  },
];

export const VisualAgentBuilder: React.FC<VisualAgentBuilderProps> = ({
  onSave,
  onTest,
  initialAgent,
}) => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [agentName, setAgentName] = useState(initialAgent?.name || 'New Agent');
  const [agentDescription, setAgentDescription] = useState(initialAgent?.description || '');
  const [agentType, setAgentType] = useState<AgentDefinition['type']>(initialAgent?.type || 'code-gen');
  const [activeTab, setActiveTab] = useState<'workflow' | 'prompts' | 'config' | 'test'>('workflow');
  const [prompts, setPrompts] = useState<PromptTemplate[]>(initialAgent?.prompts || []);
  const [config, setConfig] = useState<AgentConfig>(initialAgent?.config || {
    temperature: 0.7,
    maxTokens: 2000,
    topP: 1,
    frequencyPenalty: 0,
    presencePenalty: 0,
    timeout: 30000,
  });
  const [testInput, setTestInput] = useState('');
  const [testOutput, setTestOutput] = useState<any>(null);
  const [isTesting, setIsTesting] = useState(false);

  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow');
      const skill = availableSkills.find(s => s.id === type);

      if (!skill || !reactFlowWrapper.current) return;

      const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
      const position = {
        x: event.clientX - reactFlowBounds.left,
        y: event.clientY - reactFlowBounds.top,
      };

      const newNode: Node = {
        id: `${skill.id}-${Date.now()}`,
        type: 'default',
        position,
        data: {
          label: skill.name,
          icon: skill.icon,
          skill: skill,
        },
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [setNodes]
  );

  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
  }, []);

  const handleSave = () => {
    const agent: AgentDefinition = {
      id: initialAgent?.id || `agent-${Date.now()}`,
      name: agentName,
      description: agentDescription,
      type: agentType,
      workflow: nodes as any,
      connections: edges,
      prompts,
      capabilities: nodes.map(n => n.data.skill?.name).filter(Boolean),
      config,
    };

    onSave(agent);
  };

  const handleTest = async () => {
    setIsTesting(true);
    try {
      const agent: AgentDefinition = {
        id: 'test-agent',
        name: agentName,
        description: agentDescription,
        type: agentType,
        workflow: nodes as any,
        connections: edges,
        prompts,
        capabilities: [],
        config,
      };

      const result = await onTest(agent);
      setTestOutput(result);
    } catch (error: any) {
      setTestOutput({ error: error.message });
    } finally {
      setIsTesting(false);
    }
  };

  const addPrompt = () => {
    const newPrompt: PromptTemplate = {
      id: `prompt-${Date.now()}`,
      name: 'New Prompt',
      template: '',
      variables: [],
    };
    setPrompts([...prompts, newPrompt]);
  };

  const updatePrompt = (id: string, updates: Partial<PromptTemplate>) => {
    setPrompts(prompts.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const deletePrompt = (id: string) => {
    setPrompts(prompts.filter(p => p.id !== id));
  };

  return (
    <div className="visual-agent-builder">
      {/* Header */}
      <div className="builder-header">
        <div className="header-left">
          <input
            type="text"
            className="agent-name-input"
            value={agentName}
            onChange={(e) => setAgentName(e.target.value)}
            placeholder="Agent Name"
          />
          <select
            className="agent-type-select"
            value={agentType}
            onChange={(e) => setAgentType(e.target.value as any)}
          >
            <option value="code-gen">Code Generator</option>
            <option value="debugger">Debugger</option>
            <option value="architect">Architect</option>
            <option value="tester">Tester</option>
            <option value="documenter">Documenter</option>
            <option value="security">Security Auditor</option>
            <option value="optimizer">Performance Optimizer</option>
          </select>
        </div>
        <div className="header-actions">
          <button className="btn-secondary" onClick={handleTest}>
            🧪 Test Agent
          </button>
          <button className="btn-primary" onClick={handleSave}>
            💾 Save Agent
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="builder-tabs">
        <button
          className={`tab ${activeTab === 'workflow' ? 'active' : ''}`}
          onClick={() => setActiveTab('workflow')}
        >
          🔄 Workflow
        </button>
        <button
          className={`tab ${activeTab === 'prompts' ? 'active' : ''}`}
          onClick={() => setActiveTab('prompts')}
        >
          📝 Prompts
        </button>
        <button
          className={`tab ${activeTab === 'config' ? 'active' : ''}`}
          onClick={() => setActiveTab('config')}
        >
          ⚙️ Configuration
        </button>
        <button
          className={`tab ${activeTab === 'test' ? 'active' : ''}`}
          onClick={() => setActiveTab('test')}
        >
          🧪 Testing
        </button>
      </div>

      {/* Content */}
      <div className="builder-content">
        {activeTab === 'workflow' && (
          <div className="workflow-designer">
            {/* Skills Palette */}
            <div className="skills-palette">
              <h3>Skills & Capabilities</h3>
              <div className="skills-list">
                {availableSkills.map((skill) => (
                  <div
                    key={skill.id}
                    className="skill-card"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/reactflow', skill.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                  >
                    <span className="skill-icon">{skill.icon}</span>
                    <div className="skill-info">
                      <div className="skill-name">{skill.name}</div>
                      <div className="skill-description">{skill.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Flow Canvas */}
            <div className="flow-canvas" ref={reactFlowWrapper}>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onDrop={onDrop}
                onDragOver={onDragOver}
                onNodeClick={onNodeClick}
                fitView
              >
                <Controls />
                <Background />
                <MiniMap />
              </ReactFlow>
            </div>

            {/* Node Properties */}
            {selectedNode && (
              <div className="node-properties">
                <h3>Node Properties</h3>
                <div className="property-group">
                  <label>Name</label>
                  <input
                    type="text"
                    value={selectedNode.data.label}
                    onChange={(e) => {
                      setNodes(nodes.map(n =>
                        n.id === selectedNode.id
                          ? { ...n, data: { ...n.data, label: e.target.value } }
                          : n
                      ));
                    }}
                  />
                </div>
                {selectedNode.data.skill && (
                  <>
                    <div className="property-group">
                      <label>Description</label>
                      <p>{selectedNode.data.skill.description}</p>
                    </div>
                    <div className="property-group">
                      <label>Parameters</label>
                      {selectedNode.data.skill.parameters.map((param: SkillParameter) => (
                        <div key={param.name} className="parameter-field">
                          <label>{param.name} {param.required && '*'}</label>
                          <input
                            type="text"
                            placeholder={param.description}
                          />
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'prompts' && (
          <div className="prompts-editor">
            <div className="prompts-header">
              <h3>Prompt Templates</h3>
              <button className="btn-primary" onClick={addPrompt}>
                + Add Prompt
              </button>
            </div>
            <div className="prompts-list">
              {prompts.map((prompt) => (
                <div key={prompt.id} className="prompt-card">
                  <div className="prompt-header">
                    <input
                      type="text"
                      className="prompt-name"
                      value={prompt.name}
                      onChange={(e) => updatePrompt(prompt.id, { name: e.target.value })}
                    />
                    <button
                      className="btn-delete"
                      onClick={() => deletePrompt(prompt.id)}
                    >
                      🗑️
                    </button>
                  </div>
                  <div className="prompt-body">
                    <label>System Prompt</label>
                    <textarea
                      className="prompt-textarea"
                      value={prompt.systemPrompt || ''}
                      onChange={(e) => updatePrompt(prompt.id, { systemPrompt: e.target.value })}
                      placeholder="System instructions for the AI..."
                      rows={3}
                    />
                    <label>Template</label>
                    <textarea
                      className="prompt-textarea"
                      value={prompt.template}
                      onChange={(e) => updatePrompt(prompt.id, { template: e.target.value })}
                      placeholder="Use {{variable}} for dynamic content..."
                      rows={5}
                    />
                    <div className="prompt-variables">
                      <label>Variables: {prompt.variables.join(', ') || 'None'}</label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'config' && (
          <div className="config-panel">
            <h3>Agent Configuration</h3>
            <div className="config-grid">
              <div className="config-group">
                <label>Temperature</label>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={config.temperature}
                  onChange={(e) => setConfig({ ...config, temperature: parseFloat(e.target.value) })}
                />
                <span>{config.temperature}</span>
              </div>
              <div className="config-group">
                <label>Max Tokens</label>
                <input
                  type="number"
                  value={config.maxTokens}
                  onChange={(e) => setConfig({ ...config, maxTokens: parseInt(e.target.value) })}
                />
              </div>
              <div className="config-group">
                <label>Top P</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={config.topP}
                  onChange={(e) => setConfig({ ...config, topP: parseFloat(e.target.value) })}
                />
                <span>{config.topP}</span>
              </div>
              <div className="config-group">
                <label>Timeout (ms)</label>
                <input
                  type="number"
                  value={config.timeout}
                  onChange={(e) => setConfig({ ...config, timeout: parseInt(e.target.value) })}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'test' && (
          <div className="test-sandbox">
            <div className="test-input-panel">
              <h3>Test Input</h3>
              <textarea
                className="test-input"
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Enter test input for your agent..."
                rows={10}
              />
              <button
                className="btn-primary"
                onClick={handleTest}
                disabled={isTesting}
              >
                {isTesting ? '⏳ Testing...' : '▶️ Run Test'}
              </button>
            </div>
            <div className="test-output-panel">
              <h3>Test Output</h3>
              {testOutput ? (
                <pre className="test-output">
                  {JSON.stringify(testOutput, null, 2)}
                </pre>
              ) : (
                <div className="test-placeholder">
                  Run a test to see output here
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VisualAgentBuilder;
