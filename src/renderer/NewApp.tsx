import React from 'react';
import { NewModernIDE } from './components/IDE/NewModernIDE';
import './styles/modern-global.css';

const NewApp: React.FC = () => {
  const handleAction = (actionId: string) => {
    console.log('App received action:', actionId);
    
    // Handle global actions here
    switch (actionId) {
      case 'exit':
        if (window.electronAPI?.close) {
          window.electronAPI.close();
        }
        break;
      case 'open-file':
        // Trigger file open dialog
        console.log('Opening file dialog...');
        break;
      case 'save':
        console.log('Saving file...');
        break;
      default:
        console.log('Unhandled action:', actionId);
    }
  };

  return <NewModernIDE onAction={handleAction} />;
};

export default NewApp;
