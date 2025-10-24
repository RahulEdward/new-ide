import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Rnd } from 'react-rnd';
import './ConversationalAIChat.css';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  code?: CodeBlock[];
  attachments?: Attachment[];
  thinking?: boolean;
}

export interface CodeBlock {
  language: string;
  code: string;
  filename?: string;
  preview?: boolean;
}

export interface Attachment {
  type: 'file' | 'selection' | 'error' | 'context';
  name: string;
  content: string;
}

export interface ConversationContext {
  currentFile?: string;
  selectedCode?: string;
  recentErrors?: string[];
  projectInfo?: any;
  conversationHistory: ChatMessage[];
}

export interface ConversationalAIChatProps {
  onSendMessage: (message: string, context: ConversationContext) => Promise<string>;
  onCodeInsert?: (code: string) => void;
  onCodePreview?: (code: string) => void;
  onVoiceInput?: (transcript: string) => void;
  initialPosition?: { x: number; y: number };
  initialSize?: { width: number; height: number };
}

export const ConversationalAIChat: React.FC<ConversationalAIChatProps> = ({
  onSendMessage,
  onCodeInsert,
  onCodePreview,
  onVoiceInput,
  initialPosition = { x: window.innerWidth - 420, y: 100 },
  initialSize = { width: 400, height: 600 },
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'context' | 'agents'>('chat');
  const [conversationMode, setConversationMode] = useState<'code' | 'explain' | 'learn' | 'plan'>('code');
  const [attachedContext, setAttachedContext] = useState<Attachment[]>([]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Initialize speech recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputValue(transcript);
        onVoiceInput?.(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
      };
    }
  }, [onVoiceInput]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
      attachments: attachedContext,
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    // Show thinking indicator
    const thinkingMessage: ChatMessage = {
      id: generateId(),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      thinking: true,
    };
    setMessages(prev => [...prev, thinkingMessage]);

    try {
      const context: ConversationContext = {
        conversationHistory: messages,
        // Add current context
      };

      const response = await onSendMessage(inputValue, context);

      // Remove thinking indicator and add real response
      setMessages(prev => {
        const filtered = prev.filter(m => !m.thinking);
        return [
          ...filtered,
          {
            id: generateId(),
            role: 'assistant',
            content: response,
            timestamp: new Date(),
            code: extractCodeBlocks(response),
          },
        ];
      });
    } catch (error) {
      setMessages(prev => {
        const filtered = prev.filter(m => !m.thinking);
        return [
          ...filtered,
          {
            id: generateId(),
            role: 'assistant',
            content: 'Sorry, I encountered an error. Please try again.',
            timestamp: new Date(),
          },
        ];
      });
    } finally {
      setIsLoading(false);
      setAttachedContext([]);
    }
  };

  const handleVoiceInput = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const extractCodeBlocks = (content: string): CodeBlock[] => {
    const codeBlocks: CodeBlock[] = [];
    const regex = /```(\w+)?\n([\s\S]*?)```/g;
    let match;

    while ((match = regex.exec(content)) !== null) {
      codeBlocks.push({
        language: match[1] || 'text',
        code: match[2].trim(),
      });
    }

    return codeBlocks;
  };

  const handleCodeInsert = (code: string) => {
    onCodeInsert?.(code);
  };

  const handleCodePreview = (code: string) => {
    onCodePreview?.(code);
  };

  const attachCurrentFile = () => {
    // Attach current file context
    setAttachedContext(prev => [
      ...prev,
      {
        type: 'file',
        name: 'Current File',
        content: 'File content here',
      },
    ]);
  };

  const attachSelection = () => {
    // Attach selected code
    setAttachedContext(prev => [
      ...prev,
      {
        type: 'selection',
        name: 'Selected Code',
        content: 'Selected code here',
      },
    ]);
  };

  const generateId = () => {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  if (isMinimized) {
    return (
      <div className="ai-chat-minimized" onClick={() => setIsMinimized(false)}>
        <span className="chat-icon">🤖</span>
        <span className="chat-title">AI Assistant</span>
        {messages.length > 0 && (
          <span className="message-count">{messages.length}</span>
        )}
      </div>
    );
  }

  return (
    <Rnd
      default={{
        x: initialPosition.x,
        y: initialPosition.y,
        width: initialSize.width,
        height: initialSize.height,
      }}
      minWidth={350}
      minHeight={400}
      bounds="window"
      dragHandleClassName="chat-header"
      className="conversational-ai-chat"
    >
      <div className="chat-container">
        {/* Header */}
        <div className="chat-header">
          <div className="header-left">
            <span className="chat-icon">🤖</span>
            <span className="chat-title">AI Assistant</span>
            <div className="mode-selector">
              <button
                className={`mode-btn ${conversationMode === 'code' ? 'active' : ''}`}
                onClick={() => setConversationMode('code')}
                title="Code Generation"
              >
                💻
              </button>
              <button
                className={`mode-btn ${conversationMode === 'explain' ? 'active' : ''}`}
                onClick={() => setConversationMode('explain')}
                title="Explain Code"
              >
                📖
              </button>
              <button
                className={`mode-btn ${conversationMode === 'learn' ? 'active' : ''}`}
                onClick={() => setConversationMode('learn')}
                title="Learning Mode"
              >
                🎓
              </button>
              <button
                className={`mode-btn ${conversationMode === 'plan' ? 'active' : ''}`}
                onClick={() => setConversationMode('plan')}
                title="Architecture Planning"
              >
                📐
              </button>
            </div>
          </div>
          <div className="header-actions">
            <button className="header-btn" onClick={() => setIsMinimized(true)}>
              −
            </button>
            <button className="header-btn">✕</button>
          </div>
        </div>

        {/* Tabs */}
        <div className="chat-tabs">
          <button
            className={`tab ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            Chat
          </button>
          <button
            className={`tab ${activeTab === 'context' ? 'active' : ''}`}
            onClick={() => setActiveTab('context')}
          >
            Context
            {attachedContext.length > 0 && (
              <span className="badge">{attachedContext.length}</span>
            )}
          </button>
          <button
            className={`tab ${activeTab === 'agents' ? 'active' : ''}`}
            onClick={() => setActiveTab('agents')}
          >
            Agents
          </button>
        </div>

        {/* Content */}
        <div className="chat-content">
          {activeTab === 'chat' && (
            <>
              {/* Messages */}
              <div className="messages-container">
                {messages.length === 0 && (
                  <div className="empty-state">
                    <div className="empty-icon">🤖</div>
                    <h3>AI Assistant Ready</h3>
                    <p>Ask me anything about your code!</p>
                    <div className="quick-actions">
                      <button className="quick-action">
                        <span>💡</span> Explain this code
                      </button>
                      <button className="quick-action">
                        <span>🔧</span> Fix errors
                      </button>
                      <button className="quick-action">
                        <span>✨</span> Generate code
                      </button>
                      <button className="quick-action">
                        <span>📚</span> Learn concepts
                      </button>
                    </div>
                  </div>
                )}

                {messages.map((message) => (
                  <div key={message.id} className={`message ${message.role}`}>
                    <div className="message-avatar">
                      {message.role === 'user' ? '👤' : '🤖'}
                    </div>
                    <div className="message-content">
                      {message.thinking ? (
                        <div className="thinking-indicator">
                          <span className="dot"></span>
                          <span className="dot"></span>
                          <span className="dot"></span>
                        </div>
                      ) : (
                        <>
                          <div className="message-text">{message.content}</div>
                          {message.code && message.code.length > 0 && (
                            <div className="code-blocks">
                              {message.code.map((block, index) => (
                                <div key={index} className="code-block">
                                  <div className="code-header">
                                    <span className="code-language">{block.language}</span>
                                    <div className="code-actions">
                                      <button
                                        className="code-action"
                                        onClick={() => handleCodePreview(block.code)}
                                        title="Preview"
                                      >
                                        👁️
                                      </button>
                                      <button
                                        className="code-action"
                                        onClick={() => handleCodeInsert(block.code)}
                                        title="Insert"
                                      >
                                        ➕
                                      </button>
                                      <button
                                        className="code-action"
                                        onClick={() => navigator.clipboard.writeText(block.code)}
                                        title="Copy"
                                      >
                                        📋
                                      </button>
                                    </div>
                                  </div>
                                  <pre className="code-content">
                                    <code>{block.code}</code>
                                  </pre>
                                </div>
                              ))}
                            </div>
                          )}
                          {message.attachments && message.attachments.length > 0 && (
                            <div className="message-attachments">
                              {message.attachments.map((att, index) => (
                                <div key={index} className="attachment">
                                  <span className="attachment-icon">
                                    {att.type === 'file' ? '📄' : att.type === 'selection' ? '✂️' : '⚠️'}
                                  </span>
                                  <span className="attachment-name">{att.name}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                      <div className="message-time">
                        {message.timestamp.toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Attached Context */}
              {attachedContext.length > 0 && (
                <div className="attached-context">
                  {attachedContext.map((ctx, index) => (
                    <div key={index} className="context-chip">
                      <span>{ctx.name}</span>
                      <button
                        onClick={() => setAttachedContext(prev => prev.filter((_, i) => i !== index))}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Input Area */}
              <div className="input-container">
                <div className="input-actions">
                  <button
                    className="input-action"
                    onClick={attachCurrentFile}
                    title="Attach Current File"
                  >
                    📄
                  </button>
                  <button
                    className="input-action"
                    onClick={attachSelection}
                    title="Attach Selection"
                  >
                    ✂️
                  </button>
                  <button
                    className={`input-action ${isListening ? 'active' : ''}`}
                    onClick={handleVoiceInput}
                    title="Voice Input"
                  >
                    {isListening ? '🔴' : '🎤'}
                  </button>
                </div>
                <textarea
                  ref={inputRef}
                  className="chat-input"
                  placeholder="Ask me anything..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={isLoading}
                  rows={3}
                />
                <button
                  className="send-button"
                  onClick={handleSendMessage}
                  disabled={!inputValue.trim() || isLoading}
                >
                  {isLoading ? '⏳' : '➤'}
                </button>
              </div>
            </>
          )}

          {activeTab === 'context' && (
            <div className="context-panel">
              <h3>Context Information</h3>
              <div className="context-items">
                <div className="context-item">
                  <strong>Current File:</strong>
                  <span>app.tsx</span>
                </div>
                <div className="context-item">
                  <strong>Language:</strong>
                  <span>TypeScript</span>
                </div>
                <div className="context-item">
                  <strong>Project:</strong>
                  <span>Modern IDE</span>
                </div>
                <div className="context-item">
                  <strong>Recent Errors:</strong>
                  <span className="error-count">0</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'agents' && (
            <div className="agents-panel">
              <h3>Available Agents</h3>
              <div className="agent-list">
                <div className="agent-card">
                  <div className="agent-icon">🔍</div>
                  <div className="agent-info">
                    <h4>Code Analyzer</h4>
                    <p>Analyzes code quality and suggests improvements</p>
                  </div>
                  <button className="agent-activate">Activate</button>
                </div>
                <div className="agent-card">
                  <div className="agent-icon">🧪</div>
                  <div className="agent-info">
                    <h4>Test Generator</h4>
                    <p>Generates comprehensive unit tests</p>
                  </div>
                  <button className="agent-activate">Activate</button>
                </div>
                <div className="agent-card">
                  <div className="agent-icon">📚</div>
                  <div className="agent-info">
                    <h4>Documentation Writer</h4>
                    <p>Creates detailed documentation</p>
                  </div>
                  <button className="agent-activate">Activate</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Rnd>
  );
};

export default ConversationalAIChat;
