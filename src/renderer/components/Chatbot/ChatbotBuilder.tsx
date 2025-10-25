import React, { useState, useCallback } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  addEdge,
  Connection,
  useNodesState,
  useEdgesState,
} from 'reactflow';
import 'reactflow/dist/style.css';
import './ChatbotBuilder.css';

export interface Intent {
  id: string;
  name: string;
  trainingPhrases: string[];
  responses: string[];
}

export interface ChatbotBuilderProps {
  onSave?: (chatbot: any) => void;
  onDeploy?: (platform: string) => void;
}

const initialNodes: Node[] = [
  {
    id: '1',
    type: 'input',
    data: { label: '🚀 Start' },
    position: { x: 250, y: 0 },
  },
];

export const ChatbotBuilder: React.FC<ChatbotBuilderProps> = ({
  onSave,
  onDeploy,
}) => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [chatbotName, setChatbotName] = useState('My Chatbot');
  const [intents, setIntents] = useState<Intent[]>([]);
  const [activeTab, setActiveTab] = useState<'flow' | 'intents' | 'deploy'>('flow');

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds: Edge[]) => addEdge(params, eds)),
    [setEdges]
  );

  const addMessageNode = () => {
    const newNode: Node = {
      id: `${nodes.length + 1}`,
      type: 'default',
      data: { label: '💬 Message' },
      position: { x: Math.random() * 400, y: Math.random() * 400 },
    };
    setNodes((nds: Node[]) => [...nds, newNode]);
  };

  const addQuestionNode = () => {
    const newNode: Node = {
      id: `${nodes.length + 1}`,
      type: 'default',
      data: { label: '❓ Question' },
      position: { x: Math.random() * 400, y: Math.random() * 400 },
    };
    setNodes((nds: Node[]) => [...nds, newNode]);
  };

  const addConditionNode = () => {
    const newNode: Node = {
      id: `${nodes.length + 1}`,
      type: 'default',
      data: { label: '🔀 Condition' },
      position: { x: Math.random() * 400, y: Math.random() * 400 },
    };
    setNodes((nds: Node[]) => [...nds, newNode]);
  };

  const addIntent = () => {
    const newIntent: Intent = {
      id: `intent-${intents.length + 1}`,
      name: `New Intent ${intents.length + 1}`,
      trainingPhrases: [],
      responses: [],
    };
    setIntents([...intents, newIntent]);
  };

  const updateIntent = (id: string, updates: Partial<Intent>) => {
    setIntents(intents.map(intent =>
      intent.id === id ? { ...intent, ...updates } : intent
    ));
  };

  const deleteIntent = (id: string) => {
    setIntents(intents.filter(intent => intent.id !== id));
  };

  const handleSave = () => {
    const chatbot = {
      name: chatbotName,
      nodes,
      edges,
      intents,
    };
    onSave?.(chatbot);
  };

  const handleDeploy = (platform: string) => {
    onDeploy?.(platform);
  };

  return (
    <div className="chatbot-builder">
      {/* Header */}
      <div className="builder-header">
        <input
          type="text"
          className="chatbot-name-input"
          value={chatbotName}
          onChange={(e) => setChatbotName(e.target.value)}
          placeholder="Chatbot Name"
        />
        <div className="header-actions">
          <button className="btn-secondary" onClick={handleSave}>
            💾 Save
          </button>
          <button className="btn-primary" onClick={() => setActiveTab('deploy')}>
            🚀 Deploy
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="builder-tabs">
        <button
          className={`tab ${activeTab === 'flow' ? 'active' : ''}`}
          onClick={() => setActiveTab('flow')}
        >
          🔄 Conversation Flow
        </button>
        <button
          className={`tab ${activeTab === 'intents' ? 'active' : ''}`}
          onClick={() => setActiveTab('intents')}
        >
          🎯 Intents ({intents.length})
        </button>
        <button
          className={`tab ${activeTab === 'deploy' ? 'active' : ''}`}
          onClick={() => setActiveTab('deploy')}
        >
          🚀 Deploy
        </button>
      </div>

      {/* Content */}
      <div className="builder-content">
        {activeTab === 'flow' && (
          <div className="flow-designer">
            <div className="node-palette">
              <h3>Add Nodes</h3>
              <button className="palette-btn" onClick={addMessageNode}>
                💬 Message
              </button>
              <button className="palette-btn" onClick={addQuestionNode}>
                ❓ Question
              </button>
              <button className="palette-btn" onClick={addConditionNode}>
                🔀 Condition
              </button>
            </div>

            <div className="flow-canvas">
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                fitView
              >
                <Controls />
                <Background />
              </ReactFlow>
            </div>
          </div>
        )}

        {activeTab === 'intents' && (
          <div className="intents-manager">
            <div className="intents-header">
              <h3>Intent Configuration</h3>
              <button className="btn-primary" onClick={addIntent}>
                + Add Intent
              </button>
            </div>

            <div className="intents-list">
              {intents.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">🎯</div>
                  <p>No intents configured</p>
                  <button className="btn-primary" onClick={addIntent}>
                    Create First Intent
                  </button>
                </div>
              ) : (
                intents.map(intent => (
                  <div key={intent.id} className="intent-card">
                    <div className="intent-header">
                      <input
                        type="text"
                        className="intent-name"
                        value={intent.name}
                        onChange={(e) => updateIntent(intent.id, { name: e.target.value })}
                      />
                      <button
                        className="btn-delete"
                        onClick={() => deleteIntent(intent.id)}
                      >
                        🗑️
                      </button>
                    </div>

                    <div className="intent-section">
                      <label>Training Phrases</label>
                      <div className="phrases-list">
                        {intent.trainingPhrases.map((phrase, i) => (
                          <div key={i} className="phrase-item">
                            <input
                              type="text"
                              value={phrase}
                              onChange={(e) => {
                                const newPhrases = [...intent.trainingPhrases];
                                newPhrases[i] = e.target.value;
                                updateIntent(intent.id, { trainingPhrases: newPhrases });
                              }}
                            />
                          </div>
                        ))}
                        <button
                          className="btn-add"
                          onClick={() => {
                            updateIntent(intent.id, {
                              trainingPhrases: [...intent.trainingPhrases, '']
                            });
                          }}
                        >
                          + Add Phrase
                        </button>
                      </div>
                    </div>

                    <div className="intent-section">
                      <label>Responses</label>
                      <div className="responses-list">
                        {intent.responses.map((response, i) => (
                          <div key={i} className="response-item">
                            <textarea
                              value={response}
                              onChange={(e) => {
                                const newResponses = [...intent.responses];
                                newResponses[i] = e.target.value;
                                updateIntent(intent.id, { responses: newResponses });
                              }}
                              rows={2}
                            />
                          </div>
                        ))}
                        <button
                          className="btn-add"
                          onClick={() => {
                            updateIntent(intent.id, {
                              responses: [...intent.responses, '']
                            });
                          }}
                        >
                          + Add Response
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'deploy' && (
          <div className="deploy-panel">
            <h3>Deploy Your Chatbot</h3>
            <div className="platform-grid">
              <div className="platform-card" onClick={() => handleDeploy('web')}>
                <div className="platform-icon">🌐</div>
                <h4>Web Widget</h4>
                <p>Embed on your website</p>
              </div>
              <div className="platform-card" onClick={() => handleDeploy('slack')}>
                <div className="platform-icon">💬</div>
                <h4>Slack</h4>
                <p>Deploy to Slack workspace</p>
              </div>
              <div className="platform-card" onClick={() => handleDeploy('discord')}>
                <div className="platform-icon">🎮</div>
                <h4>Discord</h4>
                <p>Add to Discord server</p>
              </div>
              <div className="platform-card" onClick={() => handleDeploy('whatsapp')}>
                <div className="platform-icon">📱</div>
                <h4>WhatsApp</h4>
                <p>WhatsApp Business API</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatbotBuilder;
