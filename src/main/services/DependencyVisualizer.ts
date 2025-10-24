import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface DependencyNode {
  id: string;
  name: string;
  path: string;
  type: 'file' | 'package' | 'module';
  version?: string;
  size?: number;
  dependencies: string[];
  dependents: string[];
  circular?: boolean;
}

export interface DependencyGraph {
  nodes: Map<string, DependencyNode>;
  edges: DependencyEdge[];
  circular: string[][];
  orphans: string[];
  stats: DependencyStats;
}

export interface DependencyEdge {
  from: string;
  to: string;
  type: 'import' | 'require' | 'dynamic' | 'type';
  weight: number;
}

export interface DependencyStats {
  totalFiles: number;
  totalDependencies: number;
  averageDependencies: number;
  maxDependencies: number;
  circularDependencies: number;
  orphanFiles: number;
}

export interface FileRelationship {
  file: string;
  relatedFiles: RelatedFile[];
  relationshipScore: number;
}

export interface RelatedFile {
  path: string;
  relationshipType: 'imports' | 'imported-by' | 'similar' | 'coupled';
  strength: number;
  reason: string;
}

/**
 * Dependency Visualizer and File Relationship Mapper
 */
export class DependencyVisualizer extends EventEmitter {
  private dependencyGraph: DependencyGraph | null = null;
  private fileRelationships: Map<string, FileRelationship> = new Map();

  constructor() {
    super();
  }

  /**
   * Build dependency graph for project
   */
  async buildDependencyGraph(projectPath: string): Promise<DependencyGraph> {
    try {
      this.emit('graph-building-started', { projectPath });

      const nodes = new Map<string, DependencyNode>();
      const edges: DependencyEdge[] = [];

      // Get all source files
      const files = await this.getSourceFiles(projectPath);

      // Analyze each file
      for (const file of files) {
        const node = await this.analyzeFile(file, projectPath);
        nodes.set(node.id, node);

        // Create edges
        for (const dep of node.dependencies) {
          edges.push({
            from: node.id,
            to: dep,
            type: 'import',
            weight: 1,
          });
        }
      }

      // Update dependents
      for (const edge of edges) {
        const targetNode = nodes.get(edge.to);
        if (targetNode && !targetNode.dependents.includes(edge.from)) {
          targetNode.dependents.push(edge.from);
        }
      }

      // Detect circular dependencies
      const circular = this.detectCircularDependencies(nodes, edges);

      // Find orphan files
      const orphans = this.findOrphanFiles(nodes);

      // Calculate statistics
      const stats = this.calculateStats(nodes, edges, circular, orphans);

      const graph: DependencyGraph = {
        nodes,
        edges,
        circular,
        orphans,
        stats,
      };

      this.dependencyGraph = graph;
      this.emit('graph-building-completed', graph);

      return graph;
    } catch (error: any) {
      this.emit('graph-building-error', error);
      throw new Error(`Dependency graph building failed: ${error.message}`);
    }
  }

  /**
   * Map file relationships
   */
  async mapFileRelationships(projectPath: string): Promise<Map<string, FileRelationship>> {
    try {
      this.emit('relationship-mapping-started', { projectPath });

      if (!this.dependencyGraph) {
        await this.buildDependencyGraph(projectPath);
      }

      const relationships = new Map<string, FileRelationship>();

      for (const [fileId, node] of this.dependencyGraph!.nodes.entries()) {
        const relatedFiles = await this.findRelatedFiles(node, this.dependencyGraph!);
        
        const relationship: FileRelationship = {
          file: node.path,
          relatedFiles,
          relationshipScore: this.calculateRelationshipScore(relatedFiles),
        };

        relationships.set(fileId, relationship);
      }

      this.fileRelationships = relationships;
      this.emit('relationship-mapping-completed', relationships);

      return relationships;
    } catch (error: any) {
      this.emit('relationship-mapping-error', error);
      throw new Error(`File relationship mapping failed: ${error.message}`);
    }
  }

  /**
   * Get dependency path between two files
   */
  getDependencyPath(fromFile: string, toFile: string): string[] | null {
    if (!this.dependencyGraph) return null;

    const visited = new Set<string>();
    const queue: Array<{ node: string; path: string[] }> = [
      { node: fromFile, path: [fromFile] },
    ];

    while (queue.length > 0) {
      const { node, path } = queue.shift()!;

      if (node === toFile) {
        return path;
      }

      if (visited.has(node)) continue;
      visited.add(node);

      const currentNode = this.dependencyGraph.nodes.get(node);
      if (!currentNode) continue;

      for (const dep of currentNode.dependencies) {
        if (!visited.has(dep)) {
          queue.push({ node: dep, path: [...path, dep] });
        }
      }
    }

    return null;
  }

