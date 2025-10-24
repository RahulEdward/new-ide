import * as pty from 'node-pty';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

export interface TerminalOptions {
  shell?: string;
  cwd?: string;
  env?: { [key: string]: string };
  cols?: number;
  rows?: number;
}

export interface Terminal {
  id: string;
  pty: pty.IPty;
  options: TerminalOptions;
}

export class TerminalService extends EventEmitter {
  private terminals: Map<string, Terminal> = new Map();

  async createTerminal(options: TerminalOptions = {}): Promise<string> {
    const terminalId = uuidv4();
    
    const defaultOptions: TerminalOptions = {
      shell: process.platform === 'win32' ? 'powershell.exe' : process.env.SHELL || '/bin/bash',
      cwd: options.cwd || process.cwd(),
      env: { ...process.env, ...options.env },
      cols: options.cols || 80,
      rows: options.rows || 24
    };

    try {
      const ptyProcess = pty.spawn(
        defaultOptions.shell!,
        [],
        {
          name: 'xterm-color',
          cols: defaultOptions.cols!,
          rows: defaultOptions.rows!,
          cwd: defaultOptions.cwd,
          env: defaultOptions.env as any
        }
      );

      const terminal: Terminal = {
        id: terminalId,
        pty: ptyProcess,
        options: defaultOptions
      };

      // Set up event handlers
      ptyProcess.onData((data) => {
        this.emit('terminal-data', terminalId, data);
      });

      ptyProcess.onExit(({ exitCode, signal }) => {
        this.emit('terminal-exit', terminalId, exitCode, signal);
        this.terminals.delete(terminalId);
      });

      this.terminals.set(terminalId, terminal);
      
      return terminalId;
    } catch (error) {
      throw new Error(`Failed to create terminal: ${error.message}`);
    }
  }

  async writeToTerminal(terminalId: string, data: string): Promise<void> {
    const terminal = this.terminals.get(terminalId);
    if (!terminal) {
      throw new Error(`Terminal ${terminalId} not found`);
    }

    try {
      terminal.pty.write(data);
    } catch (error) {
      throw new Error(`Failed to write to terminal: ${error.message}`);
    }
  }

  async resizeTerminal(terminalId: string, cols: number, rows: number): Promise<void> {
    const terminal = this.terminals.get(terminalId);
    if (!terminal) {
      throw new Error(`Terminal ${terminalId} not found`);
    }

    try {
      terminal.pty.resize(cols, rows);
      terminal.options.cols = cols;
      terminal.options.rows = rows;
    } catch (error) {
      throw new Error(`Failed to resize terminal: ${error.message}`);
    }
  }

  async killTerminal(terminalId: string): Promise<void> {
    const terminal = this.terminals.get(terminalId);
    if (!terminal) {
      throw new Error(`Terminal ${terminalId} not found`);
    }

    try {
      terminal.pty.kill();
      this.terminals.delete(terminalId);
    } catch (error) {
      throw new Error(`Failed to kill terminal: ${error.message}`);
    }
  }

  getTerminal(terminalId: string): Terminal | undefined {
    return this.terminals.get(terminalId);
  }

  getAllTerminals(): Terminal[] {
    return Array.from(this.terminals.values());
  }

  async executeCommand(command: string, options: TerminalOptions = {}): Promise<{ output: string; exitCode: number }> {
    return new Promise((resolve, reject) => {
      const shell = process.platform === 'win32' ? 'powershell.exe' : '/bin/bash';
      const args = process.platform === 'win32' ? ['-Command', command] : ['-c', command];
      
      const ptyProcess = pty.spawn(shell, args, {
        name: 'xterm-color',
        cols: 80,
        rows: 24,
        cwd: options.cwd || process.cwd(),
        env: { ...process.env, ...options.env } as any
      });

      let output = '';

      ptyProcess.onData((data) => {
        output += data;
      });

      ptyProcess.onExit(({ exitCode }) => {
        resolve({ output, exitCode: exitCode || 0 });
      });

      // Set a timeout for long-running commands
      setTimeout(() => {
        ptyProcess.kill();
        reject(new Error('Command execution timeout'));
      }, 30000); // 30 seconds timeout
    });
  }

  async getRunningProcesses(terminalId: string): Promise<any[]> {
    const terminal = this.terminals.get(terminalId);
    if (!terminal) {
      throw new Error(`Terminal ${terminalId} not found`);
    }

    // This is a placeholder - actual implementation would depend on the platform
    // and would require additional system calls to get process information
    return [];
  }

  cleanup(): void {
    for (const terminal of this.terminals.values()) {
      try {
        terminal.pty.kill();
      } catch (error) {
        console.error(`Error killing terminal ${terminal.id}:`, error);
      }
    }
    this.terminals.clear();
  }
}