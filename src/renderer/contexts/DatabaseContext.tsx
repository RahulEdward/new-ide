import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface DatabaseConnection {
  id: string;
  name: string;
  type: 'sqlite' | 'mysql' | 'postgresql' | 'mongodb';
  host?: string;
  port?: number;
  database: string;
  username?: string;
  isConnected: boolean;
  lastConnected?: Date;
}

export interface TableInfo {
  name: string;
  type: 'table' | 'view';
  rowCount?: number;
  columns: ColumnInfo[];
}

export interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
  primaryKey: boolean;
  foreignKey?: {
    table: string;
    column: string;
  };
  defaultValue?: any;
}

export interface QueryResult {
  columns: string[];
  rows: any[][];
  rowCount: number;
  executionTime: number;
  error?: string;
}

export interface QueryHistory {
  id: string;
  query: string;
  timestamp: Date;
  executionTime: number;
  success: boolean;
  error?: string;
}

interface DatabaseContextType {
  connections: DatabaseConnection[];
  activeConnection: DatabaseConnection | null;
  tables: TableInfo[];
  queryHistory: QueryHistory[];
  isLoading: boolean;
  error: string | null;

  // Connection management
  addConnection: (connection: Omit<DatabaseConnection, 'id' | 'isConnected'>) => Promise<void>;
  removeConnection: (connectionId: string) => Promise<void>;
  connectToDatabase: (connectionId: string, password?: string) => Promise<void>;
  disconnectFromDatabase: (connectionId: string) => Promise<void>;
  testConnection: (connection: Omit<DatabaseConnection, 'id' | 'isConnected'>, password?: string) => Promise<boolean>;

  // Database operations
  executeQuery: (query: string) => Promise<QueryResult>;
  getTableInfo: (tableName: string) => Promise<TableInfo>;
  getTableData: (tableName: string, limit?: number, offset?: number) => Promise<QueryResult>;
  refreshTables: () => Promise<void>;

  // Table operations
  createTable: (tableName: string, columns: ColumnInfo[]) => Promise<void>;
  dropTable: (tableName: string) => Promise<void>;
  exportData: (tableName: string, format: 'csv' | 'json' | 'sql') => Promise<string>;

