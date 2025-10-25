import { PerformanceManager } from '../../src/main/performance/PerformanceManager';

describe('PerformanceManager', () => {
  let performanceManager: PerformanceManager;

  beforeEach(() => {
    performanceManager = new PerformanceManager();
  });

  describe('initialization', () => {
    it('should create instance successfully', () => {
      expect(performanceManager).toBeDefined();
    });

    it('should have default targets', () => {
      const metrics = performanceManager.getMetrics();
      expect(metrics).toBeDefined();
      expect(metrics.startupTime).toBe(0);
    });
  });

  describe('startup tracking', () => {
    it('should mark startup complete', (done) => {
      setTimeout(() => {
        performanceManager.markStartupComplete();
        const metrics = performanceManager.getMetrics();
        
        expect(metrics.startupTime).toBeGreaterThan(0);
        done();
      }, 10);
    });

    it('should track startup time', () => {
      const startTime = Date.now();
      performanceManager.markStartupComplete();
      const metrics = performanceManager.getMetrics();
      
      expect(metrics.startupTime).toBeLessThan(5000); // Should be fast
    });
  });

  describe('memory tracking', () => {
    it('should get memory usage', () => {
      const memoryMB = performanceManager.getMemoryUsageMB();
      
      expect(memoryMB).toBeGreaterThan(0);
      expect(typeof memoryMB).toBe('number');
    });

    it('should track memory metrics', () => {
      const metrics = performanceManager.getMetrics();
      
      expect(metrics.memoryUsage).toBeDefined();
      expect(metrics.memoryUsage.heapUsed).toBeGreaterThan(0);
    });
  });

  describe('file operation tracking', () => {
    it('should track file read operations', () => {
      performanceManager.trackFileOperation('read', 10);
      const metrics = performanceManager.getMetrics();
      
      expect(metrics.fileOperations.reads).toBe(1);
      expect(metrics.fileOperations.avgReadTime).toBe(10);
    });

    it('should track file write operations', () => {
      performanceManager.trackFileOperation('write', 15);
      const metrics = performanceManager.getMetrics();
      
      expect(metrics.fileOperations.writes).toBe(1);
      expect(metrics.fileOperations.avgWriteTime).toBe(15);
    });

    it('should calculate average times', () => {
      performanceManager.trackFileOperation('read', 10);
      performanceManager.trackFileOperation('read', 20);
      performanceManager.trackFileOperation('read', 30);
      
      const metrics = performanceManager.getMetrics();
      expect(metrics.fileOperations.avgReadTime).toBe(20);
    });
  });

  describe('plugin load tracking', () => {
    it('should track plugin load time', () => {
      performanceManager.trackPluginLoad('test-plugin', 250);
      const metrics = performanceManager.getMetrics();
      
      expect(metrics.pluginLoadTime['test-plugin']).toBe(250);
    });

    it('should emit slow plugin warning', (done) => {
      performanceManager.on('slow-plugin', (data) => {
        expect(data.pluginId).toBe('slow-plugin');
        expect(data.duration).toBeGreaterThan(1000);
        done();
      });

      performanceManager.trackPluginLoad('slow-plugin', 1500);
    });
  });

  describe('render tracking', () => {
    it('should track render time', () => {
      performanceManager.trackRenderTime(12);
      const metrics = performanceManager.getMetrics();
      
      expect(metrics.renderTime).toBe(12);
    });

    it('should emit slow render warning', (done) => {
      performanceManager.on('slow-render', (duration) => {
        expect(duration).toBeGreaterThan(16);
        done();
      });

      performanceManager.trackRenderTime(20);
    });
  });

  describe('system info', () => {
    it('should get system information', () => {
      const info = performanceManager.getSystemInfo();
      
      expect(info.platform).toBeDefined();
      expect(info.cpus).toBeGreaterThan(0);
      expect(info.totalMemory).toBeGreaterThan(0);
      expect(info.freeMemory).toBeGreaterThan(0);
    });
  });

  describe('performance report', () => {
    it('should generate performance report', () => {
      performanceManager.markStartupComplete();
      performanceManager.trackFileOperation('read', 10);
      performanceManager.trackPluginLoad('test-plugin', 250);
      
      const report = performanceManager.generateReport();
      
      expect(report).toContain('Performance Report');
      expect(report).toContain('Startup Time');
      expect(report).toContain('Memory Usage');
      expect(report).toContain('File Operations');
    });
  });
});
