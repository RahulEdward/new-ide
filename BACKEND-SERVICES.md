# Backend Services Architecture

## Overview

The IDE uses a **microservices architecture** within the Electron main process, with each service handling specific functionality. Services communicate with the renderer process via IPC (Inter-Process Communication).

## Architecture Pattern

```
┌─────────────────────────────────────────────────────────────┐
│                    Renderer Process (React)                  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              UI Components                            │  │
│  └──────────────────────────────────────────────────────┘  │
│                           ↕ IPC                             │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│                    Main Process (Electron)                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                  IPC Handler                          │  │
│  └──────────────────────────────────────────────────────┘  │
│                           ↕                                  │
│  ┌────────────────────────────────────────────────────────┐│
│  │              Microservices Layer                        ││
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐           ││
│  │  │   File   │  │ Project  │  │    AI    │           ││
│  │  │  System  │  │ Service  │  │ Service  │           ││
│  │  └──────────┘  └──────────┘  └──────────┘           ││
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐           ││
│  │  │ Database │  │Extension │  │ Settings │           ││
│  │  │ Service  │  │ Service  │  │ Service  │           ││
│  │  └──────────┘  └──────────┘  └──────────┘           ││
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐           ││
│  │  │  Search  │  │ Terminal │  │   Git    │           ││
│  │  │ Service  │  │ Service  │  │ Service  │           ││
│  │  └──────────┘  └──────────┘  └──────────┘           ││
│  └────────────────────────────────────────────────────────┘│
│                           ↕                                  │
│  ┌────────────────────────────────────────────────────────┐│
│  │              Worker Threads (Heavy Tasks)               ││
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐           ││
│  │  │  Search  │  │  Parse   │  │  Index   │           ││
│  │  │  Worker  │  │  Worker  │  │  Worker  │           ││
│  │  └──────────┘  └──────────┘  └──────────┘           ││
│  └────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```

## Services

### 1. File System Service
**Location**: `src/main/services/FileSystemService.ts`

**Responsibilities**:
- File read/write operations
- Directory management
- File watching (real-time changes)
- File system events

**Key Methods**:
- `readFile(filePath: string): Promise<string>`
- `writeFile(filePath: string, content: string): Promise<void>`
- `readDirectory(dirPath: string): Promise<FileSystemItem[]>`
- `watchDirectory(dirPath: string): Promise<void>`
- `createFile/createDirectory/deleteFile/deleteDirectory`
- `renameItem(oldPath: string, newPath: string): Promise<void>`

**Events**:
- `file-added`, `file-changed`, `file-deleted`
- `directory-added`, `directory-deleted`

---

### 2. Project Service
**Location**: `src/main/services/ProjectService.ts`

**Responsibilities**:
- Workspace management
- Project organization
- Project settings
- Recent projects tracking
- Project file structure

**Key Methods**:
- `createWorkspace(name: string): Promise<Workspace>`
- `addProjectToWorkspace(workspaceId: string, projectPath: string): Promise<Project>`
- `getProjectStructure(projectId: string): Promise<ProjectFile[]>`
- `saveProjectSettings(projectId: string, settings: ProjectSettings): Promise<void>`
- `getRecentProjects(): Project[]`

**Events**:
- `workspace-created`, `workspace-opened`, `workspace-closed`
- `project-added`, `project-removed`
- `file-changed`, `directory-added`

---

### 3. AI Service
**Location**: `src/main/services/AIService.ts`

**Responsibilities**:
- Anthropic Claude API integration
- Code explanation and analysis
- Code generation and refactoring
- Test and documentation generation
- Conversation management

**Key Methods**:
- `initialize(apiKey: string): Promise<void>`
- `sendMessage(conversationId: string, message: string, options): Promise<string>`
- `streamMessage(conversationId: string, message: string, onChunk): Promise<void>`
- `explainCode(code: string, language: string): Promise<string>`
- `analyzeCode(code: string, language: string): Promise<AICodeAnalysis>`
- `refactorCode(code: string, language: string, instructions?): Promise<AIRefactorResult>`
- `generateCode(description: string, language: string): Promise<string>`
- `generateTests(code: string, language: string, framework?): Promise<string>`
- `generateDocumentation(code: string, language: string): Promise<string>`
- `generateCommitMessage(diff: string): Promise<string>`
- `fixCode(code: string, language: string, issue: string): Promise<string>`

**Events**:
- `initialized`, `message-sent`, `stream-complete`
- `conversation-cleared`, `error`

---

### 4. Enhanced Database Service
**Location**: `src/main/services/EnhancedDatabaseService.ts`

**Responsibilities**:
- Multi-database connection management
- SQLite for IDE data storage
- Query execution
- Schema inspection
- Connection pooling

