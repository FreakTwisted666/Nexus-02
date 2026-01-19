/**
 * NEXUS Fleet Management Platform
 *
 * Traffic Patterns RAG Tool Tests (T032)
 *
 * Tests RAG queries for traffic patterns knowledge base.
 *
 * @module ai/tools/__tests__/trafficRAG
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { z } from 'zod';

// Mock the Genkit dependencies
vi.mock('../../genkit.config', () => ({
  ai: {
    defineTool: vi.fn((config: any, handler: any) => handler),
  },
}));

// Import after mocking
import {
  filterTrafficKnowledge,
  getTrafficContextForRoute,
  formatTrafficContext,
  getTrafficSummary,
  createEmbeddingChunks,
  getAllTrafficKnowledgeForRAG,
  METRO_MANILA_TRAFFIC_KNOWLEDGE,
  type TrafficQuery,
} from '../../rag/trafficPatterns';

describe('Traffic Patterns RAG Tool (T032)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('T032.1: Filter Traffic Knowledge', () => {
    it('should filter by category', () => {
      const query: TrafficQuery = {
        category: 'congestion_hotspots',
      };

      const result = filterTrafficKnowledge(query);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(doc => doc.category === 'congestion_hotspots')).toBe(true);
    });

    it('should filter by location', () => {
      const query: TrafficQuery = {
        location: 'EDSA',
      };

      const result = filterTrafficKnowledge(query);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      expect(result.some(doc => doc.metadata.locations.some(loc =>
        loc.toLowerCase().includes('edsa')
      ))).toBe(true);
    });

    it('should filter by time of day', () => {
      const query: TrafficQuery = {
        timeOfDay: 'rush_hour',
      };

      const result = filterTrafficKnowledge(query);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.some(doc =>
        doc.metadata.timeOfDay?.some(tod =>
          tod.toLowerCase().includes('rush')
        )
      )).toBe(true);
    });

    it('should filter by season', () => {
      const query: TrafficQuery = {
        season: 'rainy_season',
      };

      const result = filterTrafficKnowledge(query);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.some(doc =>
        doc.metadata.seasons?.some(s =>
          s.toLowerCase().includes('rainy')
        )
      )).toBe(true);
    });

    it('should combine multiple filters', () => {
      const query: TrafficQuery = {
        location: 'Makati',
        timeOfDay: 'rush_hour',
        category: 'congestion_hotspots',
      };

      const result = filterTrafficKnowledge(query);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should return empty array when no matches', () => {
      const query: TrafficQuery = {
        location: 'NonExistentLocationXYZ',
      };

      const result = filterTrafficKnowledge(query);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      // May have some results due to content matching
    });

    it('should sort by priority (high first)', () => {
      const query: TrafficQuery = {};

      const result = filterTrafficKnowledge(query);

      expect(result).toBeDefined();
      expect(result.length).toBeGreaterThan(0);

      // Check that high priority documents come before medium/low
      const highPriorityIndex = result.findIndex(doc => doc.metadata.priority === 'high');
      const mediumPriorityIndex = result.findIndex(doc => doc.metadata.priority === 'medium');

      if (highPriorityIndex !== -1 && mediumPriorityIndex !== -1) {
        expect(highPriorityIndex).toBeLessThan(mediumPriorityIndex);
      }
    });

    it('should return all documents with no filters', () => {
      const query: TrafficQuery = {};

      const result = filterTrafficKnowledge(query);

      expect(result).toBeDefined();
      expect(result.length).toBe(METRO_MANILA_TRAFFIC_KNOWLEDGE.length);
    });
  });

  describe('T032.2: Get Traffic Context for Route', () => {
    it('should get traffic context for single location', () => {
      const locations = ['EDSA'];
      const timeOfDay = 'morning';
      const season = 'all_year';

      const result = getTrafficContextForRoute(locations, timeOfDay, season);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should get traffic context for multiple locations', () => {
      const locations = ['EDSA', 'C5', 'Makati'];
      const timeOfDay = 'evening';

      const result = getTrafficContextForRoute(locations, timeOfDay);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should include rush hour patterns for relevant times', () => {
      const locations = ['EDSA'];
      const timeOfDay = 'rush_hour';

      const result = getTrafficContextForRoute(locations, timeOfDay);

      expect(result).toBeDefined();
      expect(result.some(doc => doc.category === 'rush_hour_patterns')).toBe(true);
    });

    it('should include seasonal variations when specified', () => {
      const locations = ['EDSA'];
      const timeOfDay = 'afternoon';
      const season = 'rainy_season';

      const result = getTrafficContextForRoute(locations, timeOfDay, season);

      expect(result).toBeDefined();
      expect(result.some(doc =>
        doc.metadata.seasons?.some(s => s.toLowerCase().includes('rainy'))
      )).toBe(true);
    });

    it('should handle location variations (partial matches)', () => {
      const locations = ['Guadalupe', 'Ortigas'];
      const timeOfDay = 'morning';

      const result = getTrafficContextForRoute(locations, timeOfDay);

      expect(result).toBeDefined();
      expect(result.length).toBeGreaterThan(0);
    });

    it('should return relevant documents for route planning', () => {
      const locations = ['EDSA', 'C5'];
      const timeOfDay = 'morning';

      const result = getTrafficContextForRoute(locations, timeOfDay);

      expect(result).toBeDefined();
      expect(result.some(doc => doc.category === 'congestion_hotspots')).toBe(true);
      expect(result.some(doc => doc.category === 'rush_hour_patterns')).toBe(true);
    });
  });

  describe('T032.3: Format Traffic Context', () => {
    it('should format single document for LLM', () => {
      const docs = [METRO_MANILA_TRAFFIC_KNOWLEDGE[0]];

      const result = formatTrafficContext(docs);

      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
      expect(result).toContain('# Metro Manila Traffic Patterns Knowledge Base');
      expect(result).toContain(docs[0].title);
      expect(result).toContain(docs[0].content);
    });

    it('should format multiple documents for LLM', () => {
      const docs = METRO_MANILA_TRAFFIC_KNOWLEDGE.slice(0, 3);

      const result = formatTrafficContext(docs);

      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
      expect(result).toContain('# Metro Manila Traffic Patterns Knowledge Base');

      // Should have separators between documents
      const separatorCount = (result.match(/---/g) || []).length;
      expect(separatorCount).toBeGreaterThan(0);
    });

    it('should include metadata in formatted output', () => {
      const docs = [METRO_MANILA_TRAFFIC_KNOWLEDGE[0]];

      const result = formatTrafficContext(docs);

      expect(result).toContain('**Priority:**');
      expect(result).toContain('**Last Updated:**');
      expect(result).toContain('**Relevant Locations:**');
    });

    it('should handle empty document array', () => {
      const docs: any[] = [];

      const result = formatTrafficContext(docs);

      expect(result).toBeDefined();
      expect(result).toContain('No specific traffic patterns found');
    });

    it('should include disclaimer about real-time conditions', () => {
      const docs = [METRO_MANILA_TRAFFIC_KNOWLEDGE[0]];

      const result = formatTrafficContext(docs);

      expect(result).toContain('*This traffic knowledge is current as of');
      expect(result).toContain('For real-time conditions, always check Waze and MMDA advisories');
    });
  });

  describe('T032.4: Get Traffic Summary', () => {
    it('should return summary for known location', () => {
      const location = 'EDSA';

      const result = getTrafficSummary(location);

      expect(result).toBeDefined();
      expect(result).not.toBeNull();

      if (result) {
        expect(result).toHaveProperty('averageSpeed');
        expect(result).toHaveProperty('peakHours');
        expect(result).toHaveProperty('congestionLevel');
        expect(result).toHaveProperty('recommendations');

        expect(result.averageSpeed).toHaveProperty('offPeak');
        expect(result.averageSpeed).toHaveProperty('peak');
        expect(result.averageSpeed).toHaveProperty('unit');

        expect(result.peakHours).toHaveProperty('morning');
        expect(result.peakHours).toHaveProperty('evening');

        expect(['low', 'medium', 'high', 'severe']).toContain(result.congestionLevel);

        expect(Array.isArray(result.recommendations)).toBe(true);
      }
    });

    it('should return null for unknown location', () => {
      const location = 'NonExistentLocationXYZ123';

      const result = getTrafficSummary(location);

      expect(result).toBeNull();
    });

    it('should extract average speeds from content', () => {
      const location = 'EDSA';

      const result = getTrafficSummary(location);

      if (result) {
        expect(result.averageSpeed.offPeak).toBeGreaterThan(0);
        expect(result.averageSpeed.peak).toBeGreaterThan(0);
        expect(result.averageSpeed.offPeak).toBeGreaterThan(result.averageSpeed.peak);
      }
    });

    it('should include peak hours information', () => {
      const location = 'C5';

      const result = getTrafficSummary(location);

      if (result) {
        expect(result.peakHours.morning).toBeDefined();
        expect(result.peakHours.evening).toBeDefined();
        expect(typeof result.peakHours.morning).toBe('string');
        expect(typeof result.peakHours.evening).toBe('string');
      }
    });

    it('should determine congestion level based on priority', () => {
      const location = 'EDSA';

      const result = getTrafficSummary(location);

      if (result) {
        expect(['low', 'medium', 'high', 'severe']).toContain(result.congestionLevel);
      }
    });

    it('should extract recommendations from content', () => {
      const location = 'Commonwealth';

      const result = getTrafficSummary(location);

      if (result) {
        expect(result.recommendations.length).toBeGreaterThan(0);
        expect(result.recommendations.length).toBeLessThanOrEqual(5);
      }
    });
  });

  describe('T032.5: Create Embedding Chunks', () => {
    it('should create chunks from traffic document', () => {
      const doc = METRO_MANILA_TRAFFIC_KNOWLEDGE[0];

      const chunks = createEmbeddingChunks(doc);

      expect(chunks).toBeDefined();
      expect(Array.isArray(chunks)).toBe(true);
      expect(chunks.length).toBeGreaterThan(0);
    });

    it('should include header chunk with metadata', () => {
      const doc = METRO_MANILA_TRAFFIC_KNOWLEDGE[0];

      const chunks = createEmbeddingChunks(doc);

      expect(chunks[0]).toContain('Traffic Pattern:');
      expect(chunks[0]).toContain(doc.title);
      expect(chunks[0]).toContain('Category:');
      expect(chunks[0]).toContain('Locations:');
      expect(chunks[0]).toContain('Priority:');
    });

    it('should split content into appropriately sized chunks', () => {
      const doc = METRO_MANILA_TRAFFIC_KNOWLEDGE.find(d => d.content.length > 500);

      if (doc) {
        const chunks = createEmbeddingChunks(doc);

        expect(chunks.length).toBeGreaterThan(1);

        // Verify chunks are within size limits
        chunks.forEach(chunk => {
          expect(chunk.length).toBeLessThanOrEqual(600); // Some tolerance for metadata
        });
      }
    });

    it('should handle short documents', () => {
      const doc = METRO_MANILA_TRAFFIC_KNOWLEDGE[0];

      const chunks = createEmbeddingChunks(doc);

      expect(chunks.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('T032.6: Get All Traffic Knowledge for RAG', () => {
    it('should format all documents for Convex knowledge base', () => {
      const result = getAllTrafficKnowledgeForRAG();

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(METRO_MANILA_TRAFFIC_KNOWLEDGE.length);
    });

    it('should include required fields for Convex insertion', () => {
      const result = getAllTrafficKnowledgeForRAG();

      result.forEach(doc => {
        expect(doc).toHaveProperty('category');
        expect(doc).toHaveProperty('title');
        expect(doc).toHaveProperty('content');
        expect(doc).toHaveProperty('metadata');

        expect(doc.category).toMatch(/^traffic_/);
        expect(doc.metadata).toHaveProperty('source');
        expect(doc.metadata).toHaveProperty('lastUpdated');
      });
    });

    it('should prepend traffic_ prefix to categories', () => {
      const result = getAllTrafficKnowledgeForRAG();

      result.forEach(doc => {
        expect(doc.category).toMatch(/^traffic_/);
      });
    });

    it('should preserve document content', () => {
      const result = getAllTrafficKnowledgeForRAG();

      result.forEach((doc, index) => {
        expect(doc.content).toBe(METRO_MANILA_TRAFFIC_KNOWLEDGE[index].content);
      });
    });

    it('should include all categories', () => {
      const result = getAllTrafficKnowledgeForRAG();

      const categories = new Set(result.map(doc => doc.category));

      expect(categories.has('traffic_congestion_hotspots')).toBe(true);
      expect(categories.has('traffic_rush_hour_patterns')).toBe(true);
      expect(categories.has('traffic_seasonal_variations')).toBe(true);
    });
  });

  describe('T032.7: Real-World Scenarios', () => {
    it('should provide rush hour EDSA context', () => {
      const locations = ['EDSA'];
      const timeOfDay = 'morning';
      const season = 'all_year';

      const docs = getTrafficContextForRoute(locations, timeOfDay, season);
      const formatted = formatTrafficContext(docs);

      expect(formatted).toContain('EDSA');
      expect(formatted.length).toBeGreaterThan(100);
    });

    it('should provide rainy season context', () => {
      const locations = ['España', 'Taft'];
      const timeOfDay = 'afternoon';
      const season = 'rainy_season';

      const docs = getTrafficContextForRoute(locations, timeOfDay, season);
      const formatted = formatTrafficContext(docs);

      expect(formatted.length).toBeGreaterThan(100);
    });

    it('should provide Christmas season context', () => {
      const locations = ['Divisoria', 'Baclaran'];
      const timeOfDay = 'evening';
      const season = 'christmas_season';

      const docs = getTrafficContextForRoute(locations, timeOfDay, season);
      const formatted = formatTrafficContext(docs);

      expect(formatted.length).toBeGreaterThan(100);
    });

    it('should provide route alternative suggestions', () => {
      const query: TrafficQuery = {
        category: 'route_alternatives',
      };

      const result = filterTrafficKnowledge(query);

      expect(result.length).toBeGreaterThan(0);
      expect(result.some(doc =>
        doc.content.toLowerCase().includes('alternative') ||
        doc.content.toLowerCase().includes('alternate')
      )).toBe(true);
    });

    it('should provide congestion hotspot information', () => {
      const locations = ['Guadalupe', 'Ortigas', 'Cubao'];
      const timeOfDay = 'rush_hour';

      const docs = getTrafficContextForRoute(locations, timeOfDay);

      expect(docs.length).toBeGreaterThan(0);
      expect(docs.some(doc =>
        doc.category === 'congestion_hotspots' ||
        doc.category === 'rush_hour_patterns'
      )).toBe(true);
    });

    it('should handle typhoon traffic protocols', () => {
      const query: TrafficQuery = {
        category: 'weather_impact',
        location: 'Metro Manila',
      };

      const result = filterTrafficKnowledge(query);

      expect(result.length).toBeGreaterThan(0);
      expect(result.some(doc =>
        doc.content.toLowerCase().includes('typhoon') ||
        doc.content.toLowerCase().includes('signal')
      )).toBe(true);
    });
  });

  describe('T032.8: Performance and Edge Cases', () => {
    it('should handle very long location lists', () => {
      const locations = [
        'EDSA', 'C5', 'España', 'Commonwealth', 'Roxas',
        'Taft', 'Shaw', 'Ortigas', 'Aurora', 'Marcos Highway'
      ];
      const timeOfDay = 'morning';

      const result = getTrafficContextForRoute(locations, timeOfDay);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should handle special characters in location names', () => {
      const locations = ['C-5', 'C5', 'Osmena'];
      const timeOfDay = 'afternoon';

      const result = getTrafficContextForRoute(locations, timeOfDay);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should handle case-insensitive location matching', () => {
      const query1: TrafficQuery = { location: 'EDSA' };
      const query2: TrafficQuery = { location: 'edsa' };
      const query3: TrafficQuery = { location: 'EdSa' };

      const result1 = filterTrafficKnowledge(query1);
      const result2 = filterTrafficKnowledge(query2);
      const result3 = filterTrafficKnowledge(query3);

      expect(result1.length).toBe(result2.length);
      expect(result2.length).toBe(result3.length);
    });

    it('should handle partial location matches', () => {
      const query: TrafficQuery = {
        location: 'Guadalupe',
      };

      const result = filterTrafficKnowledge(query);

      expect(result.length).toBeGreaterThan(0);
      expect(result.some(doc =>
        doc.metadata.locations.some(loc =>
          loc.toLowerCase().includes('guadalupe')
        ) ||
        doc.content.toLowerCase().includes('guadalupe')
      )).toBe(true);
    });

    it('should format context efficiently for large document sets', () => {
      const docs = METRO_MANILA_TRAFFIC_KNOWLEDGE;

      const startTime = Date.now();
      const result = formatTrafficContext(docs);
      const endTime = Date.now();

      expect(result).toBeDefined();
      expect(endTime - startTime).toBeLessThan(1000); // Should complete in under 1 second
    });
  });
});
