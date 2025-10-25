import { EventEmitter } from 'events';
import * as os from 'os';

export interface PerformanceMetrics {
  startupTime: number;
  memoryUsage: NodeJS.MemoryUsage;
  cpuUsage: NodeJS.CpuUsage;
  fileOperations: {
    reads: number;
    writes: number;
    avgReadTime: number;
    avgWriteTime: number;
  };
  pluginLoadTime: Record<string, number>;
  renderTime: number;
}

export interface PerformanceTarget {
  startupTime: number; // milliseconds
  maxMemory: number; // MB
  maxCpuUsage: number; // percentage
}

export class PerformanceManager extends EventEmitter {
  private metrics: PerformanceMetrics;
  private startTime: number;
  private targets: PerformanceTarget;
  private operationTimes: Map<string, number[]> = new Map();

  constructor() {
    super();
    this.startTime = Date.now();
    this.targets = {
      startupTime: 3000, // 3 seconds
      maxMemory: 300, // 300 MB (30% less than VS Code's ~430MB)
      maxCpuUsage: 50, // 50%
    };

    this.metrics = {
      startupTime: 0,
      memoryUsage: process.memoryUsage(),
      cpuUsage: process.cpuUsage(),
      fileOperations: {
        reads: 0,
        writes: 0,
        avgReadTime: 0,
        avgWriteTime: 0,
      },
      pluginLoadTime: {},
      renderTime: 0,
    };

    this.startMonitoring();
  }

  private startMonitoring(): void {
    // Monitor memory every 5 seconds
    setInterval(() => {
      this.updateMemoryMetrics();
      this.checkPerformanceTargets();
    }, 5000);

    // Monitor CPU every 10 seconds
    setInterval(() => {
      this.updateCPUMetrics();
    }, 10000);
  }

  markStartupComplete(): void {
    this.metrics.startupTime = Date.now() - this.startTime;
    
    console.log(`🚀 Startup completed in ${this.metrics.startupTime}ms`);
    
    if (this.metrics.startupTime < this.targets.startupTime) {
      console.log(`✅ Startup target met! (${this.targets.startupTime}ms)`);
    } else {
      console.warn(`⚠️ Startup slower than target (${this.targets.startupTime}ms)`);
    }

    this.emit('startup-complete', this.metrics.startupTime);
  }

  private updateMemoryMetrics(): void {
    this.metrics.memoryUsage = process.memoryUsage();
    
    const heapUsedMB = this.metrics.memoryUsage.heapUsed / 1024 / 1024;
    
    if (heapUsedMB > this.targets.maxMemory) {
      console.warn(`⚠️ Memory usage high: ${heapUsedMB.toFixed(2)}MB`);
      this.emit('memory-warning', heapUsedMB);
      this.triggerGarbageCollection();
    }
  }

  private updateCPUMetrics(): void {
    this.metrics.cpuUsage = process.cpuUsage();
  }

  private triggerGarbageCollection(): void {
    if (global.gc) {
      console.log('🗑️ Triggering garbage collection...');
      global.gc();
    }
  }

  private checkPerformanceTargets(): void {
    const heapUsedMB = this.metrics.memoryUsage.heapUsed / 1024 / 1024;
    
    if (heapUsedMB < this.targets.maxMemory) {
      this.emit('performance-good', {
        memory: heapUsedMB,
        target: this.targets.maxMemory,
      });
    }
  }

  trackFileOperation(type: 'read' | 'write', duration: number): void {
    if (type === 'read') {
      this.metrics.fileOperations.reads++;
      const times = this.operationTimes.get('read') || [];
      times.push(duration);
      this.operationTimes.set('read', times);
      this.metrics.fileOperations.avgReadTime = 
        times.reduce((a, b) => a + b, 0) / times.length;
    } else {
      this.metrics.fileOperations.writes++;
      const times = this.operationTimes.get('write') || [];
      times.push(duration);
      this.operationTimes.set('write', times);
      this.metrics.fileOperations.avgWriteTime = 
        times.reduce((a, b) => a + b, 0) / times.length;
    }
  }

  trackPluginLoad(pluginId: string, duration: number): void {
    this.metrics.pluginLoadTime[pluginId] = duration;
    
    if (duration > 1000) {
      console.warn(`⚠️ Slow plugin load: ${pluginId} (${duration}ms)`);
      this.emit('slow-plugin', { pluginId, duration });
    }
  }

  trackRenderTime(duration: number): void {
    this.metrics.renderTime = duration;
    
    if (duration > 16) { // 60fps = 16ms per frame
      console.warn(`⚠️ Slow render: ${duration}ms`);
      this.emit('slow-render', duration);
    }
  }

  getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  getMemoryUsageMB(): number {
    return this.metrics.memoryUsage.heapUsed / 1024 / 1024;
  }

  getSystemInfo(): {
    platform: string;
    cpus: number;
    totalMemory: number;
    freeMemory: number;
  } {
    return {
      platform: os.platform(),
      cpus: os.cpus().length,
      totalMemory: os.totalmem() / 1024 / 1024 / 1024, // GB
      freeMemory: os.freemem() / 1024 / 1024 / 1024, // GB
    };
  }

  generateReport(): string {
    const memory = this.getMemoryUsageMB();
    const system = this.getSystemInfo();

    return `
Performance Report
==================

Startup Time: ${this.metrics.startupTime}ms (Target: ${this.targets.startupTime}ms)
Memory Usage: ${memory.toFixed(2)}MB (Target: <${this.targets.maxMemory}MB)

File Operations:
- Reads: ${this.metrics.fileOperations.reads} (Avg: ${this.metrics.fileOperations.avgReadTime.toFixed(2)}ms)
- Writes: ${this.metrics.fileOperations.writes} (Avg: ${this.metrics.fileOperations.avgWriteTime.toFixed(2)}ms)

System Info:
- Platform: ${system.platform}
- CPUs: ${system.cpus}
- Total Memory: ${system.totalMemory.toFixed(2)}GB
- Free Memory: ${system.freeMemory.toFixed(2)}GB

Plugin Load Times:
${Object.entries(this.metrics.pluginLoadTime)
  .map(([id, time]) => `- ${id}: ${time}ms`)
  .join('\n')}
    `.trim();
  }
}

// Singleton instance
export const performanceManager = new PerformanceManager();