  /**
   * Get files that depend on a specific file
   */
  getDependents(filePath: string): string[] {
    if (!this.dependencyGraph) return [];

    const node = this.dependencyGraph.nodes.get(filePath);
    return node ? node.dependents : [];
  }

  /**
   * Get files that a specific file depends on
   */
  getDependencies(filePath: string): string[] {
    if (!this.dependencyGraph) return [];

    const node = this.dependencyGraph.nodes.get(filePath);
    return node ? node.dependencies : [];
  }

  /**
   * Analyze a single file
   */
  private async analyzeFile(filePath: string, projectRoot: string): Promise<DependencyNode> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const stats = await fs.stat(filePath);
      const relativePath = path.relative(projectRoot, filePath);

      const dependencies = this.extractDependencies(content, filePath, projectRoot);

      return {
        id: relativePath,
        name: path.basename(filePath),
        path: filePath,
        type: 'file',
        size: stats.size,
        dependencies,
        dependents: [],
      };
    } catch (error) {
      return {
        id: filePath,
        name: path.basename(filePath),
        path: filePath,
        type: 'file',
        dependencies: [],
        dependents: [],
      };
    }
  }

  /**
   * Extract dependencies from file content
   */
  private extractDependencies(content: string, filePath: string, projectRoot: string): string[] {
    const dependencies: string[] = [];

    // ES6 imports
    const importRegex = /import\s+.*?\s+from\s+['"](.+?)['"]/g;
    let match;
    while ((match = importRegex.exec(content)) !== null) {
      const dep = this.resolveDependency(match[1], filePath, projectRoot);
      if (dep) dependencies.push(dep);
    }

    // CommonJS require
    const requireRegex = /require\(['"](.+?)['"]\)/g;
    while ((match = requireRegex.exec(content)) !== null) {
      const dep = this.resolveDependency(match[1], filePath, projectRoot);
      if (dep) dependencies.push(dep);
    }

    // Dynamic imports
    const dynamicImportRegex = /import\(['"](.+?)['"]\)/g;
    while ((match = dynamicImportRegex.exec(content)) !== null) {
      const dep = this.resolveDependency(match[1], filePath, projectRoot);
      if (dep) dependencies.push(dep);
    }

    return [...new Set(dependencies)];
  }

  /**
   * Resolve dependency path
   */
  private resolveDependency(importPath: string, fromFile: string, projectRoot: string): string | null {
    // Skip node_modules
    if (!importPath.startsWith('.')) {
      return null;
    }

    const fromDir = path.dirname(fromFile);
    const resolved = path.resolve(fromDir, importPath);

    // Try with common extensions
    const extensions = ['', '.ts', '.tsx', '.js', '.jsx'];
    for (const ext of extensions) {
      const fullPath = resolved + ext;
      const relativePath = path.relative(projectRoot, fullPath);
      if (relativePath && !relativePath.startsWith('..')) {
        return relativePath;
      }
    }

    return null;
  }

  /**
   * Detect circular dependencies
   */
  private detectCircularDependencies(
    nodes: Map<string, DependencyNode>,
    edges: DependencyEdge[]
  ): string[][] {
    const circular: string[][] = [];
    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    const dfs = (nodeId: string, path: string[]): void => {
      visited.add(nodeId);
      recursionStack.add(nodeId);
      path.push(nodeId);

      const node = nodes.get(nodeId);
      if (!node) return;

      for (const dep of node.dependencies) {
        if (!visited.has(dep)) {
          dfs(dep, [...path]);
        } else if (recursionStack.has(dep)) {
          // Found circular dependency
          const cycleStart = path.indexOf(dep);
          const cycle = path.slice(cycleStart);
          circular.push([...cycle, dep]);
        }
      }

      recursionStack.delete(nodeId);
    };

    for (const nodeId of nodes.keys()) {
      if (!visited.has(nodeId)) {
        dfs(nodeId, []);
      }
    }

    return circular;
  }

  /**
   * Find orphan files (no dependencies and no dependents)
   */
  private findOrphanFiles(nodes: Map<string, DependencyNode>): string[] {
    const orphans: string[] = [];

    for (const [id, node] of nodes.entries()) {
      if (node.dependencies.length === 0 && node.dependents.length === 0) {
        orphans.push(id);
      }
    }

    return orphans;
  }

  /**
   * Calculate dependency statistics
   */
  private calculateStats(
    nodes: Map<string, DependencyNode>,
    edges: DependencyEdge[],
    circular: string[][],
    orphans: string[]
  ): DependencyStats {
    const depCounts = Array.from(nodes.values()).map(n => n.dependencies.length);
    const totalDeps = depCounts.reduce((sum, count) => sum + count, 0);

    return {
      totalFiles: nodes.size,
      totalDependencies: edges.length,
      averageDependencies: nodes.size > 0 ? totalDeps / nodes.size : 0,
      maxDependencies: Math.max(...depCounts, 0),
      circularDependencies: circular.length,
      orphanFiles: orphans.length,
    };
  }

  /**
   * Find related files
   */
  private async findRelatedFiles(
    node: DependencyNode,
    graph: DependencyGraph
  ): Promise<RelatedFile[]> {
    const related: RelatedFile[] = [];

    // Direct imports
    for (const dep of node.dependencies) {
      const depNode = graph.nodes.get(dep);
      if (depNode) {
        related.push({
          path: depNode.path,
          relationshipType: 'imports',
          strength: 1.0,
          reason: 'Direct import',
        });
      }
    }

    // Imported by
    for (const dependent of node.dependents) {
      const depNode = graph.nodes.get(dependent);
      if (depNode) {
        related.push({
          path: depNode.path,
          relationshipType: 'imported-by',
          strength: 0.8,
          reason: 'Imported by this file',
        });
      }
    }

    // Similar files (same directory, similar name)
    const nodeDir = path.dirname(node.path);
    const nodeName = path.basename(node.path, path.extname(node.path));

    for (const [id, otherNode] of graph.nodes.entries()) {
      if (id === node.id) continue;

      const otherDir = path.dirname(otherNode.path);
      const otherName = path.basename(otherNode.path, path.extname(otherNode.path));

      if (otherDir === nodeDir && this.areSimilarNames(nodeName, otherName)) {
        related.push({
          path: otherNode.path,
          relationshipType: 'similar',
          strength: 0.6,
          reason: 'Similar name in same directory',
        });
      }
    }

    // Highly coupled (share many dependencies)
    const sharedDeps = this.findSharedDependencies(node, graph);
    for (const [otherId, count] of sharedDeps.entries()) {
      if (count >= 3) {
        const otherNode = graph.nodes.get(otherId);
        if (otherNode) {
          related.push({
            path: otherNode.path,
            relationshipType: 'coupled',
            strength: Math.min(1.0, count / 5),
            reason: `Shares ${count} dependencies`,
          });
        }
      }
    }

    return related;
  }

  /**
   * Find shared dependencies
   */
  private findSharedDependencies(
    node: DependencyNode,
    graph: DependencyGraph
  ): Map<string, number> {
    const shared = new Map<string, number>();
    const nodeDeps = new Set(node.dependencies);

    for (const [id, otherNode] of graph.nodes.entries()) {
      if (id === node.id) continue;

      let sharedCount = 0;
      for (const dep of otherNode.dependencies) {
        if (nodeDeps.has(dep)) {
          sharedCount++;
        }
      }

      if (sharedCount > 0) {
        shared.set(id, sharedCount);
      }
    }

    return shared;
  }

  /**
   * Check if two names are similar
   */
  private areSimilarNames(name1: string, name2: string): boolean {
    const n1 = name1.toLowerCase();
    const n2 = name2.toLowerCase();

    // Check for common patterns
    if (n1.includes(n2) || n2.includes(n1)) return true;
    if (n1.replace(/test|spec/, '') === n2.replace(/test|spec/, '')) return true;
    if (n1.replace(/\.test|\.spec/, '') === n2) return true;

    return false;
  }

  /**
   * Calculate relationship score
   */
  private calculateRelationshipScore(relatedFiles: RelatedFile[]): number {
    if (relatedFiles.length === 0) return 0;

    const totalStrength = relatedFiles.reduce((sum, rf) => sum + rf.strength, 0);
    return Math.min(100, (totalStrength / relatedFiles.length) * 100);
  }

  /**
   * Get source files
   */
  private async getSourceFiles(dirPath: string, files: string[] = []): Promise<string[]> {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);

        if (entry.name.startsWith('.') || entry.name === 'node_modules') {
          continue;
        }

        if (entry.isDirectory()) {
          await this.getSourceFiles(fullPath, files);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name);
          if (['.ts', '.tsx', '.js', '.jsx'].includes(ext)) {
            files.push(fullPath);
          }
        }
      }

      return files;
    } catch (error) {
      return files;
    }
  }

  /**
   * Export graph as JSON
   */
  exportGraph(): string | null {
    if (!this.dependencyGraph) return null;

    const exportData = {
      nodes: Array.from(this.dependencyGraph.nodes.values()),
      edges: this.dependencyGraph.edges,
      circular: this.dependencyGraph.circular,
      orphans: this.dependencyGraph.orphans,
      stats: this.dependencyGraph.stats,
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Get current graph
   */
  getGraph(): DependencyGraph | null {
    return this.dependencyGraph;
  }

  /**
   * Get file relationships
   */
  getRelationships(): Map<string, FileRelationship> {
    return this.fileRelationships;
  }
}
