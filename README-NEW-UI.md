# Modern IDE User Interface

A completely new, modern IDE interface built from scratch with React and Electron, featuring a custom design system optimized for AI-powered development workflows.

## 🎨 Features

### Custom Design System
- **Design Tokens**: Comprehensive token system for colors, typography, spacing, and more
- **Theme Support**: Dark, light, and high-contrast themes
- **Responsive Design**: Adapts to different screen sizes (desktop, tablet, mobile)
- **Modern Aesthetics**: Clean, professional design with smooth animations

### Dockable Panel System
- **Drag-and-Drop**: Move panels freely around the workspace
- **Resizable Panels**: Adjust panel sizes with intuitive resize handles
- **Docking Positions**: Dock panels to left, right, top, bottom, or center
- **Floating Panels**: Create floating windows for multi-monitor setups
- **Collapsible Panels**: Minimize panels to save space
- **Panel Management**: Close, reopen, and organize panels as needed

### AI-Optimized Menu System
- **Intelligent Organization**: Menu structure designed for AI workflows
- **AI-Specific Actions**: Dedicated AI menu with common operations
- **Visual Indicators**: AI features highlighted with special styling
- **Keyboard Shortcuts**: Every action has an accessible shortcut
- **Nested Menus**: Support for complex menu hierarchies
- **Context-Aware**: Menu items adapt to current context

### Context-Aware Toolbar
- **Dynamic Actions**: Toolbar changes based on file type and context
- **AI Integration**: Quick access to AI features
- **File-Type Specific**: Shows relevant tools for current file
- **Debug Controls**: Debugging actions when in debug mode
- **Git Integration**: Quick git operations
- **Visual Feedback**: Active states and badges for notifications

### Smart Status Bar with AI Indicators
- **AI Status**: Real-time AI model status and activity
- **Token Usage**: Track AI token consumption
- **Git Information**: Current branch and changes
- **Error/Warning Count**: Quick overview of issues
- **Editor Info**: Language, encoding, line endings, cursor position
- **Notifications**: System notifications and alerts
- **Time Display**: Current time

### Keyboard Shortcut Customization
- **Visual Editor**: GUI for viewing and editing shortcuts
- **Search**: Find shortcuts by name or description
- **Categories**: Organized by function (File, Edit, View, AI, etc.)
- **Recording**: Press keys to set new shortcuts
- **Conflict Detection**: Warns about conflicting shortcuts
- **Reset to Default**: Restore original shortcuts
- **Import/Export**: Share shortcut configurations

## 📁 File Structure

```
src/renderer/
├── components/
│   ├── DockSystem/
│   │   ├── DockablePanel.tsx       # Individual dockable panel
│   │   ├── DockablePanel.css
│   │   ├── DockManager.tsx         # Panel management system
│   │   └── DockManager.css
│   ├── MenuSystem/
│   │   ├── ModernMenu.tsx          # AI-optimized menu
│   │   └── ModernMenu.css
│   ├── Toolbar/
│   │   ├── ContextAwareToolbar.tsx # Dynamic toolbar
│   │   └── ContextAwareToolbar.css
│   ├── StatusBar/
│   │   ├── AIStatusBar.tsx         # Smart status bar
│   │   └── AIStatusBar.css
│   ├── Shortcuts/
│   │   ├── ShortcutManager.tsx     # Keyboard shortcuts
│   │   └── ShortcutManager.css
│   └── IDE/
│       ├── NewModernIDE.tsx        # Main IDE component
│       └── NewModernIDE.css
├── styles/
│   ├── design-tokens.css           # Design system tokens
│   └── modern-global.css           # Global styles
└── NewApp.tsx                      # Application entry point
```

## 🚀 Usage

### Basic Setup

```tsx
import React from 'react';
import { NewModernIDE } from './components/IDE/NewModernIDE';
import './styles/modern-global.css';

const App: React.FC = () => {
  const handleAction = (actionId: string) => {
    console.log('Action:', actionId);
    // Handle actions here
  };

  return <NewModernIDE onAction={handleAction} />;
};

export default App;
```

### Using Individual Components

#### Dockable Panels

```tsx
import { DockManager } from './components/DockSystem/DockManager';
import { PanelConfig } from './components/DockSystem/DockablePanel';

const panels: PanelConfig[] = [
  {
    id: 'explorer',
    title: 'File Explorer',
    icon: '📁',
    content: <YourComponent />,
    minWidth: 200,
    defaultWidth: 280,
    closable: true,
    collapsible: true,
  },
];

<DockManager panels={panels} onLayoutChange={handleLayoutChange} />
```

#### Menu System

```tsx
import { ModernMenu, createAIOptimizedMenu } from './components/MenuSystem/ModernMenu';

<ModernMenu 
  items={createAIOptimizedMenu()} 
  onAction={handleMenuAction} 
/>
```

#### Context-Aware Toolbar

```tsx
import { ContextAwareToolbar } from './components/Toolbar/ContextAwareToolbar';

const context = {
  fileType: 'typescript',
  hasSelection: true,
  canUndo: true,
  aiActive: true,
};

<ContextAwareToolbar context={context} onAction={handleAction} />
```

