function activate(context) {
  console.log('Test plugin activated!');
  return {
    test: () => 'Hello from test plugin!'
  };
}

function deactivate() {
  console.log('Test plugin deactivated!');
}

module.exports = {
  activate,
  deactivate
};
