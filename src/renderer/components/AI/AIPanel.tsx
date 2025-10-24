import React, { useState, useRef, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import styled from 'styled-components';
import {
  FiSend,
  FiUser,
  FiCpu,
  FiCopy,
  FiThumbsUp,
  FiThumbsDown,
  FiRefreshCw,
  FiSettings,
  FiTrash2,
  FiMessageSquare
} from 'react-icons/fi';

const AIPanelContainer = styled.div<{ theme: any }>`
  display: flex;
  flex-direction: column;
  height: 100%;
  background: ${props => props.theme.colors.surface};
`;

const AIHeader = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid ${props => props.theme.colors.border};
  background: ${props => props.theme.colors.surfaceSecondary};
`;

const AITitle = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
  color: ${props => props.theme.colors.text};
`;

const AIActions = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const AIAction = styled.button<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: none;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  color: ${props => props.theme.colors.textSecondary};
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    color: ${props => props.theme.colors.text};
  }
`;

const ChatContainer = styled.div<{ theme: any }>`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const MessagesContainer = styled.div<{ theme: any }>`
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const Message = styled.div<{ isUser: boolean; theme: any }>`
  display: flex;
  gap: 12px;
  align-items: flex-start;
  ${props => props.isUser && 'flex-direction: row-reverse;'}
`;

const MessageAvatar = styled.div<{ isUser: boolean; theme: any }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${props => props.isUser ? props.theme.colors.primary : props.theme.colors.surfaceSecondary};
  color: ${props => props.isUser ? props.theme.colors.surface : props.theme.colors.text};
  flex-shrink: 0;
`;

const MessageContent = styled.div<{ isUser: boolean; theme: any }>`
  flex: 1;
  max-width: 80%;
`;

const MessageBubble = styled.div<{ isUser: boolean; theme: any }>`
  padding: 12px 16px;
  border-radius: 12px;
  background: ${props => props.isUser ? props.theme.colors.primary : props.theme.colors.surfaceSecondary};
  color: ${props => props.isUser ? props.theme.colors.surface : props.theme.colors.text};
  font-size: 14px;
  line-height: 1.5;
  word-wrap: break-word;
  ${props => props.isUser && 'margin-left: auto;'}
`;

const MessageActions = styled.div<{ theme: any }>`
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 8px;
  opacity: 0;
  transition: opacity 0.2s;
  
  ${Message}:hover & {
    opacity: 1;
  }
`;

const MessageAction = styled.button<{ theme: any }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: none;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  color: ${props => props.theme.colors.textSecondary};
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    color: ${props => props.theme.colors.text};
  }
`;

const InputContainer = styled.div<{ theme: any }>`
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 16px;
  border-top: 1px solid ${props => props.theme.colors.border};
  background: ${props => props.theme.colors.surface};
`;

const InputWrapper = styled.div<{ theme: any }>`
  flex: 1;
  position: relative;
`;

const MessageInput = styled.textarea<{ theme: any }>`
  width: 100%;
  min-height: 40px;
  max-height: 120px;
  padding: 10px 40px 10px 12px;
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 8px;
  background: ${props => props.theme.colors.surfaceSecondary};
  color: ${props => props.theme.colors.text};
  font-size: 14px;
  font-family: inherit;
  resize: none;
  outline: none;
  
  &:focus {
    border-color: ${props => props.theme.colors.primary};
  }
  
  &::placeholder {
    color: ${props => props.theme.colors.textSecondary};
  }
`;

const SendButton = styled.button<{ theme: any; disabled: boolean }>`
  position: absolute;
  right: 8px;
  bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: ${props => props.disabled ? props.theme.colors.surfaceSecondary : props.theme.colors.primary};
  border: none;
  border-radius: 6px;
  cursor: ${props => props.disabled ? 'default' : 'pointer'};
  color: ${props => props.disabled ? props.theme.colors.textSecondary : props.theme.colors.surface};
  transition: all 0.2s;
  
  &:hover {
    background: ${props => !props.disabled && props.theme.colors.primary + 'dd'};
  }
`;

const EmptyState = styled.div<{ theme: any }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
  color: ${props => props.theme.colors.textSecondary};
`;

const EmptyStateIcon = styled.div<{ theme: any }>`
  margin-bottom: 16px;
  opacity: 0.5;
`;

const EmptyStateTitle = styled.div<{ theme: any }>`
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 8px;
  color: ${props => props.theme.colors.text};
`;

const EmptyStateText = styled.div<{ theme: any }>`
  font-size: 14px;
  line-height: 1.5;
  max-width: 300px;
`;

const SuggestedPrompts = styled.div<{ theme: any }>`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 24px;
`;

const SuggestedPrompt = styled.button<{ theme: any }>`
  padding: 8px 12px;
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 6px;
  background: ${props => props.theme.colors.surfaceSecondary};
  color: ${props => props.theme.colors.text};
  font-size: 13px;
  cursor: pointer;
  text-align: left;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => props.theme.colors.hover};
    border-color: ${props => props.theme.colors.primary};
  }
`;

