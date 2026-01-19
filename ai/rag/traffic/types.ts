/**
 * Traffic Knowledge Types
 *
 * Shared types and interfaces for traffic pattern analysis.
 *
 * @module ai/rag/traffic/types
 */

/**
 * Traffic knowledge categories
 */
export type TrafficCategory =
  | 'congestion_hotspots'
  | 'rush_hour_patterns'
  | 'seasonal_variations'
  | 'route_alternatives'
  | 'construction_zones'
  | 'weather_impact'
  | 'holiday_patterns';

/**
 * Traffic pattern knowledge document structure
 */
export interface TrafficKnowledgeDoc {
  id: string;
  title: string;
  category: TrafficCategory;
  content: string;
  embedding?: number[]; // 768-dim vector
  metadata: {
    source: string;
    locations: string[];
    timeOfDay?: string[];
    seasons?: string[];
    lastUpdated: number;
    priority: 'high' | 'medium' | 'low';
  };
}

/**
 * Traffic query parameters
 */
export interface TrafficQuery {
  location?: string;
  timeOfDay?: string;
  season?: string;
  category?: TrafficCategory;
}

/**
 * Zod schema for traffic knowledge queries (for validation)
 */
export const TrafficQuerySchema = {
  location: 'string',
  timeOfDay: 'string',
  season: 'string',
  category: ['congestion_hotspots', 'rush_hour_patterns', 'seasonal_variations', 'route_alternatives', 'construction_zones', 'weather_impact', 'holiday_patterns'],
} as const;