**Key Methods**:
- `initialize(): Promise<void>`
- `connect(name: string, type: string, connectionString: string): Promise<string>`
- `disconnect(connectionId: string): Promise<void>`
- `executeQuery(connectionId: string, query: string, params): Promise<QueryResult>`
- `getSchema(connectionId: string): Promise<DatabaseSchema>`
- `getTableData(connectionId: string, tableName: string, limit, offset): Promise<QueryResult>`

**Default Tables**:
- `projects` - Project metadata
- `recent_files` - Recently opened files
- `search_history` - Search queries
- `ai_conversations` - AI chat history
- `ai_messages` - AI messages

**Events**:
- `connection-added`, `connection-removed`
- `query-executed`, `active-connection-changed`

---

### 5. Extension Service
**Location**: `src/main/services/ExtensionService.ts`

**Responsibilities**:
- Extension loading and management
- Plugin architecture
- Extension lifecycle (activate/deactivate)
- Command registration
- Theme and panel registration

**Key Methods**:
- `initialize(): Promise<void>`
- `loadExtension(extensionPath: string): Promise<LoadedExtension>`
- `activateExtension(extensionId: string): Promise<void>`
- `deactivateExtension(extensionId: string): Promise<void>`
- `installExtension(sourcePath: string): Promise<LoadedExtension>`
- `uninstallExtension(extensionId: string): Promise<void>`
- `executeCommand(command: string, ...args): Promise<any>`

**Extension API**:
```typescript
interface ExtensionContext {
  extensionPath: string;
  globalState: ExtensionState;
  workspaceState: ExtensionState;
  subscriptions: Disposable[];
  registerCommand(command: string, handler: Function): Disposable;
  registerPanel(id: string, config: any): Disposable;
  registerTheme(theme: ExtensionTheme): Disposable;
}
```

**Events**:
- `extension-loaded`, `extension-activated`, `extension-deactivated`
- `extension-installed`, `extension-uninstalled`

---

### 6. Settings Service
**Location**: `src/main/services/SettingsService.ts`

**Responsibilities**:
- Configuration management
- User preferences
- Settings persistence
- Settings validation
- Import/export settings

**Key Methods**:
- `getAllSettings(): IDESettings`
- `getSetting<K>(key: K): IDESettings[K]`
- `setSetting<K>(key: K, value: IDESettings[K]): void`
- `updateSettings(settings: Partial<IDESettings>): void`
- `resetAllSettings(): void`
- `watchSetting<K>(key: K, callback): () => void`
- `exportSettings(filePath: string): Promise<void>`
- `importSettings(filePath: string): Promise<void>`
- `validateSettings(settings): { valid: boolean; errors: string[] }`

**Settings Categories**:
- `editor` - Editor preferences
- `appearance` - Theme and UI settings
- `terminal` - Terminal configuration
- `ai` - AI service settings
- `git` - Git integration settings
- `search` - Search preferences
- `extensions` - Extension settings
- `keybindings` - Keyboard shortcuts

**Events**:
- `settings-changed`, `setting-changed`, `settings-updated`
- `settings-reset`, `settings-exported`, `settings-imported`

---

### 7. Search Service
**Location**: `src/main/services/SearchService.ts`

**Responsibilities**:
- Global file search
- Search and replace
- Worker thread integration for performance
- Progress tracking
- Search history

**Key Methods**:
- `search(searchPath: string, options: SearchOptions): Promise<SearchResult[]>`
- `searchWithWorker(searchPath: string, options): Promise<SearchResult[]>`
- `searchAndReplace(searchPath: string, options: ReplaceOptions): Promise<ReplaceResult[]>`
- `cancelSearch(searchId: string): void`
- `getActiveSearches(): string[]`

**Search Options**:
- `query` - Search query
- `caseSensitive` - Case sensitive search
- `wholeWord` - Match whole words only
- `regex` - Use regular expressions
- `include/exclude` - File patterns
- `maxResults` - Limit results

**Events**:
- `search-progress`, `search-complete`, `search-cancelled`
- `replace-complete`

---

### 8. Terminal Service
**Location**: `src/main/services/TerminalService.ts`

**Responsibilities**:
- Terminal emulation (node-pty)
- Multiple terminal instances
- Shell detection
- Terminal I/O

**Key Methods**:
- `createTerminal(options): Promise<string>`
- `writeToTerminal(terminalId: string, data: string): Promise<void>`
- `resizeTerminal(terminalId: string, cols: number, rows: number): Promise<void>`
- `killTerminal(terminalId: string): Promise<void>`

---

### 9. Git Service
**Location**: `src/main/services/GitService.ts`

**Responsibilities**:
- Git operations (simple-git)
- Repository status
- Commit, push, pull
- Branch management

**Key Methods**:
- `getStatus(repoPath: string): Promise<StatusResult>`
- `commit(repoPath: string, message: string): Promise<void>`
- `push/pull(repoPath: string): Promise<void>`
- `getBranches(repoPath: string): Promise<BranchSummary>`
- `checkout(repoPath: string, branch: string): Promise<void>`

