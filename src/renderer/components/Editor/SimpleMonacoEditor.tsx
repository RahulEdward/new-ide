import React, { useEffect, useRef } from 'react';
import * as monaco from 'monaco-editor';

// Disable web workers for Electron file:// protocol
(self as any).MonacoEnvironment = {
  getWorker: function () {
    return {
      postMessage: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      terminate: () => {},
      dispatchEvent: () => true,
    };
  }
};

interface SimpleMonacoEditorProps {
  value?: string;
  language?: string;
  onChange?: (value: string) => void;
}

export const SimpleMonacoEditor: React.FC<SimpleMonacoEditorProps> = ({
  value = '',
  language = 'typescript',
  onChange
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const monacoRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  useEffect(() => {
    if (!editorRef.current) return;

    // Create editor
    monacoRef.current = monaco.editor.create(editorRef.current, {
      value: value,
      language: language,
      theme: 'vs-dark',
      automaticLayout: true,
      fontSize: 14,
      minimap: { enabled: true },
      scrollBeyondLastLine: false,
      wordWrap: 'on',
      lineNumbers: 'on',
      renderWhitespace: 'selection',
      tabSize: 2,
    });

    // Listen for changes
    monacoRef.current.onDidChangeModelContent(() => {
      if (monacoRef.current && onChange) {
        onChange(monacoRef.current.getValue());
      }
    });

    return () => {
      monacoRef.current?.dispose();
    };
  }, []);

  // Update value when prop changes
  useEffect(() => {
    if (monacoRef.current && value !== monacoRef.current.getValue()) {
      monacoRef.current.setValue(value);
    }
  }, [value]);

  // Update language when prop changes
  useEffect(() => {
    if (monacoRef.current) {
      const model = monacoRef.current.getModel();
      if (model) {
        monaco.editor.setModelLanguage(model, language);
      }
    }
  }, [language]);

  return <div ref={editorRef} style={{ width: '100%', height: '100%' }} />;
};

export default SimpleMonacoEditor;
