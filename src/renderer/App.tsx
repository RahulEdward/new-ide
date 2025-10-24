import React from 'react';
import { ModernIDE } from './components/IDE/ModernIDE';
import './styles/design-system.css';

const App: React.FC = () => {
  const handleAction = (actionId: string) => {
    console.log('App received action:', actionId);
    
    // Handle global actions here
    switch (actionId) {
      case 'about':
        console.log('Show about dialog');
        break;
      case 'documentation':
        console.log('Open documentation');
        break;
      case 'welcome':
        console.log('Show welcome screen');
        break;
      default:
        console.log('Unhandled action:', actionId);
    }
  };

  return (
    <div className="App">
      <ModernIDE onAction={handleAction} />
    </div>
  );
};

export default App;