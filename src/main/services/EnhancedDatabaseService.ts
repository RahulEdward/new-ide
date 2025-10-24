import { EventEmitter } from 'events';
import * as sqlite3 from 'sqlite3';
import { app } from 'electron';
import * as path from 'path';

export interface DatabaseConnection {
  id: string;
  name: string;
  type: 'sqlite' | 'mysql' | 'postgresql' | 'mongodb';
  connectionString: string;
  isConnected: boolean;
  lastUsed: Date;
}

export interface QueryResult {
  rows: any[];
  rowCount: number;
  fields?: string[];
  executionTime: number;
}

export interface DatabaseSchema {
  tables: TableSchema[];
}

export interface TableSchema {
  name: string;
  columns: ColumnSchema[];
  indexes: IndexSchema[];
}

export interface ColumnSchema {
  name: string;
  type: string;
  nullable: boolean;
  primaryKey: boolean;
  defaultValue?: any;
}

export interface IndexSchema {
  name: string;
  columns: string[];
  unique: boolean;
}

export class EnhancedDatabaseService extends EventEmitter {
  private connections: Map<string, DatabaseConnection> = new Map();
  private sqliteConnections: Map<string, sqlite3.Database> = new Map();
  private activeConnection: string | null = null;
  private dbPath: string;

  constructor() {
    super();
    this.dbPath = path.join(app.getPath('userData'), 'databases');
  }

  /**
   * Initialize database service
   */
  async initialize(): Promise<void> {
    try {
      // Create default IDE database for storing IDE data
      await this.createDefaultDatabase();
      this.emit('initialized');
    } catch (error) {
      throw new Error(`Failed to initialize database service: ${error.message}`);
    }
  }

  /**
   * Create default IDE database
   */
  private async createDefaultDatabase(): Promise<void> {
    const dbFile = path.join(this.dbPath, 'ide.db');
    const db = await this.openSQLiteDatabase(dbFile);

    // Create tables for IDE data
    await this.executeSQLiteQuery(db, `
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        path TEXT NOT NULL,
        type TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_opened DATETIME,
        settings TEXT
      )
    `);

    await this.executeSQLiteQuery(db, `
      CREATE TABLE IF NOT EXISTS recent_files (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_path TEXT NOT NULL,
        project_id TEXT,
        opened_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id)
      )
    `);

    await this.executeSQLiteQuery(db, `
      CREATE TABLE IF NOT EXISTS search_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        query TEXT NOT NULL,
        search_path TEXT,
        results_count INTEGER,
        searched_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await this.executeSQLiteQuery(db, `
      CREATE TABLE IF NOT EXISTS ai_conversations (
        id TEXT PRIMARY KEY,
        title TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await this.executeSQLiteQuery(db, `
      CREATE TABLE IF NOT EXISTS ai_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        conversation_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id)
      )
    `);

    const connectionId = this.generateId();
    this.sqliteConnections.set(connectionId, db);
    
    const connection: DatabaseConnection = {
      id: connectionId,
      name: 'IDE Database',
      type: 'sqlite',
      connectionString: dbFile,
      isConnected: true,
      lastUsed: new Date(),
    };

    this.connections.set(connectionId, connection);
    this.activeConnection = connectionId;
  }

  /**
   * Connect to a database
   */
  async connect(
    name: string,
    type: DatabaseConnection['type'],
    connectionString: string
  ): Promise<string> {
    try {
      const connectionId = this.generateId();

      if (type === 'sqlite') {
        const db = await this.openSQLiteDatabase(connectionString);
        this.sqliteConnections.set(connectionId, db);
      } else {
        throw new Error(`Database type ${type} not yet implemented`);
      }

      const connection: DatabaseConnection = {
        id: connectionId,
        name,
        type,
        connectionString,
        isConnected: true,
        lastUsed: new Date(),
      };

      this.connections.set(connectionId, connection);
      this.emit('connection-added', connection);

      return connectionId;
    } catch (error) {
      throw new Error(`Failed to connect to database: ${error.message}`);
    }
  }

  /**
   * Disconnect from database
   */
  async disconnect(connectionId: string): Promise<void> {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      throw new Error(`Connection not found: ${connectionId}`);
    }

    if (connection.type === 'sqlite') {
      const db = this.sqliteConnections.get(connectionId);
      if (db) {
        await this.closeSQLiteDatabase(db);
        this.sqliteConnections.delete(connectionId);
      }
    }

    connection.isConnected = false;
    this.emit('connection-removed', connection);

    if (this.activeConnection === connectionId) {
      this.activeConnection = null;
    }
  }

  /**
   * Execute query
   */
  async executeQuery(connectionId: string, query: string, params: any[] = []): Promise<QueryResult> {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      throw new Error(`Connection not found: ${connectionId}`);
    }

    if (!connection.isConnected) {
      throw new Error(`Connection is not active: ${connectionId}`);
    }

    const startTime = Date.now();

    try {
      let result: QueryResult;

      if (connection.type === 'sqlite') {
        const db = this.sqliteConnections.get(connectionId);
        if (!db) {
          throw new Error('SQLite connection not found');
        }
        result = await this.executeSQLiteQuery(db, query, params);
      } else {
        throw new Error(`Database type ${connection.type} not yet implemented`);
      }

      const executionTime = Date.now() - startTime;
      result.executionTime = executionTime;

      connection.lastUsed = new Date();
      this.emit('query-executed', { connectionId, query, result });

      return result;
    } catch (error) {
      throw new Error(`Query execution failed: ${error.message}`);
    }
  }

