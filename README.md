# R-Code IDE

A modern, AI-powered code editor built with Electron, React, and TypeScript. R-Code provides a clean, VS Code-inspired interface with integrated AI assistance for enhanced productivity.

![R-Code IDE](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)

## ✨ Features

### 🎨 Modern Interface
- **VS Code-inspired design** - Clean, professional dark theme
- **Activity Bar** - Quick access to Explorer, Git, Debug, AI Assistant, and Terminal
- **Customizable Layout** - Flexible sidebar and panel system
- **Status Bar** - Real-time information about your workspace

### 💻 Code Editor
- **Monaco Editor** - Powered by the same editor as VS Code
- **150+ Languages** - Full syntax highlighting and IntelliSense support
- **Smart Features** - Auto-completion, code folding, multi-cursor editing
- **File Management** - Tabbed interface with easy file navigation

### 🤖 AI Assistant
- **Integrated AI Chat** - Right sidebar AI assistant for coding help
- **Code Explanation** - Understand complex code instantly
- **Code Generation** - Generate code from natural language
- **Refactoring** - AI-powered code improvements
- **Bug Fixing** - Intelligent error detection and fixes
- **Test Generation** - Automatic test case creation

### 🔧 Developer Tools
- **Git Integration** - Built-in source control
- **Terminal** - Integrated terminal support
- **Debug Support** - Run and debug your applications
- **Extensions Ready** - Extensible architecture

## 🚀 Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Git

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/r-code-ide.git
cd r-code-ide
```

2. **Install dependencies**
```bash
npm install
```

3. **Start development server**
```bash
npm run dev
```

4. **Build for production**
```bash
npm run build
```

5. **Create distributable**
```bash
npm run dist
```

## 📦 Available Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start the application |
| `npm run dev` | Start with hot reload |
| `npm run build` | Build the application |
| `npm run build:main` | Build main process |
| `npm run build:renderer` | Build renderer process |
| `npm run dist` | Create distributable package |
| `npm run dist:win` | Create Windows installer |
| `npm run dist:mac` | Create macOS installer |
| `npm run dist:linux` | Create Linux installer |
| `npm test` | Run tests |
| `npm run lint` | Run linter |

## 🎯 Keyboard Shortcuts

### File Operations
- `Ctrl+N` - New File
- `Ctrl+O` - Open File
- `Ctrl+S` - Save
- `Ctrl+Shift+S` - Save As
- `Ctrl+W` - Close Tab

### Editing
- `Ctrl+Z` - Undo
- `Ctrl+Y` - Redo
- `Ctrl+X` - Cut
- `Ctrl+C` - Copy
- `Ctrl+V` - Paste
- `Ctrl+F` - Find
- `Ctrl+H` - Replace

### View
- `Ctrl+B` - Toggle Sidebar
- `Ctrl+Shift+E` - Explorer
- `Ctrl+Shift+G` - Source Control
- `Ctrl+Shift+D` - Debug
- `Ctrl+` ` - Terminal

### AI Assistant
- `Ctrl+Shift+A` - Open AI Chat
- `Ctrl+Shift+E` - Explain Code
- `Ctrl+Shift+R` - Refactor
- `Ctrl+Shift+G` - Generate Code

## 🛠️ Technology Stack

### Core
- **Electron** - Cross-platform desktop application framework
- **React** - UI library
- **TypeScript** - Type-safe JavaScript
- **Styled Components** - CSS-in-JS styling

### Editor
- **Monaco Editor** - VS Code's editor component
- **150+ Language Support** - Comprehensive language support

### Build Tools
- **Webpack** - Module bundler
- **Electron Builder** - Package and distribute

### Additional Libraries
- **React Window** - Virtualized lists
- **React Flow** - Node-based UI
- **Simple Git** - Git integration
- **Node PTY** - Terminal emulation
- **Chokidar** - File watching

## 📁 Project Structure

```
r-code-ide/
├── src/
│   ├── main/                 # Electron main process
│   │   ├── main.ts          # Application entry point
│   │   └── services/        # Backend services
│   ├── renderer/            # React application
│   │   ├── components/      # UI components
│   │   │   ├── IDE/        # Main IDE components
│   │   │   ├── Editor/     # Code editor
│   │   │   ├── AIChat/     # AI assistant
│   │   │   ├── Menu/       # Menu system
│   │   │   └── StatusBar/  # Status bar
│   │   ├── styles/         # Global styles
│   │   └── App.tsx         # Root component
│   └── shared/             # Shared utilities
├── dist/                   # Build output
├── release/               # Distribution packages
├── webpack.*.config.js    # Webpack configurations
└── package.json          # Project dependencies
```

## 🎨 Customization

### Themes
R-Code comes with a VS Code-inspired dark theme. The theme system uses CSS variables for easy customization:

```css
:root {
  --bg-primary: #1e1e1e;
  --bg-secondary: #252526;
  --color-primary: #007acc;
  --text-primary: #cccccc;
  /* ... more variables */
}
```

### Adding Languages
Monaco Editor supports 150+ languages out of the box. No additional configuration needed!

### AI Integration
To connect your AI API:

1. Update `src/renderer/components/AIChat/SimpleAIChat.tsx`
2. Implement the `onSendMessage` callback
3. Connect to your preferred AI service (OpenAI, Anthropic, etc.)

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Monaco Editor** - Microsoft's excellent code editor
- **VS Code** - Design inspiration
- **Electron** - Cross-platform framework
- **React** - UI library

## 📧 Contact

- **Project Link**: [https://github.com/yourusername/r-code-ide](https://github.com/yourusername/r-code-ide)
- **Issues**: [https://github.com/yourusername/r-code-ide/issues](https://github.com/yourusername/r-code-ide/issues)

## 🗺️ Roadmap

- [ ] Plugin system
- [ ] Theme marketplace
- [ ] Cloud sync
- [ ] Collaborative editing
- [ ] More AI features
- [ ] Mobile companion app
- [ ] Extension marketplace

## 📊 System Requirements

### Minimum
- **OS**: Windows 10, macOS 10.13, Ubuntu 18.04
- **RAM**: 4 GB
- **Storage**: 500 MB

### Recommended
- **OS**: Windows 11, macOS 12+, Ubuntu 20.04+
- **RAM**: 8 GB or more
- **Storage**: 1 GB
- **Display**: 1920x1080 or higher

---

**Made with ❤️ by the R-Code Team**

*Happy Coding! 🚀*
