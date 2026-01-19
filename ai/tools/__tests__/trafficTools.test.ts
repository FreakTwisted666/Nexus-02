/**
 * NEXUS Fleet Management Platform
 *
 * Traffic Tools Tests
 *
 * Test Coverage:
 * - getTrafficPatterns tool
 * - estimateTravelTime tool
 * - getTrafficAlerts tool
 *
 * @module ai/tools/__tests__/trafficTools
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock the Genkit dependencies
vi.mock('../../genkit.config', () => ({
  ai: {
    defineTool: vi.fn((config: any, handler: any) => handler),
  },
}));

// Import after mocking
import {
  getTrafficPatterns,
  estimateTravelTime,
  getTrafficAlerts,
} from '../trafficTools';

describe('AI Tools - Traffic Patterns', () => {
  let mockContext: any;

  beforeEach(() => {
    mockContext = {
      runQuery: vi.fn(),
      runMutation: vi.fn(),
    };
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getTrafficPatterns', () => {
    it('should retrieve traffic patterns for locations', async () => {
      const mockTrafficDocs = [
        {
          title: 'EDSA Traffic Analysis',
          content: 'EDSA experiences 15-20 km/h speeds during rush hour. RECOMMENDATIONS:\n- Avoid EDSA during rush hours\n- Use alternative routes like C-5',
          category: 'traffic_congestion_hotspots',
        },
        {
          title: 'Makati Traffic',
          content: 'Makati CBD has moderate traffic. Best Times:\n- 10:00 AM - 11:30 AM\n- 1:30 PM - 4:00 PM',
          category: 'traffic_congestion_hotspots',
        },
      ];

      mockContext.runQuery.mockResolvedValue(mockTrafficDocs);

      const result = await getTrafficPatterns(
        {
          locations: ['EDSA', 'Makati'],
          timeOfDay: 'morning_rush',
          season: 'normal',
        },
        mockContext
      );

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'knowledge_docs:getTrafficKnowledgeForRoute',
        {
          locations: ['EDSA', 'Makati'],
          limit: 10,
        }
      );

      expect(result).toBeDefined();
      expect(result).toHaveProperty('summary');
      expect(result).toHaveProperty('locations');
      expect(result).toHaveProperty('optimalWindows');
      expect(result).toHaveProperty('alternatives');
      expect(result).toHaveProperty('alerts');

      expect(Array.isArray(result.locations)).toBe(true);
      expect(Array.isArray(result.optimalWindows)).toBe(true);
      expect(Array.isArray(result.alternatives)).toBe(true);
      expect(Array.isArray(result.alerts)).toBe(true);
    });

    it('should extract location-specific traffic conditions', async () => {
      const mockTrafficDocs = [
        {
          title: 'EDSA Congestion',
          content: 'EDSA: 10-15 km/h during rush hour. Severe congestion expected.',
          category: 'traffic_congestion_hotspots',
        },
      ];

      mockContext.runQuery.mockResolvedValue(mockTrafficDocs);

      const result = await getTrafficPatterns(
        {
          locations: ['EDSA'],
          timeOfDay: 'all_day',
        },
        mockContext
      );

      expect(result.locations.length).toBeGreaterThan(0);

      const edsaInfo = result.locations.find((l: any) => l.name === 'EDSA');
      expect(edsaInfo).toBeDefined();
      expect(edsaInfo.averageSpeed).toBeDefined();
      expect(edsaInfo.conditions).toBeDefined();
    });

    it('should provide optimal delivery windows', async () => {
      const mockTrafficDocs = [
        {
          title: 'Best Delivery Times',
          content: 'Best Times:\n- Late Night: 10:00 PM - 5:00 AM\n- Mid-Morning: 10:00 AM - 11:30 AM',
          category: 'traffic_best_practices',
        },
      ];

      mockContext.runQuery.mockResolvedValue(mockTrafficDocs);

      const result = await getTrafficPatterns(
        {
          locations: ['Makati'],
        },
        mockContext
      );

      expect(result.optimalWindows.length).toBeGreaterThan(0);

      const window = result.optimalWindows[0];
      expect(typeof window).toBe('string');
      expect(window.length).toBeGreaterThan(0);
    });

    it('should include alternative route suggestions', async () => {
      const mockTrafficDocs = [
        {
          title: 'Alternative Routes',
          content: 'ALTERNATIVES:\n- C-5 instead of EDSA\n- Ortigas Avenue instead of Julia Vargas',
          category: 'traffic_alternative_routes',
        },
      ];

      mockContext.runQuery.mockResolvedValue(mockTrafficDocs);

      const result = await getTrafficPatterns(
        {
          locations: ['EDSA'],
        },
        mockContext
      );

      expect(result.alternatives.length).toBeGreaterThan(0);
    });

    it('should add default alerts based on time of day', async () => {
      mockContext.runQuery.mockResolvedValue([]);

      const result = await getTrafficPatterns(
        {
          locations: ['EDSA'],
          timeOfDay: 'morning_rush',
        },
        mockContext
      );

      expect(result.alerts.length).toBeGreaterThan(0);

      const hasMorningRushAlert = result.alerts.some(
        (alert: string) => alert.includes('Morning rush hour')
      );

      expect(hasMorningRushAlert).toBe(true);
    });

    it('should handle rainy season alerts', async () => {
      const mockTrafficDocs = [
        {
          title: 'Rainy Season Traffic',
          content: 'Rain increases congestion 50-100%',
          category: 'traffic_seasonal_patterns',
        },
      ];

      mockContext.runQuery.mockResolvedValue(mockTrafficDocs);

      const result = await getTrafficPatterns(
        {
          locations: ['EDSA'],
          season: 'rainy_season',
        },
        mockContext
      );

      const hasRainAlert = result.alerts.some(
        (alert: string) => alert.toLowerCase().includes('rain')
      );

      expect(hasRainAlert).toBe(true);
    });

    it('should handle empty knowledge base gracefully', async () => {
      mockContext.runQuery.mockResolvedValue([]);

      const result = await getTrafficPatterns(
        {
          locations: ['UnknownLocation'],
        },
        mockContext
      );

      expect(result).toBeDefined();
      expect(result.optimalWindows.length).toBeGreaterThan(0);

      // Should provide default optimal windows
      const hasLateNight = result.optimalWindows.some(
        (w: string) => w.includes('Late Night')
      );

      expect(hasLateNight).toBe(true);
    });

    it('should generate appropriate summary', async () => {
      const mockTrafficDocs = [
        {
          title: 'Heavy Congestion',
          content: '10-15 km/h speeds. Major delays expected.',
          category: 'traffic_congestion_hotspots',
        },
      ];

      mockContext.runQuery.mockResolvedValue(mockTrafficDocs);

      const result = await getTrafficPatterns(
        {
          locations: ['EDSA'],
        },
        mockContext
      );

      expect(result.summary).toBeDefined();
      expect(typeof result.summary).toBe('string');
      expect(result.summary.length).toBeGreaterThan(0);
    });
  });

  describe('estimateTravelTime', () => {
    it('should estimate travel time with base speed', async () => {
      const result = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: [],
          timeOfDay: 'mid_day',
          isRainy: false,
          isHolidaySeason: false,
        },
        mockContext
      );

      expect(result.estimatedMinutes).toBeDefined();
      expect(typeof result.estimatedMinutes).toBe('number');
      expect(result.estimatedMinutes).toBeGreaterThan(0);

      // Mid-day base speed is 25 km/h
      // 10 km / 25 km/h * 60 = 24 minutes
      expect(result.estimatedMinutes).toBeCloseTo(24, 0);
    });

    it('should apply rush hour multiplier', async () => {
      const normalResult = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: [],
          timeOfDay: 'mid_day',
        },
        mockContext
      );

      const rushHourResult = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: [],
          timeOfDay: 'morning_rush',
        },
        mockContext
      );

      // Morning rush should take longer
      expect(rushHourResult.estimatedMinutes).toBeGreaterThan(
        normalResult.estimatedMinutes
      );
    });

    it('should apply location-based adjustments', async () => {
      const normalResult = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: [],
          timeOfDay: 'mid_day',
        },
        mockContext
      );

      const edsaResult = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: ['EDSA'],
          timeOfDay: 'mid_day',
        },
        mockContext
      );

      // EDSA should have longer travel time
      expect(edsaResult.estimatedMinutes).toBeGreaterThan(
        normalResult.estimatedMinutes
      );

      // EDSA reduces speed by 30%
      expect(edsaResult.factors).toContain('EDSA congestion: -30% speed');
    });

    it('should apply weather adjustments', async () => {
      const dryResult = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: [],
          timeOfDay: 'mid_day',
          isRainy: false,
        },
        mockContext
      );

      const rainyResult = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: [],
          timeOfDay: 'mid_day',
          isRainy: true,
        },
        mockContext
      );

      // Rain should significantly increase travel time
      expect(rainyResult.estimatedMinutes).toBeGreaterThan(
        dryResult.estimatedMinutes * 1.5
      );

      expect(rainyResult.factors).toContain('Rain: -50% speed');
    });

    it('should apply holiday season multiplier', async () => {
      const normalResult = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: [],
          timeOfDay: 'mid_day',
          isHolidaySeason: false,
        },
        mockContext
      );

      const holidayResult = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: [],
          timeOfDay: 'mid_day',
          isHolidaySeason: true,
        },
        mockContext
      );

      // Holiday season should increase travel time
      expect(holidayResult.estimatedMinutes).toBeGreaterThan(
        normalResult.estimatedMinutes
      );

      expect(holidayResult.factors).toContain('Holiday season: -30% speed');
    });

    it('should calculate confidence level', async () => {
      const highConfidenceResult = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: [],
          timeOfDay: 'mid_day',
        },
        mockContext
      );

      const lowConfidenceResult = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: ['EDSA', 'C-5', 'España'],
          timeOfDay: 'evening_rush',
          isRainy: true,
        },
        mockContext
      );

      expect(highConfidenceResult.confidence).toBe('high');
      expect(lowConfidenceResult.confidence).not.toBe('high');
    });

    it('should provide optimistic and pessimistic estimates', async () => {
      const result = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: [],
          timeOfDay: 'mid_day',
        },
        mockContext
      );

      expect(result.range).toBeDefined();
      expect(result.range.min).toBeLessThan(result.estimatedMinutes);
      expect(result.range.max).toBeGreaterThan(result.estimatedMinutes);

      // Range should be roughly 0.7x to 1.5x
      expect(result.range.min).toBeCloseTo(result.estimatedMinutes * 0.7, 0);
      expect(result.range.max).toBeCloseTo(result.estimatedMinutes * 1.5, 0);
    });

    it('should include all factors in response', async () => {
      const result = await estimateTravelTime(
        {
          distanceKm: 10,
          locations: ['EDSA'],
          timeOfDay: 'morning_rush',
          isRainy: true,
        },
        mockContext
      );

      expect(result.factors).toBeDefined();
      expect(Array.isArray(result.factors)).toBe(true);
      expect(result.factors.length).toBeGreaterThan(0);

      // Should include time of day factor
      const hasTimeOfDay = result.factors.some(
        (f: string) => f.includes('Morning rush hour')
      );

      expect(hasTimeOfDay).toBe(true);
    });
  });

  describe('getTrafficAlerts', () => {
    it('should retrieve construction zone alerts', async () => {
      const mockConstructionDocs = [
        {
          title: 'Construction Zones',
          content: `1. EDSA - Ortigas to Shaw:
           Lane closure for road widening.
           Duration: Until December 2025

           2. C-5 - Kalayaan to Boni:
           Night work from 10PM to 5AM.
           Duration: 2 weeks`,
          category: 'traffic_construction_zones',
        },
      ];

      mockContext.runQuery.mockResolvedValue(mockConstructionDocs);

      const result = await getTrafficAlerts(
        {
          locations: ['EDSA', 'C-5'],
        },
        mockContext
      );

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'knowledge_docs:getDocsByCategory',
        { category: 'traffic_construction_zones' }
      );

      expect(result.alerts).toBeDefined();
      expect(Array.isArray(result.alerts)).toBe(true);
      expect(result.alerts.length).toBeGreaterThan(0);

      const firstAlert = result.alerts[0];
      expect(firstAlert).toHaveProperty('type');
      expect(firstAlert).toHaveProperty('severity');
      expect(firstAlert).toHaveProperty('location');
      expect(firstAlert).toHaveProperty('description');
    });

    it('should filter alerts by location when specified', async () => {
      const mockConstructionDocs = [
        {
          title: 'Construction',
          content:
            '1. EDSA - Ortigas:\nRoad works\n' +
            '2. C-5 - Kalayaan:\nNight work',
          category: 'traffic_construction_zones',
        },
      ];

      mockContext.runQuery.mockResolvedValue(mockConstructionDocs);

      const result = await getTrafficAlerts(
        {
          locations: ['EDSA'],
        },
        mockContext
      );

      // Should only include EDSA alerts
      const edsaAlerts = result.alerts.filter(
        (a: any) => a.location.toLowerCase().includes('edsa')
      );

      expect(edsaAlerts.length).toBeGreaterThan(0);
    });

    it('should add seasonal flood alerts during rainy season', async () => {    
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2025, 5, 15)); // June 15, 2025 (rainy season)

      mockContext.runQuery.mockResolvedValue([]);

      const result = await getTrafficAlerts(
        {
          locations: ['España'],
        },
        mockContext
      );

      vi.useRealTimers();

      const floodAlert = result.alerts.find(
        (a: any) => a.type === 'flood'
      );

      expect(floodAlert).toBeDefined();
      expect(floodAlert.severity).toBe('high');
    });

    it('should generate appropriate summary', async () => {
      mockContext.runQuery.mockResolvedValue([]);

      const result = await getTrafficAlerts({}, mockContext);

      expect(result.summary).toBeDefined();
      expect(typeof result.summary).toBe('string');

      if (result.alerts.length === 0) {
        expect(result.summary).toContain('0 active alerts');
      }
    });

    it('should handle multiple alert types', async () => {
      const mockDocs = [
        {
          title: 'Construction',
          content: '1. EDSA: Road work\n2. Makati: Utility work',
          category: 'traffic_construction_zones',
        },
      ];

      mockContext.runQuery.mockResolvedValue(mockDocs);

      const result = await getTrafficAlerts({}, mockContext);

      const constructionAlerts = result.alerts.filter(
        (a: any) => a.type === 'construction'
      );

      expect(constructionAlerts.length).toBeGreaterThan(0);
    });

    it('should include severity levels', async () => {
      const mockDocs = [
        {
          title: 'Emergency Road Work',
          content: '1. Major Avenue: Emergency repair',
          category: 'traffic_construction_zones',
        },
      ];

      mockContext.runQuery.mockResolvedValue(mockDocs);

      const result = await getTrafficAlerts({}, mockContext);

      result.alerts.forEach((alert: any) => {
        expect(['low', 'medium', 'high', 'critical']).toContain(alert.severity);
      });
    });

    it('should extract expected duration from documents', async () => {
      const mockDocs = [
        {
          title: 'Construction',
          content: '1. EDSA: Road work. Duration: 2 weeks',
          category: 'traffic_construction_zones',
        },
      ];

      mockContext.runQuery.mockResolvedValue(mockDocs);

      const result = await getTrafficAlerts({}, mockContext);

      const firstAlert = result.alerts[0];
      expect(firstAlert.expectedDuration).toBeDefined();
      expect(firstAlert.expectedDuration).toBe('2 weeks');
    });
  });

  /**
   * Edge cases
   */
  describe('Edge Cases', () => {
    it('should handle zero distance in estimateTravelTime', async () => {
      const result = await estimateTravelTime(
        {
          distanceKm: 0,
          locations: [],
          timeOfDay: 'mid_day',
        },
        mockContext
      );

      expect(result.estimatedMinutes).toBe(0);
    });

    it('should handle very long distances', async () => {
      const result = await estimateTravelTime(
        {
          distanceKm: 1000,
          locations: [],
          timeOfDay: 'mid_day',
        },
        mockContext
      );

      expect(result.estimatedMinutes).toBeGreaterThan(0);
      expect(result.estimatedMinutes).toBeLessThan(100000); // Should be reasonable
    });

    it('should handle empty locations array', async () => {
      mockContext.runQuery.mockResolvedValue([]);

      const result = await getTrafficPatterns(
        {
          locations: [],
        },
        mockContext
      );

      expect(result).toBeDefined();
      expect(Array.isArray(result.locations)).toBe(true);
    });

    it('should handle unknown locations', async () => {
      mockContext.runQuery.mockResolvedValue([]);

      const result = await getTrafficPatterns(
        {
          locations: ['UnknownPlace'],
        },
        mockContext
      );

      expect(result).toBeDefined();
      // Should provide defaults
      expect(result.optimalWindows.length).toBeGreaterThan(0);
    });
  });
});
