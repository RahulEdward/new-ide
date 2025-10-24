# Quick Start Guide

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Git (optional, for version control features)

## Installation

1. **Install dependencies**:
```bash
npm install
```

2. **Build the project**:
```bash
npm run build
```

## Running the IDE

### Development Mode (with hot reload)
```bash
npm run dev
```

This will:
- Start webpack in watch mode
- Wait for the build to complete
- Launch Electron with the IDE

### Production Mode
```bash
# Build first
npm run build

# Then start
npm start
```

## Available Scripts

- `npm run dev` - Start development mode with hot reload
- `npm start` - Start the IDE (requires build first)
- `npm run build` - Build both main and renderer processes
- `npm run build:main` - Build only the main process
- `npm run build:renderer` - Build only the renderer process
- `npm run build:watch` - Build renderer in watch mode
- `npm run type-check` - Check TypeScript types
- `npm test` - Run tests
- `npm run pack` - Package the application
- `npm run dist` - Build and create distributable

## First Time Setup

### 1. Configure AI Service (Optional)

To use AI features, you need to configure the Anthropic API key:

1. Open the IDE
2. Go to Settings (Ctrl+,)
3. Navigate to AI Settings
4. Enter your Anthropic API key
5. Enable AI features

Or set it programmatically:
```typescript
await window.electronAPI.invoke('ai:initialize', 'your-api-key-here');
```

### 2. Open a Project

1. File → Open Folder (Ctrl+Shift+O)
2. Select your project directory
3. The file tree will appear in the sidebar

### 3. Create a Workspace

For managing multiple projects:
```typescript
const workspace = await window.electronAPI.invoke('project:createWorkspace', 'My Workspace');
```

## Project Structure

```
new-ide-pm/
├── src/
│   ├── main/                 # Electron main process
│   │   ├── services/         # Backend services
│   │   ├── ipc/              # IPC handlers
│   │   ├── workers/          # Worker threads
│   │   └── EnhancedMain.ts   # Main entry point
│   └── renderer/             # React frontend
│       ├── components/       # UI components
│       ├── contexts/         # React contexts
│       └── styles/           # CSS styles
├── dist/                     # Built files (generated)
├── package.json
└── webpack configs
```

## Features

### ✅ Implemented
- Monaco Editor integration
- File system operations
- Project/workspace management
- AI-powered code assistance (Claude)
- Multi-database support
- Extension system
- Global search
- Integrated terminal
- Git integration
- Custom themes
- Keyboard shortcuts

### 🚀 Usage Examples

#### File Operations
```typescript
// Read file
const content = await window.electronAPI.invoke('fs:readFile', filePath);

// Write file
await window.electronAPI.invoke('fs:writeFile', filePath, content);

// Watch directory
await window.electronAPI.invoke('fs:watchDirectory', dirPath);
```

#### AI Features
```typescript
// Explain code
const explanation = await window.electronAPI.invoke('ai:explainCode', code, 'typescript');

// Generate code
const generatedCode = await window.electronAPI.invoke('ai:generateCode', description, 'javascript');

// Refactor code
const result = await window.electronAPI.invoke('ai:refactorCode', code, 'typescript', 'improve performance');
```

#### Search
```typescript
// Search in project
const results = await window.electronAPI.invoke('search:search', projectPath, {
  query: 'function',
  caseSensitive: false,
  regex: false,
  maxResults: 100
});
```

#### Database
```typescript
// Connect to database
const connectionId = await window.electronAPI.invoke('db:connect', 'My DB', 'sqlite', dbPath);

// Execute query
const result = await window.electronAPI.invoke('db:executeQuery', connectionId, 'SELECT * FROM users');
```

## Troubleshooting

### Build Errors

If you encounter build errors:
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install

# Rebuild native modules
npm rebuild
```

### Electron Not Starting

1. Check that the build completed successfully
2. Verify `dist/` directory exists
3. Check console for errors

### Monaco Editor Not Loading

Ensure webpack is configured correctly and Monaco workers are copied to the dist folder.

### AI Service Not Working

1. Verify API key is set in settings
2. Check internet connection
3. Verify Anthropic SDK is installed: `npm list @anthropic-ai/sdk`

## Development Tips

### Hot Reload
Use `npm run dev` for automatic reloading when you make changes to renderer code.

### Debugging

**Main Process:**
- Use `console.log()` - output appears in terminal
- Or use VS Code debugger with launch configuration

**Renderer Process:**
- Open DevTools: View → Toggle Developer Tools
- Use React DevTools extension

### Adding New Services

1. Create service in `src/main/services/`
2. Add IPC handlers in `src/main/ipc/IPCHandler.ts`
3. Initialize in `src/main/EnhancedMain.ts`
4. Use from renderer via `window.electronAPI.invoke()`

## Performance

The IDE uses several optimizations:
- Worker threads for heavy operations (search)
- Async I/O operations
- Event-driven architecture
- Lazy loading of extensions
- File watching with debouncing

## Documentation

- `BACKEND-SERVICES.md` - Backend architecture and API
- `FEATURE-ANALYSIS.md` - Feature completion status
- `README-NEW-UI.md` - UI components documentation

## Support

For issues or questions:
1. Check the documentation files
2. Review the code examples
3. Check console for error messages

## License

MIT