---

## IPC Communication

### IPC Handler
**Location**: `src/main/ipc/IPCHandler.ts`

The IPC Handler manages all communication between renderer and main processes.

**Channel Naming Convention**:
```
<service>:<action>

Examples:
- fs:readFile
- project:createWorkspace
- ai:sendMessage
- db:executeQuery
- extension:loadExtension
- settings:get
- search:search
```

**Event Forwarding**:
The IPC Handler forwards service events to the renderer process:
```typescript
// Service event → Renderer event
fileSystemService.on('file-changed', (data) => {
  webContents.send('fs:file-changed', data);
});
```

---

## Worker Threads

### Search Worker
**Location**: `src/main/workers/search-worker.js`

Performs file searches in a separate thread to avoid blocking the main process.

**Benefits**:
- Non-blocking search operations
- Better performance for large codebases
- Progress reporting
- Cancellable searches

**Usage**:
```typescript
const results = await searchService.searchWithWorker(searchPath, options);
```

---

## Performance Optimizations

### 1. Async Operations
All I/O operations are asynchronous to prevent blocking.

### 2. Worker Threads
Heavy operations (search, parsing) run in worker threads.

### 3. Event-Driven Architecture
Services emit events for real-time updates without polling.

### 4. Caching
- File system cache for frequently accessed files
- Project structure cache
- Search results cache

### 5. Lazy Loading
- Extensions loaded on demand
- AI service initialized only when needed
- Database connections created when required

---

## Data Storage

### SQLite Database
**Location**: `userData/databases/ide.db`

Stores:
- Project metadata
- Recent files
- Search history
- AI conversations
- User preferences (backup)

### electron-store
**Location**: `userData/config.json`

Stores:
- IDE settings
- Window state
- UI preferences

### File System
- Extensions: `userData/extensions/`
- Logs: `userData/logs/`
- Cache: `userData/cache/`

---

## Error Handling

All services implement consistent error handling:

```typescript
try {
  // Operation
} catch (error) {
  this.emit('error', error);
  throw new Error(`Service operation failed: ${error.message}`);
}
```

Errors are:
1. Logged to console
2. Emitted as events
3. Sent to renderer for user notification
4. Stored in error log file

---

## Service Lifecycle

### Initialization
```typescript
1. Create service instances
2. Initialize database service
3. Load settings
4. Initialize extension service
5. Initialize AI service (if configured)
6. Setup IPC handlers
7. Setup event forwarding
```

### Cleanup
```typescript
1. Dispose all services
2. Close database connections
3. Stop file watchers
4. Terminate worker threads
5. Save state
```

---

## Usage Examples

### From Renderer Process

```typescript
// File operations
const content = await window.electronAPI.invoke('fs:readFile', filePath);
await window.electronAPI.invoke('fs:writeFile', filePath, content);

// Project operations
const workspace = await window.electronAPI.invoke('project:createWorkspace', 'My Workspace');
const project = await window.electronAPI.invoke('project:addProject', workspaceId, projectPath);

// AI operations
await window.electronAPI.invoke('ai:initialize', apiKey);
const response = await window.electronAPI.invoke('ai:sendMessage', conversationId, message);
const explanation = await window.electronAPI.invoke('ai:explainCode', code, 'typescript');

// Database operations
const connectionId = await window.electronAPI.invoke('db:connect', 'My DB', 'sqlite', dbPath);
const result = await window.electronAPI.invoke('db:executeQuery', connectionId, query);

// Extension operations
await window.electronAPI.invoke('extension:installExtension', extensionPath);
await window.electronAPI.invoke('extension:activateExtension', extensionId);

// Settings operations
const settings = await window.electronAPI.invoke('settings:getAll');
await window.electronAPI.invoke('settings:set', 'editor.fontSize', 16);

// Search operations
const results = await window.electronAPI.invoke('search:search', searchPath, options);

// Listen to events
window.electronAPI.on('fs:file-changed', (data) => {
  console.log('File changed:', data);
});
```

---

## Testing

Each service includes:
- Unit tests for individual methods
- Integration tests for service interactions
- Mock implementations for testing

Run tests:
```bash
npm test
```

---

## Future Enhancements

1. **Language Server Protocol (LSP)** integration
2. **Debugger Service** for debugging support
3. **Build Service** for project builds
4. **Package Manager Service** for dependency management
5. **Remote Development Service** for SSH/Docker
6. **Collaboration Service** for real-time collaboration
7. **Analytics Service** for usage tracking
8. **Update Service** for auto-updates

---

## Dependencies

```json
{
  "@anthropic-ai/sdk": "^0.9.0",
  "electron-store": "^8.1.0",
  "sqlite3": "^5.1.6",
  "simple-git": "^3.20.0",
  "chokidar": "^3.5.3",
  "node-pty": "^1.0.0"
}
```

---

## License

MIT