  /**
   * Get database schema
   */
  async getSchema(connectionId: string): Promise<DatabaseSchema> {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      throw new Error(`Connection not found: ${connectionId}`);
    }

    if (connection.type === 'sqlite') {
      return this.getSQLiteSchema(connectionId);
    } else {
      throw new Error(`Schema retrieval for ${connection.type} not yet implemented`);
    }
  }

  /**
   * Get table data
   */
  async getTableData(
    connectionId: string,
    tableName: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<QueryResult> {
    const query = `SELECT * FROM ${tableName} LIMIT ${limit} OFFSET ${offset}`;
    return this.executeQuery(connectionId, query);
  }

  /**
   * Get all connections
   */
  getConnections(): DatabaseConnection[] {
    return Array.from(this.connections.values());
  }

  /**
   * Set active connection
   */
  setActiveConnection(connectionId: string): void {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      throw new Error(`Connection not found: ${connectionId}`);
    }

    this.activeConnection = connectionId;
    this.emit('active-connection-changed', connection);
  }

  /**
   * Get active connection
   */
  getActiveConnection(): DatabaseConnection | null {
    return this.activeConnection ? this.connections.get(this.activeConnection) || null : null;
  }

  /**
   * Open SQLite database
   */
  private openSQLiteDatabase(dbPath: string): Promise<sqlite3.Database> {
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve(db);
        }
      });
    });
  }

  /**
   * Close SQLite database
   */
  private closeSQLiteDatabase(db: sqlite3.Database): Promise<void> {
    return new Promise((resolve, reject) => {
      db.close((err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  /**
   * Execute SQLite query
   */
  private executeSQLiteQuery(
    db: sqlite3.Database,
    query: string,
    params: any[] = []
  ): Promise<QueryResult> {
    return new Promise((resolve, reject) => {
      const isSelect = query.trim().toUpperCase().startsWith('SELECT');

      if (isSelect) {
        db.all(query, params, (err, rows) => {
          if (err) {
            reject(err);
          } else {
            const fields = rows.length > 0 ? Object.keys(rows[0]) : [];
            resolve({
              rows,
              rowCount: rows.length,
              fields,
              executionTime: 0,
            });
          }
        });
      } else {
        db.run(query, params, function (err) {
          if (err) {
            reject(err);
          } else {
            resolve({
              rows: [],
              rowCount: this.changes,
              executionTime: 0,
            });
          }
        });
      }
    });
  }

  /**
   * Get SQLite schema
   */
  private async getSQLiteSchema(connectionId: string): Promise<DatabaseSchema> {
    const db = this.sqliteConnections.get(connectionId);
    if (!db) {
      throw new Error('SQLite connection not found');
    }

    // Get all tables
    const tablesResult = await this.executeSQLiteQuery(
      db,
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    );

    const tables: TableSchema[] = [];

    for (const tableRow of tablesResult.rows) {
      const tableName = tableRow.name;

      // Get columns
      const columnsResult = await this.executeSQLiteQuery(db, `PRAGMA table_info(${tableName})`);
      const columns: ColumnSchema[] = columnsResult.rows.map((col: any) => ({
        name: col.name,
        type: col.type,
        nullable: col.notnull === 0,
        primaryKey: col.pk === 1,
        defaultValue: col.dflt_value,
      }));

      // Get indexes
      const indexesResult = await this.executeSQLiteQuery(db, `PRAGMA index_list(${tableName})`);
      const indexes: IndexSchema[] = [];

      for (const indexRow of indexesResult.rows) {
        const indexInfoResult = await this.executeSQLiteQuery(
          db,
          `PRAGMA index_info(${indexRow.name})`
        );
        const indexColumns = indexInfoResult.rows.map((col: any) => col.name);

        indexes.push({
          name: indexRow.name,
          columns: indexColumns,
          unique: indexRow.unique === 1,
        });
      }

      tables.push({
        name: tableName,
        columns,
        indexes,
      });
    }

    return { tables };
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Dispose service
   */
  async dispose(): Promise<void> {
    // Close all connections
    for (const connectionId of this.connections.keys()) {
      try {
        await this.disconnect(connectionId);
      } catch (error) {
        console.error(`Failed to disconnect ${connectionId}:`, error);
      }
    }

    this.connections.clear();
    this.sqliteConnections.clear();

    this.emit('disposed');
  }
}
