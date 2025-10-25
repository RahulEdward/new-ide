import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FixedSizeList as List } from 'react-window';
import './VirtualScrollEditor.css';

export interface VirtualScrollEditorProps {
  content: string;
  language?: string;
  onChange?: (content: string) => void;
  lineHeight?: number;
  fontSize?: number;
}

export const VirtualScrollEditor: React.FC<VirtualScrollEditorProps> = ({
  content,
  language = 'text',
  onChange,
  lineHeight = 20,
  fontSize = 14,
}) => {
  const [lines, setLines] = useState<string[]>([]);
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 100 });
  const [editingLine, setEditingLine] = useState<number | null>(null);
  const listRef = useRef<List>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Split content into lines efficiently
    const newLines = content.split('\n');
    setLines(newLines);
  }, [content]);

  const handleScroll = useCallback(({ scrollOffset, scrollDirection }: any) => {
    const startIndex = Math.floor(scrollOffset / lineHeight);
    const endIndex = startIndex + Math.ceil(window.innerHeight / lineHeight);
    
    setVisibleRange({ start: startIndex, end: endIndex });
  }, [lineHeight]);

  const handleLineEdit = useCallback((lineIndex: number, newContent: string) => {
    const newLines = [...lines];
    newLines[lineIndex] = newContent;
    setLines(newLines);
    
    if (onChange) {
      onChange(newLines.join('\n'));
    }
  }, [lines, onChange]);

  const renderLine = useCallback(({ index, style }: any) => {
    const line = lines[index] || '';
    const isEditing = editingLine === index;

    return (
      <div
        style={style}
        className={`editor-line ${isEditing ? 'editing' : ''}`}
        onClick={() => setEditingLine(index)}
      >
        <span className="line-number">{index + 1}</span>
        {isEditing ? (
          <input
            type="text"
            className="line-input"
            value={line}
            onChange={(e) => handleLineEdit(index, e.target.value)}
            onBlur={() => setEditingLine(null)}
            autoFocus
          />
        ) : (
          <span className="line-content">{line || ' '}</span>
        )}
      </div>
    );
  }, [lines, editingLine, handleLineEdit]);

  return (
    <div className="virtual-scroll-editor" ref={containerRef}>
      <div className="editor-info">
        <span>Lines: {lines.length.toLocaleString()}</span>
        <span>Visible: {visibleRange.start}-{visibleRange.end}</span>
        <span>Language: {language}</span>
      </div>
      
      <List
        ref={listRef}
        height={window.innerHeight - 100}
        itemCount={lines.length}
        itemSize={lineHeight}
        width="100%"
        onScroll={handleScroll}
        overscanCount={20}
      >
        {renderLine}
      </List>
    </div>
  );
};

export default VirtualScrollEditor;
