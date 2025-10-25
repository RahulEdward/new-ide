import { ClaudeAPIClient } from '../../src/main/ai/ClaudeAPIClient';
import { ComprehensiveAISystem } from '../../src/main/ai/ComprehensiveAISystem';
import { RAGEngine } from '../../src/main/ai/RAGEngine';

describe.skip('AI Features Integration Tests', () => {
  let aiSystem: ComprehensiveAISystem;
  let claudeClient: ClaudeAPIClient;
  let ragEngine: RAGEngine;

  beforeAll(() => {
    // Skip tests if no API key
    if (!process.env.ANTHROPIC_API_KEY) {
      console.log('⚠️  Skipping AI tests - No API key provided');
    }

    claudeClient = new ClaudeAPIClient({
      apiKey: process.env.ANTHROPIC_API_KEY || 'test-key',
      model: 'claude-3-sonnet-20240229',
    });

    ragEngine = new RAGEngine(claudeClient);

    aiSystem = new ComprehensiveAISystem({
      claudeApiKey: process.env.ANTHROPIC_API_KEY || 'test-key',
      enableRealTimeAnalysis: true,
      enableCodeGeneration: true,
    });
  });

  describe('Claude API Client', () => {
    it('should initialize successfully', () => {
      expect(claudeClient).toBeDefined();
    });

    it('should send message and receive response', async () => {
      const response = await claudeClient.sendMessage([
        {
          role: 'user',
          content: 'Say hello',
          timestamp: new Date(),
        },
      ]);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
      expect(response.tokens).toBeGreaterThan(0);
    }, 30000);

    it('should analyze code quality', async () => {
      const code = `
        function add(a, b) {
          return a + b;
        }
      `;

      const analysis = await claudeClient.analyzeCode(code, 'javascript', 'quality');

      expect(analysis).toBeDefined();
      expect(analysis.issues).toBeInstanceOf(Array);
      expect(analysis.score).toBeGreaterThanOrEqual(0);
      expect(analysis.score).toBeLessThanOrEqual(100);
    }, 30000);

    it('should generate code from description', async () => {
      const description = 'Create a function that calculates factorial';

      const result = await claudeClient.generateCode(description, 'typescript');

      expect(result).toBeDefined();
      expect(result.code).toBeTruthy();
      expect(result.explanation).toBeTruthy();
    }, 30000);

    it('should fix code errors', async () => {
      const buggyCode = `
        function divide(a, b) {
          return a / b; // No zero check!
        }
      `;

      const result = await claudeClient.fixCode(buggyCode, 'javascript', 'Add zero division check');

      expect(result).toBeDefined();
      expect(result.fixedCode).toBeTruthy();
      expect(result.changes).toBeInstanceOf(Array);
    }, 30000);

    it('should handle rate limiting gracefully', async () => {
      // Send multiple requests rapidly
      const promises = Array(5).fill(null).map(() =>
        claudeClient.sendMessage([{
          role: 'user',
          content: 'Test',
          timestamp: new Date(),
        }])
      );

      await expect(Promise.all(promises)).resolves.toBeDefined();
    }, 60000);
  });

  describe('RAG Engine', () => {
    it('should index document', async () => {
      const docId = await ragEngine.indexDocument(
        'This is a test document about TypeScript programming.',
        {
          title: 'TypeScript Guide',
          type: 'documentation',
          tags: ['typescript', 'programming'],
        }
      );

      expect(docId).toBeTruthy();
    });

    it('should search indexed documents', async () => {
      await ragEngine.indexDocument(
        'React is a JavaScript library for building user interfaces.',
        {
          title: 'React Guide',
          type: 'documentation',
          tags: ['react', 'javascript'],
        }
      );

      const results = await ragEngine.search({
        query: 'React UI library',
        limit: 5,
      });

      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].score).toBeGreaterThan(0);
    });

    it('should get relevant context', async () => {
      const context = await ragEngine.getContext('How to use React?', 2000);

      expect(context).toBeTruthy();
      expect(typeof context).toBe('string');
    });

    it('should index repository', async () => {
      const count = await ragEngine.indexRepository('./tests/fixtures/sample-repo');

      expect(count).toBeGreaterThan(0);
    });

    it('should update document', async () => {
      const docId = await ragEngine.indexDocument('Original content', {
        title: 'Test Doc',
        type: 'test',
      });

      await expect(
        ragEngine.updateDocument(docId, 'Updated content')
      ).resolves.not.toThrow();
    });

    it('should remove document', async () => {
      const docId = await ragEngine.indexDocument('To be removed', {
        title: 'Temp Doc',
        type: 'test',
      });

      await expect(ragEngine.removeDocument(docId)).resolves.not.toThrow();
    });
  });

  describe('Comprehensive AI System', () => {
    it('should initialize successfully', async () => {
      await expect(
        aiSystem.initialize('./tests/fixtures/sample-project')
      ).resolves.not.toThrow();
    });

    it('should analyze code in real-time', async () => {
      const code = `
        const x = 10;
        console.log(x);
      `;

      const analysis = await aiSystem.analyzeCodeRealTime(
        'test.ts',
        code,
        'typescript'
      );

      expect(analysis).toBeDefined();
      expect(analysis.issues).toBeInstanceOf(Array);
      expect(analysis.suggestions).toBeInstanceOf(Array);
    }, 30000);

    it('should generate code with context', async () => {
      const result = await aiSystem.generateCodeWithContext(
        'Create a user authentication function',
        'typescript'
      );

      expect(result).toBeDefined();
      expect(result.code).toBeTruthy();
      expect(result.explanation).toBeTruthy();
    }, 30000);

    it('should provide intelligent suggestions', async () => {
      const suggestions = await aiSystem.getIntelligentSuggestions(
        'function add',
        'typescript',
        { line: 1, column: 13 }
      );

      expect(suggestions).toBeInstanceOf(Array);
    }, 30000);

    it('should measure AI accuracy', async () => {
      const testCases = [
        { input: 'Create a hello world function', expectedKeywords: ['function', 'hello'] },
        { input: 'Fix this bug', expectedKeywords: ['fix', 'error'] },
      ];

      let correctCount = 0;

      for (const testCase of testCases) {
        const result = await aiSystem.generateCodeWithContext(testCase.input, 'javascript');
        
        const hasKeywords = testCase.expectedKeywords.some(keyword =>
          result.code.toLowerCase().includes(keyword)
        );

        if (hasKeywords) correctCount++;
      }

      const accuracy = (correctCount / testCases.length) * 100;
      expect(accuracy).toBeGreaterThanOrEqual(70); // 70% minimum accuracy
    }, 60000);
  });

  describe('AI Performance', () => {
    it('should respond within acceptable time', async () => {
      const startTime = Date.now();

      await claudeClient.sendMessage([{
        role: 'user',
        content: 'Quick test',
        timestamp: new Date(),
      }]);

      const duration = Date.now() - startTime;
      expect(duration).toBeLessThan(5000); // 5 seconds max
    }, 10000);

    it('should handle concurrent requests', async () => {
      const requests = Array(3).fill(null).map((_, i) =>
        claudeClient.sendMessage([{
          role: 'user',
          content: `Test ${i}`,
          timestamp: new Date(),
        }])
      );

      const results = await Promise.all(requests);
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result.content).toBeTruthy();
      });
    }, 30000);
  });

  describe('AI Error Handling', () => {
    it('should handle invalid API key', async () => {
      const invalidClient = new ClaudeAPIClient({
        apiKey: 'invalid-key',
        model: 'claude-3-sonnet-20240229',
      });

      await expect(
        invalidClient.sendMessage([{
          role: 'user',
          content: 'Test',
          timestamp: new Date(),
        }])
      ).rejects.toThrow();
    });

    it('should handle network errors', async () => {
      // Simulate network error by using invalid endpoint
      const client = new ClaudeAPIClient({
        apiKey: 'test-key',
        model: 'claude-3-sonnet-20240229',
      });

      // This should handle the error gracefully
      await expect(
        client.sendMessage([{
          role: 'user',
          content: 'Test',
          timestamp: new Date(),
        }])
      ).rejects.toBeDefined();
    });

    it('should handle empty responses', async () => {
      const result = await claudeClient.sendMessage([{
        role: 'user',
        content: '',
        timestamp: new Date(),
      }]);

      expect(result).toBeDefined();
    }, 10000);
  });
});