interface ChatMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
}

export const AIPanel: React.FC = () => {
  const { theme } = useTheme();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const suggestedPrompts = [
    "Explain this code",
    "Find bugs in my code",
    "Optimize this function",
    "Write unit tests",
    "Add documentation",
    "Refactor this code"
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      content: inputValue.trim(),
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    // Simulate AI response
    setTimeout(() => {
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        content: `I understand you want help with: "${userMessage.content}". This is a simulated response. In the full implementation, this would connect to an AI service to provide intelligent code assistance, explanations, and suggestions based on your current workspace and code context.`,
        isUser: false,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMessage]);
      setIsLoading(false);
    }, 1000);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleCopyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  const handleSuggestedPrompt = (prompt: string) => {
    setInputValue(prompt);
    inputRef.current?.focus();
  };

  const adjustTextareaHeight = () => {
    const textarea = inputRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    }
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [inputValue]);

  return (
    <AIPanelContainer theme={theme}>
      <AIHeader theme={theme}>
        <AITitle theme={theme}>
          <FiMessageSquare size={16} />
          AI Assistant
        </AITitle>
        <AIActions>
          <AIAction
            theme={theme}
            onClick={handleClearChat}
            title="Clear Chat"
            disabled={messages.length === 0}
          >
            <FiTrash2 size={14} />
          </AIAction>
          <AIAction
            theme={theme}
            title="Settings"
          >
            <FiSettings size={14} />
          </AIAction>
        </AIActions>
      </AIHeader>

      <ChatContainer theme={theme}>
        {messages.length === 0 ? (
          <EmptyState theme={theme}>
            <EmptyStateIcon theme={theme}>
              <FiMessageSquare size={64} />
            </EmptyStateIcon>
            <EmptyStateTitle theme={theme}>
              AI Assistant
            </EmptyStateTitle>
            <EmptyStateText theme={theme}>
              Ask questions about your code, get explanations, find bugs, or request optimizations.
              The AI can help with debugging, refactoring, and understanding complex code patterns.
            </EmptyStateText>
            <SuggestedPrompts theme={theme}>
              {suggestedPrompts.map((prompt, index) => (
                <SuggestedPrompt
                  key={index}
                  theme={theme}
                  onClick={() => handleSuggestedPrompt(prompt)}
                >
                  {prompt}
                </SuggestedPrompt>
              ))}
            </SuggestedPrompts>
          </EmptyState>
        ) : (
          <MessagesContainer theme={theme}>
            {messages.map(message => (
              <Message key={message.id} isUser={message.isUser} theme={theme}>
                <MessageAvatar isUser={message.isUser} theme={theme}>
                  {message.isUser ? <FiUser size={16} /> : <FiCpu size={16} />}
                </MessageAvatar>
                <MessageContent isUser={message.isUser} theme={theme}>
                  <MessageBubble isUser={message.isUser} theme={theme}>
                    {message.content}
                  </MessageBubble>
                  {!message.isUser && (
                    <MessageActions theme={theme}>
                      <MessageAction
                        theme={theme}
                        onClick={() => handleCopyMessage(message.content)}
                        title="Copy"
                      >
                        <FiCopy size={12} />
                      </MessageAction>
                      <MessageAction
                        theme={theme}
                        title="Good response"
                      >
                        <FiThumbsUp size={12} />
                      </MessageAction>
                      <MessageAction
                        theme={theme}
                        title="Bad response"
                      >
                        <FiThumbsDown size={12} />
                      </MessageAction>
                      <MessageAction
                        theme={theme}
                        title="Regenerate"
                      >
                        <FiRefreshCw size={12} />
                      </MessageAction>
                    </MessageActions>
                  )}
                </MessageContent>
              </Message>
            ))}
            {isLoading && (
              <Message isUser={false} theme={theme}>
                <MessageAvatar isUser={false} theme={theme}>
                  <FiCpu size={16} />
                </MessageAvatar>
                <MessageContent isUser={false} theme={theme}>
                  <MessageBubble isUser={false} theme={theme}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <FiRefreshCw size={14} className="spin" />
                      Thinking...
                    </div>
                  </MessageBubble>
                </MessageContent>
              </Message>
            )}
            <div ref={messagesEndRef} />
          </MessagesContainer>
        )}

        <InputContainer theme={theme}>
          <InputWrapper theme={theme}>
            <MessageInput
              ref={inputRef}
              theme={theme}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask AI about your code..."
              disabled={isLoading}
            />
            <SendButton
              theme={theme}
              disabled={!inputValue.trim() || isLoading}
              onClick={handleSendMessage}
              title="Send message"
            >
              <FiSend size={14} />
            </SendButton>
          </InputWrapper>
        </InputContainer>
      </ChatContainer>
    </AIPanelContainer>
  );
};

export default AIPanel;