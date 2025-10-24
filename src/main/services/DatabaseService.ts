import * as sqlite3 from 'sqlite3';
import { EventEmitter } from 'events';
import * as path from 'path';

export interface DatabaseConnection {
  id: string;
  type: 'sqlite' | 'mysql' | 'postgresql';
  connectionString: string;
  database?: sqlite3.Database;
  isConnected: boolean;
}

export interface QueryResult {
  columns: string[];
  rows: any[];
  rowCount: number;
  executionTime: number;
}

export interface TableInfo {
  name: string;
  columns: ColumnInfo[];
  rowCount: number;
}

export interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
  primaryKey: boolean;
  defaultValue?: any;
}

export class DatabaseService extends EventEmitter {
  private connections: Map<string, DatabaseConnection> = new Map();
  private activeConnectionId: string | null = null;

  async connect(connectionString: string, type: 'sqlite' | 'mysql' | 'postgresql' = 'sqlite'): Promise<string> {
    const connectionId = `${type}_${Date.now()}`;
    
    try {
      if (type === 'sqlite') {
        return await this.connectSQLite(connectionId, connectionString);
      } else {
        throw new Error(`Database type ${type} not yet implemented`);
      }
    } catch (error) {
      throw new Error(`Failed to connect to database: ${error.message}`);
    }
  }

  private async connectSQLite(connectionId: string, filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(filePath, (err) => {
        if (err) {
          reject(new Error(`SQLite connection failed: ${err.message}`));
          return;
        }

        const connection: DatabaseConnection = {
          id: connectionId,
          type: 'sqlite',
          connectionString: filePath,
          database: db,
          isConnected: true
        };

        this.connections.set(connectionId, connection);
        this.activeConnectionId = connectionId;
        
        this.emit('connected', connectionId, filePath);
        resolve(connectionId);
      });
    });
  }

  async disconnect(connectionId: string): Promise<void> {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      throw new Error(`Connection ${connectionId} not found`);
    }

    return new Promise((resolve, reject) => {
      if (connection.database) {
        connection.database.close((err) => {
          if (err) {
            reject(new Error(`Failed to close database: ${err.message}`));
            return;
          }

          connection.isConnected = false;
          this.connections.delete(connectionId);
          
          if (this.activeConnectionId === connectionId) {
            this.activeConnectionId = null;
          }

          this.emit('disconnected', connectionId);
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  async executeQuery(query: string, params: any[] = [], connectionId?: string): Promise<QueryResult> {
    const connId = connectionId || this.activeConnectionId;
    if (!connId) {
      throw new Error('No active database connection');
    }

    const connection = this.connections.get(connId);
    if (!connection || !connection.isConnected || !connection.database) {
      throw new Error('Database connection not available');
    }

    const startTime = Date.now();

    return new Promise((resolve, reject) => {
      const db = connection.database!;
      
      // Determine if it's a SELECT query or modification query
      const isSelect = query.trim().toLowerCase().startsWith('select');
      
      if (isSelect) {
        db.all(query, params, (err, rows) => {
          if (err) {
            reject(new Error(`Query execution failed: ${err.message}`));
            return;
          }

          const executionTime = Date.now() - startTime;
          const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
          
          const result: QueryResult = {
            columns,
            rows,
            rowCount: rows.length,
            executionTime
          };

          this.emit('query-executed', connId, query, result);
          resolve(result);
        });
      } else {
        db.run(query, params, function(err) {
          if (err) {
            reject(new Error(`Query execution failed: ${err.message}`));
            return;
          }

          const executionTime = Date.now() - startTime;
          const result: QueryResult = {
            columns: [],
            rows: [],
            rowCount: this.changes,
            executionTime
          };

          resolve(result);
        });
      }
    });
  }

  async getTables(connectionId?: string): Promise<TableInfo[]> {
    const connId = connectionId || this.activeConnectionId;
    if (!connId) {
      throw new Error('No active database connection');
    }

    const connection = this.connections.get(connId);
    if (!connection || connection.type !== 'sqlite') {
      throw new Error('Only SQLite is currently supported');
    }

    try {
      // Get table names
      const tablesResult = await this.executeQuery(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
        [],
        connId
      );

      const tables: TableInfo[] = [];

      for (const tableRow of tablesResult.rows) {
        const tableName = tableRow.name;
        
        // Get column information
        const columnsResult = await this.executeQuery(
          `PRAGMA table_info(${tableName})`,
          [],
          connId
        );

        const columns: ColumnInfo[] = columnsResult.rows.map(col => ({
          name: col.name,
          type: col.type,
          nullable: col.notnull === 0,
          primaryKey: col.pk === 1,
          defaultValue: col.dflt_value
        }));

        // Get row count
        const countResult = await this.executeQuery(
          `SELECT COUNT(*) as count FROM ${tableName}`,
          [],
          connId
        );
        const rowCount = countResult.rows[0]?.count || 0;

        tables.push({
          name: tableName,
          columns,
          rowCount
        });
      }

      return tables;
    } catch (error) {
      throw new Error(`Failed to get tables: ${error.message}`);
    }
  }

  async getTableData(tableName: string, limit: number = 100, offset: number = 0, connectionId?: string): Promise<QueryResult> {
    const query = `SELECT * FROM ${tableName} LIMIT ${limit} OFFSET ${offset}`;
    return this.executeQuery(query, [], connectionId);
  }

  async createTable(tableName: string, columns: ColumnInfo[], connectionId?: string): Promise<void> {
    const columnDefinitions = columns.map(col => {
      let def = `${col.name} ${col.type}`;
      if (col.primaryKey) def += ' PRIMARY KEY';
      if (!col.nullable) def += ' NOT NULL';
      if (col.defaultValue !== undefined) def += ` DEFAULT ${col.defaultValue}`;
      return def;
    }).join(', ');

    const query = `CREATE TABLE ${tableName} (${columnDefinitions})`;
    await this.executeQuery(query, [], connectionId);
  }

  async dropTable(tableName: string, connectionId?: string): Promise<void> {
    const query = `DROP TABLE ${tableName}`;
    await this.executeQuery(query, [], connectionId);
  }

  async exportData(tableName: string, format: 'json' | 'csv' = 'json', connectionId?: string): Promise<string> {
    const data = await this.executeQuery(`SELECT * FROM ${tableName}`, [], connectionId);
    
    if (format === 'json') {
      return JSON.stringify(data.rows, null, 2);
    } else if (format === 'csv') {
      if (data.rows.length === 0) return '';
      
      const headers = data.columns.join(',');
      const rows = data.rows.map(row => 
        data.columns.map(col => {
          const value = row[col];
          return typeof value === 'string' ? `"${value.replace(/"/g, '""')}"` : value;
        }).join(',')
      );
      
      return [headers, ...rows].join('\n');
    }
    
    throw new Error(`Unsupported export format: ${format}`);
  }

  getActiveConnection(): DatabaseConnection | null {
    if (!this.activeConnectionId) return null;
    return this.connections.get(this.activeConnectionId) || null;
  }

  getAllConnections(): DatabaseConnection[] {
    return Array.from(this.connections.values());
  }

  setActiveConnection(connectionId: string): void {
    if (!this.connections.has(connectionId)) {
      throw new Error(`Connection ${connectionId} not found`);
    }
    this.activeConnectionId = connectionId;
    this.emit('active-connection-changed', connectionId);
  }

  cleanup(): void {
    for (const connection of this.connections.values()) {
      if (connection.database && connection.isConnected) {
        connection.database.close();
      }
    }
    this.connections.clear();
    this.activeConnectionId = null;
  }
}