#### AI Status Bar

```tsx
import { AIStatusBar } from './components/StatusBar/AIStatusBar';

const aiStatus = {
  active: true,
  model: 'GPT-4',
  status: 'idle',
  tokensUsed: 1250,
  tokensLimit: 10000,
};

<AIStatusBar 
  aiStatus={aiStatus}
  editorStatus={editorStatus}
  projectStatus={projectStatus}
  onItemClick={handleStatusClick}
/>
```

#### Keyboard Shortcuts

```tsx
import { ShortcutManager, useShortcuts } from './components/Shortcuts/ShortcutManager';

const shortcuts = [
  {
    id: 'save',
    name: 'Save',
    category: 'file',
    defaultKeys: ['Ctrl', 'S'],
    action: () => handleSave(),
  },
];

// Use shortcuts in your component
useShortcuts(shortcuts);

// Or show the shortcut manager UI
<ShortcutManager 
  shortcuts={shortcutCategories}
  onShortcutChange={handleChange}
  onShortcutReset={handleReset}
/>
```

## 🎨 Theming

### Switching Themes

```tsx
// Set theme programmatically
document.documentElement.setAttribute('data-theme', 'dark');
// Options: 'light', 'dark', 'high-contrast'
```

### Custom Theme Colors

Modify `design-tokens.css` to customize colors:

```css
:root {
  --color-primary: #0066ff;
  --color-ai-primary: #a855f7;
  /* ... more tokens */
}

[data-theme="dark"] {
  --color-bg-primary: #1a1b1e;
  /* ... dark theme overrides */
}
```

## 📱 Responsive Design

The UI automatically adapts to different screen sizes:

- **Desktop (>1024px)**: Full layout with all panels
- **Tablet (768px-1024px)**: Optimized layout with collapsible panels
- **Mobile (<768px)**: Stacked layout with simplified navigation

## ⌨️ Default Keyboard Shortcuts

### File Operations
- `Ctrl+N` - New File
- `Ctrl+O` - Open File
- `Ctrl+S` - Save
- `Ctrl+Shift+S` - Save As
- `Ctrl+W` - Close Editor

### Edit Operations
- `Ctrl+Z` - Undo
- `Ctrl+Y` - Redo
- `Ctrl+X` - Cut
- `Ctrl+C` - Copy
- `Ctrl+V` - Paste
- `Ctrl+F` - Find
- `Ctrl+H` - Replace

### AI Operations
- `Ctrl+Shift+A` - AI Chat
- `Ctrl+Shift+E` - Explain Code
- `Ctrl+Shift+G` - Generate Code
- `Ctrl+Shift+R` - Refactor
- `Ctrl+Shift+F` - Fix Issues

### View Operations
- `Ctrl+B` - Toggle Sidebar
- `Ctrl+J` - Toggle Panel
- `Ctrl+\`` - Toggle Terminal
- `Ctrl+K Ctrl+S` - Keyboard Shortcuts

## 🔧 Customization

### Layout Persistence

Layouts are automatically saved to localStorage:

```tsx
const handleLayoutChange = (layout: DockLayout) => {
  localStorage.setItem('ide-layout', JSON.stringify(layout));
};
```

### Custom Panel Content

Create custom panels by providing React components:

```tsx
const customPanel: PanelConfig = {
  id: 'my-panel',
  title: 'My Custom Panel',
  icon: '🎨',
  content: <MyCustomComponent />,
  minWidth: 300,
  defaultWidth: 400,
};
```

### Extending the Menu

Add custom menu items:

```tsx
const customMenuItems: MenuBarItem[] = [
  {
    id: 'custom',
    label: 'Custom',
    items: [
      {
        id: 'my-action',
        label: 'My Action',
        icon: '⚡',
        shortcut: 'Ctrl+M',
        action: () => console.log('Custom action'),
      },
    ],
  },
];
```

## 🎯 Best Practices

1. **Panel Management**: Keep frequently used panels docked, less common ones floating
2. **Keyboard Shortcuts**: Learn and customize shortcuts for your workflow
3. **Theme Selection**: Choose a theme that reduces eye strain for long sessions
4. **Layout Saving**: Save custom layouts for different project types
5. **AI Integration**: Use AI features to boost productivity

## 🐛 Troubleshooting

### Panels Not Dragging
- Ensure you're dragging from the panel header
- Check that the panel is not docked

### Shortcuts Not Working
- Check for conflicts in the Shortcut Manager
- Ensure no other application is capturing the keys
- Verify the shortcut is enabled

### Theme Not Applying
- Check that `data-theme` attribute is set on `<html>` element
- Verify CSS variables are loaded
- Clear browser cache if needed

## 📄 Demo

Open `new-modern-ide-demo.html` in a browser to see a static demo of the UI.

## 🚀 Next Steps

1. Integrate with Monaco Editor for code editing
2. Connect to backend services for AI features
3. Implement file system operations
4. Add Git integration
5. Create extension system
6. Add collaborative features

## 📝 License

MIT License - See LICENSE file for details
