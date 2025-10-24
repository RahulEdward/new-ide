import React, { useRef, useEffect, useState } from 'react';
import * as monaco from 'monaco-editor';
import { useTheme } from '../../contexts/ThemeContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';

interface MonacoEditorProps {
  value: string;
  language: string;
  onChange?: (value: string) => void;
  onSave?: () => void;
  readOnly?: boolean;
  minimap?: boolean;
  wordWrap?: 'off' | 'on' | 'wordWrapColumn' | 'bounded';
  fontSize?: number;
  tabSize?: number;
  insertSpaces?: boolean;
  className?: string;
}

export const MonacoEditor: React.FC<MonacoEditorProps> = ({
  value,
  language,
  onChange,
  onSave,
  readOnly = false,
  minimap = true,
  wordWrap = 'off',
  fontSize = 14,
  tabSize = 2,
  insertSpaces = true,
  className = ''
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const monacoEditorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const { theme } = useTheme();
  const { workspace } = useWorkspace();
  const [isEditorReady, setIsEditorReady] = useState(false);

  // Initialize Monaco Editor
  useEffect(() => {
    if (!editorRef.current) return;

    // Configure Monaco environment
    self.MonacoEnvironment = {
      getWorkerUrl: function (moduleId, label) {
        if (label === 'json') {
          return './static/js/json.worker.bundle.js';
        }
        if (label === 'css' || label === 'scss' || label === 'less') {
          return './static/js/css.worker.bundle.js';
        }
        if (label === 'html' || label === 'handlebars' || label === 'razor') {
          return './static/js/html.worker.bundle.js';
        }
        if (label === 'typescript' || label === 'javascript') {
          return './static/js/ts.worker.bundle.js';
        }
        return './static/js/editor.worker.bundle.js';
      }
    };

    // Create editor instance
    const editor = monaco.editor.create(editorRef.current, {
      value,
      language,
      theme: theme.name === 'dark' ? 'vs-dark' : 'vs-light',
      readOnly,
      minimap: { enabled: minimap },
      wordWrap,
      fontSize,
      tabSize,
      insertSpaces,
      automaticLayout: true,
      scrollBeyondLastLine: false,
      renderWhitespace: 'selection',
      renderControlCharacters: true,
      renderLineHighlight: 'all',
      cursorBlinking: 'blink',
      cursorSmoothCaretAnimation: true,
      smoothScrolling: true,
      mouseWheelZoom: true,
      multiCursorModifier: 'ctrlCmd',
      formatOnPaste: true,
      formatOnType: true,
      suggestOnTriggerCharacters: true,
      acceptSuggestionOnEnter: 'on',
      quickSuggestions: true,
      parameterHints: { enabled: true },
      hover: { enabled: true },
      contextmenu: true,
      folding: true,
      foldingStrategy: 'indentation',
      showFoldingControls: 'mouseover',
      matchBrackets: 'always',
      bracketPairColorization: { enabled: true },
      guides: {
        bracketPairs: true,
        indentation: true
      }
    });

    monacoEditorRef.current = editor;
    setIsEditorReady(true);

    // Set up event listeners
    const disposables: monaco.IDisposable[] = [];

    // Content change listener
    if (onChange) {
      disposables.push(
        editor.onDidChangeModelContent(() => {
          onChange(editor.getValue());
        })
      );
    }

    // Save shortcut (Ctrl+S)
    if (onSave) {
      disposables.push(
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
          onSave();
        })
      );
    }

    // Format document shortcut (Shift+Alt+F)
    disposables.push(
      editor.addCommand(
        monaco.KeyMod.Shift | monaco.KeyMod.Alt | monaco.KeyCode.KeyF,
        () => {
          editor.getAction('editor.action.formatDocument')?.run();
        }
      )
    );

    // Go to definition (F12)
    disposables.push(
      editor.addCommand(monaco.KeyCode.F12, () => {
        editor.getAction('editor.action.revealDefinition')?.run();
      })
    );

    // Find references (Shift+F12)
    disposables.push(
      editor.addCommand(
        monaco.KeyMod.Shift | monaco.KeyCode.F12,
        () => {
          editor.getAction('editor.action.goToReferences')?.run();
        }
      )
    );

    // Rename symbol (F2)
    disposables.push(
      editor.addCommand(monaco.KeyCode.F2, () => {
        editor.getAction('editor.action.rename')?.run();
      })
    );

    // Configure TypeScript compiler options for better IntelliSense
    if (language === 'typescript' || language === 'javascript') {
      monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
        target: monaco.languages.typescript.ScriptTarget.ES2020,
        allowNonTsExtensions: true,
        moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
        module: monaco.languages.typescript.ModuleKind.CommonJS,
        noEmit: true,
        esModuleInterop: true,
        jsx: monaco.languages.typescript.JsxEmit.React,
        reactNamespace: 'React',
        allowJs: true,
        typeRoots: ['node_modules/@types']
      });

      // Add common type definitions
      monaco.languages.typescript.typescriptDefaults.addExtraLib(
        `declare module 'react' { export = React; export as namespace React; }`,
        'file:///node_modules/@types/react/index.d.ts'
      );
    }

    // Cleanup function
    return () => {
      disposables.forEach(d => d.dispose());
      editor.dispose();
      monacoEditorRef.current = null;
      setIsEditorReady(false);
    };
  }, []);

  // Update editor value when prop changes
  useEffect(() => {
    if (monacoEditorRef.current && isEditorReady) {
      const editor = monacoEditorRef.current;
      const currentValue = editor.getValue();
      if (currentValue !== value) {
        editor.setValue(value);
      }
    }
  }, [value, isEditorReady]);

  // Update editor language when prop changes
  useEffect(() => {
    if (monacoEditorRef.current && isEditorReady) {
      const editor = monacoEditorRef.current;
      const model = editor.getModel();
      if (model) {
        monaco.editor.setModelLanguage(model, language);
      }
    }
  }, [language, isEditorReady]);

  // Update editor theme when theme changes
  useEffect(() => {
    if (isEditorReady) {
      monaco.editor.setTheme(theme.name === 'dark' ? 'vs-dark' : 'vs-light');
    }
  }, [theme.name, isEditorReady]);

  // Update editor options when props change
  useEffect(() => {
    if (monacoEditorRef.current && isEditorReady) {
      monacoEditorRef.current.updateOptions({
        readOnly,
        minimap: { enabled: minimap },
        wordWrap,
        fontSize,
        tabSize,
        insertSpaces
      });
    }
  }, [readOnly, minimap, wordWrap, fontSize, tabSize, insertSpaces, isEditorReady]);

  // Expose editor methods
  const getEditor = () => monacoEditorRef.current;
  
  const focus = () => {
    if (monacoEditorRef.current) {
      monacoEditorRef.current.focus();
    }
  };

  const formatDocument = () => {
    if (monacoEditorRef.current) {
      monacoEditorRef.current.getAction('editor.action.formatDocument')?.run();
    }
  };

  const goToLine = (lineNumber: number) => {
    if (monacoEditorRef.current) {
      monacoEditorRef.current.revealLineInCenter(lineNumber);
      monacoEditorRef.current.setPosition({ lineNumber, column: 1 });
    }
  };

  const findAndReplace = () => {
    if (monacoEditorRef.current) {
      monacoEditorRef.current.getAction('editor.action.startFindReplaceAction')?.run();
    }
  };

  // Attach methods to ref for parent component access
  React.useImperativeHandle(React.createRef(), () => ({
    getEditor,
    focus,
    formatDocument,
    goToLine,
    findAndReplace
  }));

  return (
    <div 
      ref={editorRef} 
      className={`monaco-editor-container ${className}`}
      style={{ 
        width: '100%', 
        height: '100%',
        backgroundColor: theme.colors.background
      }}
    />
  );
};

export default MonacoEditor;