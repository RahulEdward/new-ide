/**
 * Example Plugin for Custom IDE
 * This demonstrates how to create a plugin
 */

function activate(context) {
  console.log('Example plugin is now active!');

  // Register command: Hello World
  ide.commands.registerCommand('example.helloWorld', () => {
    ide.window.showInformationMessage('Hello World from Example Plugin! 👋');
  });

  // Register command: Show Info
  ide.commands.registerCommand('example.showInfo', () => {
    const info = {
      name: 'Example Plugin',
      version: '1.0.0',
      author: 'Plugin Developer',
    };
    ide.window.showInformationMessage(`Plugin Info: ${JSON.stringify(info, null, 2)}`);
  });

  // Listen for configuration changes
  ide.workspace.onDidChangeConfiguration((event) => {
    console.log('Configuration changed:', event);
  });

  // Return public API (optional)
  return {
    sayHello: () => {
      return 'Hello from Example Plugin!';
    },
    getVersion: () => {
      return '1.0.0';
    },
  };
}

function deactivate() {
  console.log('Example plugin is now deactivated!');
}

// Export activation functions
module.exports = {
  activate,
  deactivate,
};
