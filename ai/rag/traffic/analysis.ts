/**
 * Traffic Pattern Analysis
 *
 * Analysis functions for extracting traffic insights from knowledge base.
 * Provides traffic summaries, congestion levels, and pattern recognition.
 *
 * @module ai/rag/traffic/analysis
 */

import { TrafficKnowledgeDoc, TrafficQuery } from './types';

/**
 * Traffic condition summary structure
 */
export interface TrafficSummary {
  averageSpeed: {
    offPeak: number;
    peak: number;
    unit: string;
  };
  peakHours: {
    morning: string;
    evening: string;
  };
  congestionLevel: 'low' | 'medium' | 'high' | 'severe';
  recommendations: string[];
}

/**
 * Gets a summary of traffic conditions for a location
 *
 * @param location - Location to query
 * @param allDocs - All traffic knowledge documents
 * @returns Traffic condition summary or null if not found
 */
export function getTrafficSummary(
  location: string,
  allDocs: TrafficKnowledgeDoc[]
): TrafficSummary | null {
  const docs = filterTrafficKnowledge({ location }, allDocs);

  if (docs.length === 0) {
    return null;
  }

  // Extract key metrics from most relevant document
  const primaryDoc = docs[0];
  const content = primaryDoc.content;

  // Parse average speeds (simplified extraction)
  const speedMatch = content.match(/(\d+)-(\d+)\s*km\/h/);
  const averageSpeed = speedMatch
    ? {
        offPeak: parseInt(speedMatch[2]) + 10,
        peak: parseInt(speedMatch[1]),
        unit: 'km/h',
      }
    : { offPeak: 30, peak: 15, unit: 'km/h' };

  // Determine congestion level
  const congestionLevel: 'low' | 'medium' | 'high' | 'severe' =
    primaryDoc.metadata.priority === 'high' && primaryDoc.category === 'congestion_hotspots'
      ? 'severe'
      : primaryDoc.category === 'congestion_hotspots'
      ? 'high'
      : primaryDoc.metadata.priority === 'high'
      ? 'medium'
      : 'low';

  // Extract recommendations
  const recommendations: string[] = [];
  const recMatch = content.matchAll(/RECOMMENDATIONS:\s*\n((?:- .+\n?)+)/gi);
  for (const match of recMatch) {
    const lines = match[1].split('\n');
    for (const line of lines) {
      if (line.startsWith('- ')) {
        recommendations.push(line.substring(2));
      }
    }
  }

  return {
    averageSpeed,
    peakHours: {
      morning: '6:00 AM - 9:00 AM',
      evening: '5:00 PM - 8:00 PM',
    },
    congestionLevel,
    recommendations: recommendations.slice(0, 5), // Top 5 recommendations
  };
}

/**
 * Filters traffic knowledge documents based on query parameters
 *
 * @param query - Traffic query parameters
 * @param allDocs - All traffic knowledge documents
 * @returns Filtered knowledge documents
 */
export function filterTrafficKnowledge(
  query: TrafficQuery,
  allDocs: TrafficKnowledgeDoc[]
): TrafficKnowledgeDoc[] {
  let filtered = [...allDocs];

  if (query.category) {
    filtered = filtered.filter(doc => doc.category === query.category);
  }

  if (query.location) {
    const locationLower = query.location.toLowerCase();
    filtered = filtered.filter(doc =>
      doc.metadata.locations.some(loc =>
        loc.toLowerCase().includes(locationLower)
      ) ||
      doc.content.toLowerCase().includes(locationLower)
    );
  }

  if (query.timeOfDay) {
    const timeLower = query.timeOfDay.toLowerCase();
    filtered = filtered.filter(doc =>
      doc.metadata.timeOfDay?.some(tod =>
        tod.toLowerCase().includes(timeLower)
      )
    );
  }

  if (query.season) {
    const seasonLower = query.season.toLowerCase();
    filtered = filtered.filter(doc =>
      doc.metadata.seasons?.some(sea =>
        sea.toLowerCase().includes(seasonLower)
      )
    );
  }

  // Sort by priority
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  filtered.sort((a, b) =>
    priorityOrder[a.metadata.priority] - priorityOrder[b.metadata.priority]
  );

  return filtered;
}

/**
 * Analyzes traffic patterns for a specific route
 *
 * @param locations - Array of locations the route passes through
 * @param timeOfDay - Current or planned time of travel
 * @param season - Current season (optional)
 * @param allDocs - All traffic knowledge documents
 * @returns Relevant traffic knowledge documents
 */
export function analyzeRouteTraffic(
  locations: string[],
  timeOfDay: string,
  season: string | undefined,
  allDocs: TrafficKnowledgeDoc[]
): TrafficKnowledgeDoc[] {
  const query: TrafficQuery = {
    timeOfDay,
    season,
  };

  const filtered = filterTrafficKnowledge(query, allDocs);

  // Find documents that mention any of the route locations
  return filtered.filter(doc =>
    doc.metadata.locations.some(docLoc =>
      locations.some(routeLoc =>
        docLoc.toLowerCase().includes(routeLoc.toLowerCase()) ||
        routeLoc.toLowerCase().includes(docLoc.toLowerCase())
      )
    ) || doc.category === 'rush_hour_patterns' || doc.category === 'seasonal_variations'
  );
}
