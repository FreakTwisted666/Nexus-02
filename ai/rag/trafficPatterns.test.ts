/**
 * Traffic Patterns RAG System Tests
 *
 * Unit tests for Metro Manila traffic knowledge base functionality.
 *
 * @test ai/rag/trafficPatterns.test
 */

import { describe, it, expect, beforeEach } from 'vitest';

import {
  METRO_MANILA_TRAFFIC_KNOWLEDGE,
  filterTrafficKnowledge,
  getTrafficContextForRoute,
  formatTrafficContext,
  getTrafficSummary,
  createEmbeddingChunks,
  getAllTrafficKnowledgeForRAG,
  type TrafficKnowledgeDoc,
} from './trafficPatterns';

describe('Traffic Knowledge Base', () => {
  describe('Knowledge Documents', () => {
    it('should have all required documents', () => {
      expect(METRO_MANILA_TRAFFIC_KNOWLEDGE.length).toBeGreaterThan(0);

      // Check for required categories
      const categories = new Set(
        METRO_MANILA_TRAFFIC_KNOWLEDGE.map(doc => doc.category)
      );

      expect(categories).toContain('congestion_hotspots');
      expect(categories).toContain('rush_hour_patterns');
      expect(categories).toContain('seasonal_variations');
      expect(categories).toContain('route_alternatives');
    });

    it('should have EDSA traffic information', () => {
      const edsaDoc = METRO_MANILA_TRAFFIC_KNOWLEDGE.find(
        doc => doc.title.includes('EDSA')
      );

      expect(edsaDoc).toBeDefined();
      expect(edsaDoc?.content).toContain('EDSA');
      expect(edsaDoc?.metadata.locations).toContain('EDSA');
    });

    it('should have C5 traffic information', () => {
      const c5Doc = METRO_MANILA_TRAFFIC_KNOWLEDGE.find(
        doc => doc.title.includes('C5')
      );

      expect(c5Doc).toBeDefined();
      expect(c5Doc?.content).toContain('C5');
      expect(c5Doc?.metadata.locations).toContain('C5');
    });

    it('should have rush hour patterns', () => {
      const rushHourDocs = METRO_MANILA_TRAFFIC_KNOWLEDGE.filter(
        doc => doc.category === 'rush_hour_patterns'
      );

      expect(rushHourDocs.length).toBeGreaterThanOrEqual(2);

      // Check for morning and evening rush hour
      const titles = rushHourDocs.map(doc => doc.title.toLowerCase());
      expect(titles.some(t => t.includes('morning'))).toBe(true);
      expect(titles.some(t => t.includes('evening'))).toBe(true);
    });

    it('should have seasonal variations', () => {
      const seasonalDocs = METRO_MANILA_TRAFFIC_KNOWLEDGE.filter(
        doc => doc.category === 'seasonal_variations' || doc.category === 'holiday_patterns'
      );

      expect(seasonalDocs.length).toBeGreaterThan(0);

      // Check for rainy season and Christmas
      const titles = seasonalDocs.map(doc => doc.title.toLowerCase());
      expect(titles.some(t => t.includes('rainy') || t.includes('christmas'))).toBe(true);
    });
  });

  describe('Filtering', () => {
    it('should filter by location', () => {
      const results = filterTrafficKnowledge({ location: 'EDSA' });

      expect(results.length).toBeGreaterThan(0);
      expect(results.every(doc =>
        doc.metadata.locations.some(loc => loc.toLowerCase().includes('edsa')) ||
        doc.content.toLowerCase().includes('edsa')
      )).toBe(true);
    });

    it('should filter by category', () => {
      const results = filterTrafficKnowledge({ category: 'congestion_hotspots' });

      expect(results.length).toBeGreaterThan(0);
      expect(results.every(doc => doc.category === 'congestion_hotspots')).toBe(true);
    });

    it('should filter by time of day', () => {
      const results = filterTrafficKnowledge({ timeOfDay: 'rush_hour' });

      expect(results.length).toBeGreaterThan(0);
      expect(results.every(doc =>
        doc.metadata.timeOfDay?.some(tod => tod.toLowerCase().includes('rush'))
      )).toBe(true);
    });

    it('should filter by season', () => {
      const results = filterTrafficKnowledge({ season: 'rainy' });

      expect(results.length).toBeGreaterThan(0);
      expect(results.every(doc =>
        doc.metadata.seasons?.some(s => s.toLowerCase().includes('rainy'))
      )).toBe(true);
    });

    it('should sort by priority', () => {
      const results = filterTrafficKnowledge({});

      // Check that high priority comes before low priority
      const highPriorityIndex = results.findIndex(doc => doc.metadata.priority === 'high');
      const lowPriorityIndex = results.findIndex(doc => doc.metadata.priority === 'low');

      if (highPriorityIndex !== -1 && lowPriorityIndex !== -1) {
        expect(highPriorityIndex).toBeLessThan(lowPriorityIndex);
      }
    });
  });

  describe('Route Context', () => {
    it('should get traffic context for route', () => {
      const locations = ['EDSA', 'Makati', 'Ortigas'];
      const context = getTrafficContextForRoute(locations, 'morning_rush');

      expect(context.length).toBeGreaterThan(0);
      expect(context.every(doc =>
        doc.metadata.locations.some(loc =>
          locations.some(routeLoc =>
            loc.toLowerCase().includes(routeLoc.toLowerCase()) ||
            routeLoc.toLowerCase().includes(loc.toLowerCase())
          )
        )
      )).toBe(true);
    });

    it('should include rush hour patterns in route context', () => {
      const locations = ['EDSA'];
      const context = getTrafficContextForRoute(locations, 'evening_rush');

      expect(context.some(doc => doc.category === 'rush_hour_patterns')).toBe(true);
    });

    it('should include seasonal variations when season specified', () => {
      const locations = ['EDSA'];
      const context = getTrafficContextForRoute(locations, 'evening_rush', 'rainy_season');

      expect(context.some(doc =>
        doc.category === 'seasonal_variations' || doc.category === 'weather_impact'
      )).toBe(true);
    });
  });

  describe('Context Formatting', () => {
    it('should format traffic context for AI', () => {
      const docs = METRO_MANILA_TRAFFIC_KNOWLEDGE.slice(0, 2);
      const formatted = formatTrafficContext(docs);

      expect(formatted).toContain('# Metro Manila Traffic Patterns Knowledge Base');
      expect(formatted).toContain('## ' + docs[0].title);
      expect(formatted).toContain('**Priority:**');
      expect(formatted).toContain('**Last Updated:**');
    });

    it('should return message when no documents provided', () => {
      const formatted = formatTrafficContext([]);

      expect(formatted).toContain('No specific traffic patterns found');
    });

    it('should include document content in formatted output', () => {
      const docs = [METRO_MANILA_TRAFFIC_KNOWLEDGE[0]];
      const formatted = formatTrafficContext(docs);

      expect(formatted).toContain(docs[0].content);
    });
  });

  describe('Traffic Summary', () => {
    it('should get traffic summary for EDSA', () => {
      const summary = getTrafficSummary('EDSA');

      expect(summary).toBeDefined();
      expect(summary?.averageSpeed).toBeDefined();
      expect(summary?.peakHours).toBeDefined();
      expect(summary?.congestionLevel).toBeDefined();
      expect(summary?.recommendations).toBeDefined();
    });

    it('should return null for unknown location', () => {
      const summary = getTrafficSummary('UnknownLocationXYZ');

      expect(summary).toBeNull();
    });

    it('should have correct congestion level for EDSA', () => {
      const summary = getTrafficSummary('EDSA');

      expect(summary?.congestionLevel).toBe('severe');
    });

    it('should include average speeds', () => {
      const summary = getTrafficSummary('EDSA');

      expect(summary?.averageSpeed.offPeak).toBeGreaterThan(0);
      expect(summary?.averageSpeed.peak).toBeGreaterThan(0);
      expect(summary?.averageSpeed.unit).toBe('km/h');
    });

    it('should have peak hour times', () => {
      const summary = getTrafficSummary('EDSA');

      expect(summary?.peakHours.morning).toContain('AM');
      expect(summary?.peakHours.evening).toContain('PM');
    });

    it('should provide recommendations', () => {
      const summary = getTrafficSummary('EDSA');

      expect(summary?.recommendations.length).toBeGreaterThan(0);
      expect(summary?.recommendations.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Embedding Chunks', () => {
    it('should create embedding chunks for document', () => {
      const doc = METRO_MANILA_TRAFFIC_KNOWLEDGE[0];
      const chunks = createEmbeddingChunks(doc);

      expect(chunks.length).toBeGreaterThan(1);
      expect(chunks[0]).toContain(doc.title);
      expect(chunks[0]).toContain('Category:');
    });

    it('should split long content into multiple chunks', () => {
      const longDoc = METRO_MANILA_TRAFFIC_KNOWLEDGE.find(
        doc => doc.content.length > 1000
      );

      expect(longDoc).toBeDefined();

      const chunks = createEmbeddingChunks(longDoc!);
      expect(chunks.length).toBeGreaterThan(2);
    });

    it('should include location metadata in header chunk', () => {
      const doc = METRO_MANILA_TRAFFIC_KNOWLEDGE[0];
      const chunks = createEmbeddingChunks(doc);

      expect(chunks[0]).toContain('Locations:');
      expect(chunks[0]).toContain(doc.metadata.locations.join(', '));
    });

    it('should include priority in header chunk', () => {
      const doc = METRO_MANILA_TRAFFIC_KNOWLEDGE[0];
      const chunks = createEmbeddingChunks(doc);

      expect(chunks[0]).toContain('Priority:');
      expect(chunks[0]).toContain(doc.metadata.priority);
    });
  });

  describe('RAG Export', () => {
    it('should export all knowledge for RAG', () => {
      const ragDocs = getAllTrafficKnowledgeForRAG();

      expect(ragDocs.length).toBe(METRO_MANILA_TRAFFIC_KNOWLEDGE.length);

      // Check structure
      expect(ragDocs[0]).toHaveProperty('category');
      expect(ragDocs[0]).toHaveProperty('title');
      expect(ragDocs[0]).toHaveProperty('content');
      expect(ragDocs[0]).toHaveProperty('metadata');
    });

    it('should prefix category with traffic_', () => {
      const ragDocs = getAllTrafficKnowledgeForRAG();

      expect(ragDocs.every(doc => doc.category.startsWith('traffic_'))).toBe(true);
    });

    it('should include required metadata fields', () => {
      const ragDocs = getAllTrafficKnowledgeForRAG();

      expect(ragDocs.every(doc => {
        return doc.metadata.source &&
               typeof doc.metadata.lastUpdated === 'number';
      })).toBe(true);
    });
  });

  describe('Document Quality', () => {
    it('should have non-empty content for all documents', () => {
      expect(METRO_MANILA_TRAFFIC_KNOWLEDGE.every(doc =>
        doc.content.trim().length > 0
      )).toBe(true);
    });

    it('should have unique IDs', () => {
      const ids = METRO_MANILA_TRAFFIC_KNOWLEDGE.map(doc => doc.id);
      const uniqueIds = new Set(ids);

      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should have valid metadata', () => {
      expect(METRO_MANILA_TRAFFIC_KNOWLEDGE.every(doc => {
        return doc.metadata.source &&
               doc.metadata.locations.length > 0 &&
               doc.metadata.priority &&
               typeof doc.metadata.lastUpdated === 'number';
      })).toBe(true);
    });

    it('should have recent lastUpdated dates', () => {
      const now = Date.now();
      const oneYear = 365 * 24 * 60 * 60 * 1000;

      expect(METRO_MANILA_TRAFFIC_KNOWLEDGE.every(doc => {
        const age = now - doc.metadata.lastUpdated;
        return age < oneYear; // Updated within last year
      })).toBe(true);
    });
  });

  describe('Specific Traffic Knowledge', () => {
    it('should mention EDSA congestion points', () => {
      const edsaDoc = METRO_MANILA_TRAFFIC_KNOWLEDGE.find(
        doc => doc.title.includes('EDSA Main')
      );

      expect(edsaDoc?.content).toContain('Guadalupe');
      expect(edsaDoc?.content).toContain('Ortigas');
    });

    it('should mention rainy season impact', () => {
      const rainyDoc = METRO_MANILA_TRAFFIC_KNOWLEDGE.find(
        doc => doc.title.includes('Rainy Season')
      );

      expect(rainyDoc?.content).toContain('flood');
      expect(rainyDoc?.content).toContain('June');
      expect(rainyDoc?.content).toContain('November');
    });

    it('should mention Christmas season patterns', () => {
      const christmasDoc = METRO_MANILA_TRAFFIC_KNOWLEDGE.find(
        doc => doc.title.includes('Christmas')
      );

      expect(christmasDoc?.content).toContain('December');
      expect(christmasDoc?.content).toContain('Divisoria');
    });

    it('should mention typhoon protocols', () => {
      const typhoonDoc = METRO_MANILA_TRAFFIC_KNOWLEDGE.find(
        doc => doc.title.includes('Typhoon')
      );

      expect(typhoonDoc?.content).toContain('Signal');
      expect(typhoonDoc?.content).toContain('suspension');
    });
  });
});