  // Query history
  clearHistory: () => void;
  saveQuery: (query: string, name?: string) => void;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(undefined);

interface DatabaseProviderProps {
  children: ReactNode;
}

export const DatabaseProvider: React.FC<DatabaseProviderProps> = ({ children }) => {
  const [connections, setConnections] = useState<DatabaseConnection[]>([]);
  const [activeConnection, setActiveConnection] = useState<DatabaseConnection | null>(null);
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [queryHistory, setQueryHistory] = useState<QueryHistory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { electronAPI } = window;

  useEffect(() => {
    // Load saved connections from localStorage
    const savedConnections = localStorage.getItem('ide-db-connections');
    if (savedConnections) {
      try {
        const parsed = JSON.parse(savedConnections);
        setConnections(parsed.map((conn: any) => ({ ...conn, isConnected: false })));
      } catch (error) {
        console.error('Failed to load saved connections:', error);
      }
    }

    // Load query history
    const savedHistory = localStorage.getItem('ide-db-history');
    if (savedHistory) {
      try {
        const parsed = JSON.parse(savedHistory);
        setQueryHistory(parsed.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp)
        })));
      } catch (error) {
        console.error('Failed to load query history:', error);
      }
    }
  }, []);

  const saveConnections = (newConnections: DatabaseConnection[]): void => {
    localStorage.setItem('ide-db-connections', JSON.stringify(newConnections));
  };

  const saveHistory = (newHistory: QueryHistory[]): void => {
    localStorage.setItem('ide-db-history', JSON.stringify(newHistory));
  };

  const handleError = (error: any, operation: string): void => {
    console.error(`Database ${operation} failed:`, error);
    setError(`${operation} failed: ${error.message || error}`);
    setTimeout(() => setError(null), 5000);
  };

  const addConnection = async (connection: Omit<DatabaseConnection, 'id' | 'isConnected'>): Promise<void> => {
    const newConnection: DatabaseConnection = {
      ...connection,
      id: `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      isConnected: false
    };

    const newConnections = [...connections, newConnection];
    setConnections(newConnections);
    saveConnections(newConnections);
  };

  const removeConnection = async (connectionId: string): Promise<void> => {
    try {
      // Disconnect if connected
      const connection = connections.find(c => c.id === connectionId);
      if (connection?.isConnected) {
        await disconnectFromDatabase(connectionId);
      }

      const newConnections = connections.filter(c => c.id !== connectionId);
      setConnections(newConnections);
      saveConnections(newConnections);

      if (activeConnection?.id === connectionId) {
        setActiveConnection(null);
        setTables([]);
      }
    } catch (error) {
      handleError(error, 'remove connection');
    }
  };

  const connectToDatabase = async (connectionId: string, password?: string): Promise<void> => {
    try {
      setIsLoading(true);
      const connection = connections.find(c => c.id === connectionId);
      if (!connection) throw new Error('Connection not found');

      await electronAPI.database.connect({
        id: connectionId,
        type: connection.type,
        host: connection.host,
        port: connection.port,
        database: connection.database,
        username: connection.username,
        password
      });

      const updatedConnections = connections.map(c =>
        c.id === connectionId
          ? { ...c, isConnected: true, lastConnected: new Date() }
          : c
      );
      setConnections(updatedConnections);
      saveConnections(updatedConnections);

      setActiveConnection(updatedConnections.find(c => c.id === connectionId) || null);
      await refreshTables();
    } catch (error) {
      handleError(error, 'connect to database');
    } finally {
      setIsLoading(false);
    }
  };

  const disconnectFromDatabase = async (connectionId: string): Promise<void> => {
    try {
      await electronAPI.database.disconnect(connectionId);

      const updatedConnections = connections.map(c =>
        c.id === connectionId ? { ...c, isConnected: false } : c
      );
      setConnections(updatedConnections);
      saveConnections(updatedConnections);

      if (activeConnection?.id === connectionId) {
        setActiveConnection(null);
        setTables([]);
      }
    } catch (error) {
      handleError(error, 'disconnect from database');
    }
  };

  const testConnection = async (
    connection: Omit<DatabaseConnection, 'id' | 'isConnected'>,
    password?: string
  ): Promise<boolean> => {
    try {
      setIsLoading(true);
      const result = await electronAPI.database.testConnection({
        type: connection.type,
        host: connection.host,
        port: connection.port,
        database: connection.database,
        username: connection.username,
        password
      });
      return result;
    } catch (error) {
      handleError(error, 'test connection');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const executeQuery = async (query: string): Promise<QueryResult> => {
    try {
      if (!activeConnection) throw new Error('No active database connection');

      setIsLoading(true);
      const startTime = Date.now();
      const result = await electronAPI.database.executeQuery(activeConnection.id, query);
      const executionTime = Date.now() - startTime;

      // Add to history
      const historyItem: QueryHistory = {
        id: `query_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        query,
        timestamp: new Date(),
        executionTime,
        success: !result.error
      };

      if (result.error) {
        historyItem.error = result.error;
      }

      const newHistory = [historyItem, ...queryHistory].slice(0, 100); // Keep last 100 queries
      setQueryHistory(newHistory);
      saveHistory(newHistory);

      return { ...result, executionTime };
    } catch (error) {
      handleError(error, 'execute query');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const getTableInfo = async (tableName: string): Promise<TableInfo> => {
    try {
      if (!activeConnection) throw new Error('No active database connection');

      const tableInfo = await electronAPI.database.getTableInfo(activeConnection.id, tableName);
      return tableInfo;
    } catch (error) {
      handleError(error, 'get table info');
      throw error;
    }
  };

  const getTableData = async (tableName: string, limit = 100, offset = 0): Promise<QueryResult> => {
    try {
      if (!activeConnection) throw new Error('No active database connection');

      const result = await electronAPI.database.getTableData(activeConnection.id, tableName, limit, offset);
      return result;
    } catch (error) {
      handleError(error, 'get table data');
      throw error;
    }
  };

  const refreshTables = async (): Promise<void> => {
    try {
      if (!activeConnection) return;

      const tableList = await electronAPI.database.getTables(activeConnection.id);
      setTables(tableList);
    } catch (error) {
      handleError(error, 'refresh tables');
    }
  };

  const createTable = async (tableName: string, columns: ColumnInfo[]): Promise<void> => {
    try {
      if (!activeConnection) throw new Error('No active database connection');

      await electronAPI.database.createTable(activeConnection.id, tableName, columns);
      await refreshTables();
    } catch (error) {
      handleError(error, 'create table');
    }
  };

  const dropTable = async (tableName: string): Promise<void> => {
    try {
      if (!activeConnection) throw new Error('No active database connection');

      await electronAPI.database.dropTable(activeConnection.id, tableName);
      await refreshTables();
    } catch (error) {
      handleError(error, 'drop table');
    }
  };

  const exportData = async (tableName: string, format: 'csv' | 'json' | 'sql'): Promise<string> => {
    try {
      if (!activeConnection) throw new Error('No active database connection');

      const data = await electronAPI.database.exportData(activeConnection.id, tableName, format);
      return data;
    } catch (error) {
      handleError(error, 'export data');
      throw error;
    }
  };

  const clearHistory = (): void => {
    setQueryHistory([]);
    localStorage.removeItem('ide-db-history');
  };

  const saveQuery = (query: string, name?: string): void => {
    // This could be extended to save named queries
    console.log('Save query:', { query, name });
  };

  const contextValue: DatabaseContextType = {
    connections,
    activeConnection,
    tables,
    queryHistory,
    isLoading,
    error,
    addConnection,
    removeConnection,
    connectToDatabase,
    disconnectFromDatabase,
    testConnection,
    executeQuery,
    getTableInfo,
    getTableData,
    refreshTables,
    createTable,
    dropTable,
    exportData,
    clearHistory,
    saveQuery
  };

  return (
    <DatabaseContext.Provider value={contextValue}>
      {children}
    </DatabaseContext.Provider>
  );
};

export const useDatabase = (): DatabaseContextType => {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
};