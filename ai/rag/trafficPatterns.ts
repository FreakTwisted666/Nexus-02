/**
 * Metro Manila Traffic Patterns Knowledge Base
 *
 * This module provides comprehensive traffic pattern data for Metro Manila
 * to support AI-powered route optimization and delivery time estimation.
 *
 * Knowledge Categories:
 * - Time-based congestion patterns (rush hours, weekdays, weekends)
 * - Location-specific hotspots (EDSA, C5, major arteries)
 * - Seasonal variations (rainy season, holidays)
 * - Route-specific guidance (alternative routes, construction zones)
 *
 * Embedding: Uses Google text-embedding-004 (768 dimensions)
 * RAG Integration: Vector similarity search in Convex knowledge_docs table
 *
 * @module ai/rag/trafficPatterns
 *
 * @deprecated Import from ai/rag/traffic instead. This file now re-exports
 *   from the modular structure for backward compatibility.
 */

// Re-export types
export type {
  TrafficCategory,
  TrafficKnowledgeDoc,
  TrafficQuery,
} from './traffic/types';

// Re-export analysis functions
export {
  getTrafficSummary,
  filterTrafficKnowledge,
  analyzeRouteTraffic,
} from './traffic/analysis';

// Re-export prediction functions
export type {
  TrafficPredictionInput,
  TrafficPrediction,
} from './traffic/prediction';

export {
  predictTrafficConditions,
  estimateTravelTime,
  getOptimalDepartureTime,
} from './traffic/prediction';

// Re-export optimization functions
export type {
  RouteOptimizationInput,
  AlternativeRoute,
} from './traffic/optimization';

export {
  getAlternativeRoutes,
  optimizeRoute,
  evaluateAlternativeRoute,
} from './traffic/optimization';

// ============================================================================
// METRO MANILA TRAFFIC KNOWLEDGE BASE
// ============================================================================

import { z } from 'zod';
import type { TrafficKnowledgeDoc, TrafficCategory } from './traffic/types';

/**
 * Zod schema for traffic knowledge queries
 */
export const TrafficQuerySchema = z.object({
  location: z.string().optional(), // Specific area (EDSA, Makati, etc.)
  timeOfDay: z.string().optional(), // morning, evening, rush_hour, etc.
  season: z.string().optional(), // rainy_season, christmas_season, etc.
  category: z.enum([
    'congestion_hotspots',
    'rush_hour_patterns',
    'seasonal_variations',
    'route_alternatives',
    'construction_zones',
    'weather_impact',
    'holiday_patterns',
  ]).optional(),
});

export type TrafficQueryZod = z.infer<typeof TrafficQuerySchema>;

/**
 * Gets traffic patterns based on query criteria
 * Used by AI flows for route optimization and dispatch decisions
 *
 * @param query - Traffic query parameters
 * @returns Traffic patterns matching the query
 */
export async function getTrafficPatterns(query?: {
  location?: string;
  timeOfDay?: string;
  season?: string;
  category?: string;
}): Promise<{
  congestionLevel: 'low' | 'moderate' | 'high';
  area: string;
  recommendations: string[];
}> {
  // Filter knowledge based on query
  let filteredDocs = METRO_MANILA_TRAFFIC_KNOWLEDGE;

  if (query?.location) {
    filteredDocs = filteredDocs.filter(doc =>
      doc.metadata.locations.some(loc =>
        loc.toLowerCase().includes(query.location!.toLowerCase())
      )
    );
  }

  if (query?.category) {
    filteredDocs = filteredDocs.filter(doc => doc.category === query.category);
  }

  // Determine congestion level based on filtered results
  const hasHighPriority = filteredDocs.some(doc => doc.metadata.priority === 'high');
  const congestionLevel: 'low' | 'moderate' | 'high' = hasHighPriority ? 'high' :
    filteredDocs.length > 0 ? 'moderate' : 'low';

  // Extract recommendations from filtered docs
  const recommendations = filteredDocs.flatMap(doc => {
    const recMatch = doc.content.match(/RECOMMENDATIONS:([\s\S]*?)(?=\n\n|\n`|$)/);
    return recMatch
      ? recMatch[1].trim().split('\n').map(r => r.replace(/^- /, '').trim())
      : [];
  }).slice(0, 5); // Limit to top 5 recommendations

  return {
    congestionLevel,
    area: query?.location || 'Metro Manila',
    recommendations,
  };
}

/**
 * Formats traffic knowledge for AI prompt injection
 *
 * @param documents - Traffic knowledge documents
 * @returns Formatted string for LLM context
 */
export function formatTrafficContext(documents: TrafficKnowledgeDoc[]): string {
  if (documents.length === 0) {
    return 'No specific traffic patterns found for this route.';
  }

  const sections = documents.map(doc => {
    return `
## ${doc.title}

${doc.content}

**Priority:** ${doc.metadata.priority}
**Last Updated:** ${new Date(doc.metadata.lastUpdated).toLocaleDateString()}
**Relevant Locations:** ${doc.metadata.locations.join(', ')}
`;
  });

  return `
# Metro Manila Traffic Patterns Knowledge Base

${sections.join('\n---\n')}

---
*This traffic knowledge is current as of ${new Date().toLocaleDateString()}.
For real-time conditions, always check Waze and MMDA advisories.*
`.trim();
}

/**
 * Generates embedding-ready text chunks from traffic knowledge
 * For use with text-embedding-004 (768 dimensions)
 *
 * @param doc - Traffic knowledge document
 * @returns Array of text chunks for embedding
 */
export function createEmbeddingChunks(doc: TrafficKnowledgeDoc): string[] {
  const maxChunkSize = 500; // Approximate token limit
  const chunks: string[] = [];

  // Header chunk
  chunks.push(
    `Traffic Pattern: ${doc.title}\n` +
    `Category: ${doc.category}\n` +
    `Locations: ${doc.metadata.locations.join(', ')}\n` +
    `Priority: ${doc.metadata.priority}`
  );

  // Content chunks (split by paragraphs)
  const paragraphs = doc.content.split('\n\n');
  let currentChunk = '';

  for (const para of paragraphs) {
    if ((currentChunk + para).length < maxChunkSize) {
      currentChunk += (currentChunk ? '\n\n' : '') + para;
    } else {
      if (currentChunk) {
        chunks.push(currentChunk);
      }
      currentChunk = para;
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk);
  }

  return chunks;
}

/**
 * Gets all traffic knowledge ready for RAG indexing
 *
 * @returns Array of documents formatted for Convex knowledge_docs table
 */
export function getAllTrafficKnowledgeForRAG(): Array<{
  category: string;
  title: string;
  content: string;
  metadata: {
    source: string;
    vehicleType?: string;
    lastUpdated: number;
  };
}> {
  return METRO_MANILA_TRAFFIC_KNOWLEDGE.map(doc => ({
    category: `traffic_${doc.category}`,
    title: doc.title,
    content: doc.content,
    metadata: {
      source: doc.metadata.source,
      lastUpdated: doc.metadata.lastUpdated,
    },
  }));
}

// ============================================================================
// KNOWLEDGE BASE DATA
// ============================================================================

/**
 * Metro Manila traffic knowledge base
 * Comprehensive data covering all major traffic scenarios
 */
export const METRO_MANILA_TRAFFIC_KNOWLEDGE: TrafficKnowledgeDoc[] = [
  // ===== CONGESTION HOTSPOTS =====
  {
    id: 'traffic_edsa_main',
    title: 'EDSA Main Congestion Patterns',
    category: 'congestion_hotspots',
    content: `
EDSA (Epifanio de los Santos Avenue) is the primary arterial road of Metro Manila,
spanning 23.8 kilometers from Pasay to Caloocan. It is the most congested road
in the Philippines with average speeds dropping to 10-15 km/h during peak hours.

KEY CONGESTION POINTS:
- Guadalupe Bridge (Makati): Severe bottleneck, especially during rush hours
- Ortigas Interchange (Pasig/Mandaluyong): Major gridlock area
- Cubao (Quezon City): Commercial district with heavy traffic
- Balintawak (Quezon City): North Luzon Expressway intersection
- Taft Avenue (Pasay): Near airport and LRT stations

PEAK HOURS:
- Morning rush: 6:00 AM - 9:00 AM (southbound heavy)
- Evening rush: 5:00 PM - 8:00 PM (northbound heavy)
- Friday evenings: Extended congestion until 9:00 PM

AVERAGE SPEEDS:
- Off-peak (10 AM - 3 PM): 25-35 km/h
- Peak hours: 10-15 km/h
- Late night (10 PM - 5 AM): 40-50 km/h

RECOMMENDATIONS:
- Avoid EDSA during rush hours if possible
- Use MRT (if operational) for alternative transport
- Consider alternate routes via C5 or inner streets
- Schedule deliveries for off-peak hours (10 AM - 3 PM or after 8 PM)
`.trim(),
    metadata: {
      source: 'MMDA Traffic Data',
      locations: ['EDSA', 'Guadalupe', 'Ortigas', 'Cubao', 'Balintawak', 'Taft'],
      timeOfDay: ['rush_hour', 'off_peak'],
      seasons: ['all_year'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'traffic_c5_corridor',
    title: 'C5 Corridor Traffic Patterns',
    category: 'congestion_hotspots',
    content: `
C5 (Circumferential Road 5) is a vital alternative to EDSA, running from
Taguig to Quezon City. While generally less congested than EDSA, it has
its own bottleneck areas.

KEY CONGESTION POINTS:
- Market! Market! area (Taguig): Shopping district traffic
- Bonifacio Global City (BGC) exits: High corporate traffic
- Kalayaan Avenue (Makati): Bridge bottleneck
- Quezon City Memorial Circle: Roundabout congestion
- Batasan Hills: Government complex area

PEAK HOURS:
- Morning: 6:30 AM - 9:00 AM (northbound heavy)
- Evening: 5:00 PM - 8:00 PM (southbound heavy)

AVERAGE SPEEDS:
- Off-peak: 35-45 km/h
- Peak hours: 20-25 km/h
- Best alternative to EDSA during rush hours

SPECIAL CONSIDERATIONS:
- BGC traffic increases during lunch hours (11:30 AM - 1:30 PM)
- Weekend traffic is lighter than weekdays
- Several U-turn slots exist but cause delays
- Road widening projects ongoing in some sections

RECOMMENDATIONS:
- Preferred route for north-south travel during rush hours
- Use C5 instead of EDSA when going to BGC, Ortigas, or Quezon City
- Avoid Kalayaan Bridge during peak times
- Consider Tiendecitas alternate for BGC access
`.trim(),
    metadata: {
      source: 'MMDA Traffic Data',
      locations: ['C5', 'BGC', 'Market Market', 'Quezon City', 'Kalayaan'],
      timeOfDay: ['rush_hour', 'lunch_hour'],
      seasons: ['all_year'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'traffic_espana_avenue',
    title: 'España Avenue and University Belt Traffic',
    category: 'congestion_hotspots',
    content: `
España Avenue is a major east-west artery connecting Manila to Quezon City,
passing through the University Belt area. Severe congestion is common due
to high student population and commercial activity.

KEY CONGESTION POINTS:
- Quiapo Church area: Religious and commercial activity
- University Belt (Morayta, Recto): Student traffic
- Dimasalang Street: Hospital area (UST)
- Mabuhay Rotonda: Major intersection

PEAK HOURS:
- Morning: 6:00 AM - 9:00 AM (westbound heavy - toward Manila)
- Afternoon: 2:00 PM - 6:00 PM (eastbound heavy - toward QC)
- Enrollment periods (January, June, August): Extreme congestion

AVERAGE SPEEDS:
- Off-peak: 20-30 km/h
- Peak hours: 5-10 km/h (walking speed)
- Enrollment periods: 3-7 km/h

SPECIAL CONSIDERATIONS:
- Heavy jeepney and tricycle traffic
- Street vendors occupy road space
- Frequent accidents due to narrow lanes
- Pedestrian crossings are numerous

RECOMMENDATIONS:
- Avoid during school rush hours (6-8 AM, 2-6 PM)
- Use alternate routes via Aurora Boulevard or Araneta Avenue
- Schedule deliveries for 10 AM - 2 PM or after 7 PM
- Allow 2-3x normal travel time during enrollment periods
`.trim(),
    metadata: {
      source: 'Manila City Traffic Office',
      locations: ['España', 'Quiapo', 'University Belt', 'Recto', 'UST'],
      timeOfDay: ['rush_hour', 'school_hours'],
      seasons: ['enrollment_periods', 'all_year'],
      lastUpdated: Date.now(),
      priority: 'medium',
    },
  },
  {
    id: 'traffic_commonwealth',
    title: 'Commonwealth Avenue Traffic Patterns',
    category: 'congestion_hotspots',
    content: `
Commonwealth Avenue in Quezon City is the widest road in the Philippines
(18 lanes) but still experiences severe congestion due to high volume
and numerous intersections.

KEY CONGESTION POINTS:
- Philcoa area: Commercial district with mall
- Tandang Sora: Major intersection with market
- Batasan: Government complex
- Fairview: Terminus area with heavy traffic

PEAK HOURS:
- Morning: 6:00 AM - 9:00 AM (toward Manila)
- Evening: 5:00 PM - 8:00 PM (toward Fairview)

AVERAGE SPEEDS:
- Off-peak: 40-50 km/h (best in Metro Manila)
- Peak hours: 15-20 km/h
- Late night: 60+ km/h (expressway-like conditions)

SPECIAL FEATURES:
- Bus carousel system affects traffic flow
- Numerous U-turn slots cause weaving
- MRT construction along median
- Bicycle lane on outermost lane

RECOMMENDATIONS:
- Use Commonwealth for east-west travel despite congestion
- Stay in middle lanes to avoid U-turn weaving
- Best times: 10 AM - 3 PM, 9 PM - 6 AM
- Consider Luzon Avenue alternate for Fairview trips
`.trim(),
    metadata: {
      source: 'Quezon City Traffic Management',
      locations: ['Commonwealth', 'Philcoa', 'Tandang Sora', 'Batasan', 'Fairview'],
      timeOfDay: ['rush_hour', 'off_peak'],
      seasons: ['all_year'],
      lastUpdated: Date.now(),
      priority: 'medium',
    },
  },

  // ===== RUSH HOUR PATTERNS =====
  {
    id: 'rush_hour_morning',
    title: 'Morning Rush Hour Patterns (6:00 AM - 9:00 AM)',
    category: 'rush_hour_patterns',
    content: `
Metro Manila morning rush hour follows predictable patterns based on
work and school schedules. Traffic builds gradually from 5:30 AM
and peaks between 7:00-8:30 AM.

HEAVIEST ROUTES (SOUTHWARD MOVEMENT):
- EDSA: North to South (Balintawak to Makati)
- C5: North to South (QC to Taguig)
- Commonwealth: Toward Manila/Ortigas
- España: Toward Manila/University Belt
- Roxas Boulevard: Toward Manila CBD

MODERATE CONGESTION:
- Aurora Boulevard
- Shaw Boulevard
- Ortigas Avenue
- Marcos Highway

SPECIFIC TIME WINDOWS:
- 5:30-6:30 AM: Building congestion, 70-80% normal speed
- 6:30-8:00 AM: Peak congestion, 20-40% normal speed
- 8:00-9:00 AM: Gradual improvement, 50-70% normal speed

SPECIAL CONSIDERATIONS:
- Monday mornings are heaviest (weekend backlog)
- Friday mornings lighter than mid-week
- School holidays (April, May, December) reduce traffic by 30-40%
- Rain increases congestion by 50-100%

RECOMMENDATIONS:
- Start deliveries before 6:00 AM or after 9:30 AM
- Major routes before 6:30 AM are relatively clear
- Allow 2-3x normal travel time during peak
- School areas heaviest 6:30-7:30 AM
`.trim(),
    metadata: {
      source: 'MMDA Traffic Monitoring',
      locations: ['Metro Manila', 'EDSA', 'C5', 'CBD areas'],
      timeOfDay: ['morning_rush', 'early_morning'],
      seasons: ['school_year', 'all_year'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'rush_hour_evening',
    title: 'Evening Rush Hour Patterns (5:00 PM - 8:00 PM)',
    category: 'rush_hour_patterns',
    content: `
Evening rush hour in Metro Manila is more prolonged than morning rush,
starting around 4:30 PM and sometimes extending until 9:00 PM,
especially on Fridays.

HEAVIEST ROUTES (NORTHWARD/EASTWARD MOVEMENT):
- EDSA: South to North (Makati to QC)
- C5: South to North (Taguig to QC)
- Ortigas Avenue: Toward Quezon City
- Shaw Boulevard: Toward Mandaluyong/Pasig suburbs
- Aurora Boulevard: Toward Quezon City

SPECIFIC TIME WINDOWS:
- 4:30-5:30 PM: Building congestion, 60-70% normal speed
- 5:30-7:00 PM: Peak congestion, 15-35% normal speed
- 7:00-8:00 PM: Gradual improvement, 40-60% normal speed
- Fridays: Extended congestion until 9:00 PM

SPECIFIC BOTTLENECKS:
- Mall exits (SM Megamall, Trinoma, SM North)
- BGC exits: Corporate area outflow
- Ortigas CBD: Business district dispersal
- Makati CBD: Ayala Avenue exits

SPECIAL CONSIDERATIONS:
- Payday traffic (15th and 30th) increases mall congestion
- Friday evenings heaviest due to weekend exodus
- Holiday eves: Extreme congestion starting early afternoon
- Concert/events at Araneta or MOA cause localized gridlock

RECOMMENDATIONS:
- Schedule deliveries before 4:00 PM or after 8:30 PM
- Friday evenings: Avoid until after 9:00 PM
- Allow 2.5-3.5x normal travel time during peak
- Mall areas particularly heavy 6:00-8:00 PM
`.trim(),
    metadata: {
      source: 'MMDA Traffic Monitoring',
      locations: ['Metro Manila', 'EDSA', 'Ortigas', 'Makati', 'BGC'],
      timeOfDay: ['evening_rush', 'late_afternoon'],
      seasons: ['all_year', 'holiday_eves'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },

  // ===== SEASONAL VARIATIONS =====
  {
    id: 'rainy_season_impact',
    title: 'Rainy Season Traffic Impact (June - November)',
    category: 'seasonal_variations',
    content: `
The rainy season (habagat) from June to November significantly impacts
Metro Manila traffic. Even light rain can cause severe congestion due
to poor drainage and driving behavior.

TRAFFIC IMPACT LEVELS:
Light Rain (1-5 mm/hour):
- Congestion increases 30-50%
- Minor flash flooding in low areas
- Speed reduces to 60-70% of normal

Moderate Rain (5-15 mm/hour):
- Congestion increases 50-100%
- Several flooded intersections
- Speed reduces to 30-50% of normal
- Trip times double or triple

Heavy Rain/Typhoon (>15 mm/hour):
- Gridlock conditions, 100-200% congestion
- Widespread flooding (knee-deep or higher)
- Many roads become impassable
- Public transport suspended or reduced

FLOOD-PRONE AREAS:
- España Avenue (near UST)
- Taft Avenue (LRT Vito Cruz)
- C5-Kalayaan
- Araneta Avenue (G. Araneta)
- Roxas Boulevard (Parañaque)
- Marikina Valley (Marcos Highway)
- Navotas/Malabon coastal areas

TYPICAL FLOOD DEPTHS:
- 6-12 inches: Moderate slowdown, trucks can pass
- 12-24 inches: Severe congestion, only trucks/SUVs
- 24+ inches: Impassable, road closure

RECOMMENDATIONS:
- Check PAGASA rainfall forecasts before trips
- Avoid flood-prone areas during rain
- Use elevated roads (Skyway, elevated portions of C5)
- Allow 2-4x normal travel time during rain
- Consider trip postponement during typhoons
- Keep updated on MMDA flood bulletins
`.trim(),
    metadata: {
      source: 'MMDA + PAGASA',
      locations: ['Metro Manila', 'España', 'Taft', 'C5', 'Marikina'],
      timeOfDay: ['all_day'],
      seasons: ['rainy_season', 'typhoon_season'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'christmas_season_traffic',
    title: 'Christmas Season Traffic Patterns (September - January)',
    category: 'holiday_patterns',
    content: `
The Christmas season in the Philippines starts as early as September
(the "Ber" months) and peaks in December, creating unique traffic
patterns throughout Metro Manila.

TRAFFIC PATTERNS BY MONTH:
September - October:
- Gradual increase (10-20% above normal)
- Mall traffic increases on weekends
- Christmas bazaars cause localized congestion

November:
- Significant increase (20-40% above normal)
- Bonifacio Day (Nov 30) long weekend exodus
- Christmas shopping accelerates

December (WORST MONTH):
- Extreme congestion (50-100% above normal)
- 16th (start of 9-day Simbang Gabi): Morning rush starts 3:00 AM
- 24th-25th: Christmas Eve/Day - light traffic (holiday)
- 31st: New Year's Eve - afternoon/evening gridlock

HIGH-IMPACT AREAS:
- Divisoria: Year-round Christmas market, extreme gridlock
- Baclaran: Christmas lantern (parol) market
- Malls (SM, Robinsons, Ayala): Parking lot overflow to streets
- Churches: Midnight Mass (Misa de Gallo) traffic

SPECIFIC IMPACTS:
- Morning rush extends 4:00 AM - 10:00 AM (due to Simbang Gabi)
- Evening rush starts 3:00 PM (early shoppers)
- Weekend traffic equals weekday levels
- Truck bans adjusted (check MMDA advisories)

RECOMMENDATIONS:
- Avoid Divisoria completely during December
- Schedule deliveries early morning (4-6 AM) or late night (10 PM-12 AM)
- Allow 2-3x normal travel time December 1-23
- December 24, 25, 30, January 1: Light traffic (holidays)
- Consider alternate routes far from malls/churches
`.trim(),
    metadata: {
      source: 'MMDA Holiday Traffic Data',
      locations: ['Divisoria', 'Baclaran', 'Major Malls', 'Churches'],
      timeOfDay: ['all_hours'],
      seasons: ['christmas_season', 'ber_months'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'holy_week_traffic',
    title: 'Holy Week Traffic Patterns (March/April)',
    category: 'holiday_patterns',
    content: `
Holy Week (Semana Santa) is one of two major holiday periods in the
Philippines, dramatically reducing Metro Manila traffic as residents
leave for provinces.

TRAFFIC PATTERNS:
Holy Monday to Holy Wednesday:
- Light traffic (40-60% below normal)
- Easy movement throughout Metro Manila
- Optimal time for deliveries

Maundy Thursday to Easter Sunday:
- Very light traffic (70-80% below normal)
- "Ghost town" conditions in CBD areas
- Some establishments closed
- Best delivery days of the year

EASTER SUNDAY:
- Light traffic in morning
- Afternoon: Gradual return from provinces
- Light congestion at expressway exits (NLEX, SLEX)

EXODUS ROUTES (HEAVY OUTBOUND):
- NLEX Balintawak: Toward Central/North Luzon
- SLEX Alabang: Toward South Luzon/Bicol
- Coastal Road: Toward Cavite
- MacArthur Highway: Toward Bulacan/Pampanga

RECOMMENDATIONS:
- Schedule major deliveries for Maundy Thursday to Black Saturday
- Best delivery days: Maundy Thursday, Good Friday, Black Saturday
- Avoid expressway exits on Holy Wednesday (exodus) and Easter Sunday (return)
- CBD deliveries are very easy during Holy Week
- Plan for reduced workforce (many on vacation)
`.trim(),
    metadata: {
      source: 'MMDA Holiday Traffic Data',
      locations: ['NLEX', 'SLEX', 'CBD areas', 'Expressways'],
      timeOfDay: ['all_day'],
      seasons: ['holy_week', 'lent'],
      lastUpdated: Date.now(),
      priority: 'medium',
    },
  },

  // ===== ROUTE ALTERNATIVES =====
  {
    id: 'route_alternatives_edsa_c5',
    title: 'EDSA and C5 Alternative Routes',
    category: 'route_alternatives',
    content: `
When EDSA and C5 are congested, several alternative routes can save
significant time. These "secret routes" are known to local drivers
but not always obvious to navigation apps.

EDSA ALTERNATIVES (North-South):

1. Interior Routes (Makati/Manila):
   - Chino Roces (Pasong Tamo) - Good alternative to EDSA in Makati
   - Buendia - Connects to Skyway, avoids EDSA
   - Osmena Highway - From Manila to Makati

2. East-West Connectors:
   - Ortigas Avenue - Connects C5 to EDSA at Robinsons Galleria
   - Shaw Boulevard - C5 to EDSA via Mandaluyong
   - Aurora Boulevard - C5 to EDSA via Cubao

3. Quezon City Alternatives:
   - Mindanao Avenue - Parallel to Commonwealth, lighter traffic
   - Congressional Avenue - Good for QC内部 trips
   - Banawe - Street-level alternative to Quezon Avenue

C5 ALTERNATIVES:

1. Taguig to QC:
   - Lawton Avenue - From BGC to Kalayaan
   - Rizal Drive - BGC internal to C-5
   - J.P. Rizal - From Makati to Pasig

2. Eastern Manila:
   - Imelda Avenue - From Cainta to Pasig
   - Marcos Highway - From Marikina to QC
   - Ortigas Avenue Extension - From Cainta to Ortigas CBD

TIME SAVINGS:
- During EDSA peak: Alternatives save 30-50% time
- During C5 peak: Alternatives save 20-30% time
- Off-peak: Main routes are usually faster

RECOMMENDATIONS:
- Use Waze for real-time routing but verify with local knowledge
- Interior streets can be unpredictable due to barangay checkpoints
- Some alternatives have narrow lanes, difficult for trucks
- Consider vehicle size when choosing alternatives
`.trim(),
    metadata: {
      source: 'Local Driver Knowledge',
      locations: ['EDSA', 'C5', 'Makati', 'QC', 'BGC', 'Ortigas'],
      timeOfDay: ['rush_hour'],
      seasons: ['all_year'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'skyway_elevated_routes',
    title: 'Skyway and Elevated Route Advantages',
    category: 'route_alternatives',
    content: `
Elevated roads and Skyways provide the fastest routes through Metro
Manila, bypassing street-level congestion. These routes require tolls
but save significant time during peak hours.

SKYWAY SYSTEM:
- Skyway Stage 1: Buendia to Bicutan (9.5 km)
- Skyway Stage 2: Bicutan to Alabang (7.6 km)
- Skyway Stage 3: NLEX to Buendia (18.83 km) - NEW
- Total: 35+ km of elevated expressway

TOLL RATES (Class 1 - Cars):
- Stage 1: PHP 35-55 depending on exit
- Stage 2: PHP 30-50
- Stage 3: PHP 200+ (new expressway)
- Total NLEX to Alabang: PHP 300+ approx.

ADVANTAGES:
- Average speed: 60-80 km/h (vs. 10-15 km/h street level)
- Time saved: 50-70% during rush hours
- Protected from street-level flooding
- Consistent travel times

KEY EXITS AND ACCESS:
- NLEX Balintawak: Stage 3 start
- Buendia: Makati CBD access
- Gil Puyat/Ayala: Makati business district
- Osmeña: Manila/Port Area
- Bicutan: South Luzon Expressway
- Alabang: Southern Metro Manila terminus

SPECIAL CONSIDERATIONS:
- Height limit: 2.2 meters (no large trucks)
- Motorcycles not allowed on most sections
- Some exits have queues during peak hours
- Stage 3 new routes may have unfamiliar exits

RECOMMENDATIONS:
- Always use Skyway during rush hours if vehicle fits height limit
- Cost-benefit: Time saved is worth toll for urgent deliveries
- For trucks: Use street-level routes but avoid peak hours
- Stage 3 excellent for NLEX-SLEX trips, avoiding EDSA entirely
`.trim(),
    metadata: {
      source: 'Skyway Corporation',
      locations: ['Skyway', 'NLEX', 'SLEX', 'Buendia', 'Alabang'],
      timeOfDay: ['rush_hour', 'all_hours'],
      seasons: ['all_year'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },

  // ===== CONSTRUCTION ZONES =====
  {
    id: 'construction_zones_ongoing',
    title: 'Ongoing Construction Zones and Detours (2025)',
    category: 'construction_zones',
    content: `
Major infrastructure projects create long-term construction zones
throughout Metro Manila. These areas require special attention and
alternate route planning.

MAJOR PROJECTS:

1. MRT-7 Construction (Quezon City):
   - Route: Commonwealth Avenue to San Jose del Monte
   - Impact: Lane closures along Commonwealth
   - Duration: Until 2025/2026
   - Bottlenecks: Philcoa, Tandang Sora, Batasan
   - Alternative: Mindanao Avenue or Luzon Avenue

2. Pasig River Rehabilitation (Multiple Bridges):
   - Impact: Periodic bridge closures
   - Bridges affected: Ayala, Mabini, Lambingan
   - Duration: Phased until 2026
   - Alternative: Use downstream bridges (Pandacan, Nagtahan)

3. Road Widening Projects:
   - C5 Road widening (Taguig segment)
   - Quezon Avenue lane expansion
   - Alabang-Zapote Road improvements
   - Impact: Intermittent lane closures, 20-30% slowdown

4. Drainage System Upgrades:
   - Multiple locations in flood-prone areas
   - España, Taft, Araneta Avenue
   - Duration: Until end of 2025
   - Impact: Nighttime road closures, detours

TEMPORARY DETOURS:
- Follow MMDA advisory signs for construction detours
- Construction zones typically active 10 PM - 5 AM
- Some projects have weekend lane closures
- Flagmen are usually present - follow their directions

RECOMMENDATIONS:
- Check MMDA Facebook/Twitter for daily construction advisories
- Allow 15-30 extra minutes for construction zones
- Avoid affected areas during nighttime construction
- Plan alternate routes well before reaching construction zones
- Some zones require detours through narrow streets - difficult for trucks
`.trim(),
    metadata: {
      source: 'MMDA + DPWH',
      locations: ['Commonwealth', 'Pasig River bridges', 'C5', 'Alabang'],
      timeOfDay: ['all_hours', 'night_construction'],
      seasons: ['all_year', 'construction_period'],
      lastUpdated: Date.now(),
      priority: 'medium',
    },
  },

  // ===== WEATHER IMPACT =====
  {
    id: 'typhoon_traffic_protocol',
    title: 'Typhoon Traffic Protocols and Suspension',
    category: 'weather_impact',
    content: `
Metro Manila has specific protocols for severe weather events,
including automatic suspension of land, sea, and air travel
during typhoons and tropical storms.

SUSPENSION TRIGGERS (PAGASA Storm Signal Warnings):
Signal #1 (Winds 30-60 kph):
- Classes suspended at pre-school level
- Light traffic, some vehicles off road
- Deliveries can proceed with caution

Signal #2 (Winds 61-120 kph):
- Classes suspended at all levels
- Moderate traffic reduction
- Some delivery services suspended
- Consider trip postponement

Signal #3 (Winds 121-170 kph):
- ALL CLASSES SUSPENDED
- Government work suspended
- Heavy congestion then empties quickly
- Most delivery services suspended
- TRUCK BAN SUSPENDED (trucks can use all roads)

Signal #4 (Winds >171 kph):
- FULL EMERGENCY
- Most vehicles off road
- Emergency services only
- ALL deliveries suspended

FLOODING LEVELS:
- 0.5 meters: Trucks can pass, cars may stall
- 1.0 meters: Only large trucks
- 1.5+ meters: Impassable, rescue operations only

BRIDGE/TOLLWAY SUSPENSION:
- Skyway closes when winds exceed 65 kph (Signal #2)
- NLEX/SLEX may implement speed limits or closures
- Coastal roads (Roxas Blvd, Cavitex) dangerous during storm surge

RECOMMENDATIONS:
- Monitor PAGASA bulletins continuously during storm season
- Suspend deliveries when Signal #2 raised in Metro Manila
- NEVER attempt to cross flooded areas
- During Signal #3+, only emergency deliveries
- Resume deliveries 6-12 hours after signal lifted (assess conditions)
`.trim(),
    metadata: {
      source: 'PAGASA + MMDA + OCD',
      locations: ['Metro Manila', 'Skyway', 'NLEX', 'SLEX'],
      timeOfDay: ['all_hours'],
      seasons: ['typhoon_season'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'monsoon_traffic_impact',
    title: 'Southwest Monsoon (Habagat) Traffic Impact',
    category: 'weather_impact',
    content: `
The Southwest Monsoon (Habagat) from June to September brings
persistent rainfall not associated with specific typhoons but
causing widespread flooding and traffic disruption.

HABAGAT CHARACTERISTICS:
- Duration: June to September (peak July-August)
- Rainfall: Continuous light to moderate rain, occasional heavy downpours
- Flooding: Recurrent floods in same areas
- Traffic Impact: Chronic congestion during entire season

FLOOD-PRONE AREAS (RECURRING):
- España Blvd (Sampaloc): Knee-deep floods common
- Taft Ave (Pasay): LRT area floods
- C-5 Kalayaan: Underpass floods regularly
- Araneta Ave (Quezon City): Low-lying section
- Marikina Valley: River flooding affects Marcos Highway
- Navotas/Malabon: Coastal flooding during high tide

TRAFFIC PATTERNS DURING HABAGAT:
- Light rain: +30% travel time
- Moderate rain: +50-80% travel time
- Continuous rain: +100%+ travel time
- Post-rain: Floods persist 2-6 hours after rain stops

SPECIAL CONSIDERATIONS:
- Flood-prone areas flood even with light rain
- Some areas flood during high tide regardless of rain
- Morning floods common after overnight rain
- Flood depth difficult to predict in advance

RECOMMENDATIONS:
- Plan routes to avoid flood-prone areas during Habagat season
- Check MMDA flood map before trips
- Allow double travel time during rainy periods
- Keep alternative routes ready
- Consider trip postponement during continuous rain
- Monitor river levels (Marikina River) as early indicator
`.trim(),
    metadata: {
      source: 'PAGASA + MMDA Flood Control',
      locations: ['España', 'Taft', 'C5', 'Marikina', 'Navotas'],
      timeOfDay: ['all_hours'],
      seasons: ['habagat', 'rainy_season'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },

  // ===== BEST PRACTICES =====
  {
    id: 'manila_delivery_best_practices',
    title: 'Best Practices for Metro Manila Deliveries',
    category: 'route_alternatives',
    content: `
Successful delivery operations in Metro Manila require understanding
local traffic patterns, driver behavior, and practical considerations
specific to the Philippines.

OPTIMAL DELIVERY WINDOWS:

Best Times (in order of preference):
1. Late Night (10:00 PM - 5:00 AM): Lightest traffic, fastest routes
2. Mid-Morning (10:00 AM - 11:30 AM): Post-rush, pre-lunch
3. Mid-Afternoon (1:30 PM - 4:00 PM): Post-lunch, pre-evening rush

Worst Times:
1. Friday Evening (5:00 PM - 9:00 PM): Extended rush hour
2. Monday Morning (6:00 AM - 9:30 AM): Weekend backlog
3. Payday Afternoons (15th, 30th): Mall traffic

VEHICLE CONSIDERATIONS:

Motorcycles (Best for Manila traffic):
- Can weave through congestion
- 2-3x faster than cars in traffic
- Limited cargo capacity
- Higher accident risk
- No Skyway access

Cars/Vans:
- Balanced capacity and mobility
- Can use Skyway
- Vulnerable to congestion
- Parking challenges in dense areas

Trucks:
- Avoid rush hours (truck ban: 6 AM - 9 AM, 5 PM - 8 PM on major roads)
- Limited alternate routes (narrow streets)
- Subject to weight limits on some bridges
- Use truck bypass routes when available

LOCAL DRIVING CULTURE:
- Jeepneys stop anywhere - causes unpredictable delays
- Tricycles occupy lanes in some areas
- Pedestrians cross anywhere - defensive driving essential
- U-turn slots replace intersections in some areas
- "Counterflow" (wrong-way driving) occurs despite enforcement

NAVIGATION TIPS:
- Waze generally best for real-time traffic
- Google Maps good for overall planning
- Local knowledge beats apps for some routes
- Always have alternate routes planned
- Traffic enforcers (MMDA) may override traffic signals

COMMUNICATION:
- Call recipients for complex locations
- Barangay (neighborhood) checkpoints exist
- Security guards can provide directions
- Language: Filipino/English understood
`.trim(),
    metadata: {
      source: 'Local Logistics Experience',
      locations: ['Metro Manila', 'All Areas'],
      timeOfDay: ['all_hours'],
      seasons: ['all_year'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'traffic_app_reliability',
    title: 'Navigation App Reliability in Metro Manila',
    category: 'route_alternatives',
    content: `
Navigation apps (Waze, Google Maps) have varying reliability in Metro
Manila depending on real-time conditions and data quality.

WAZE - MMDA PARTNERSHIP:
Strengths:
- Best real-time traffic data (crowdsourced)
- MMDA integration for official traffic alerts
- Excellent for avoiding incidents
- Finds creative alternate routes

Weaknesses:
- Sometimes routes through very narrow streets
- May not account for truck restrictions
- ETA can be optimistic in severe congestion
- Re-routing can be excessive

GOOGLE MAPS:
Strengths:
- Better overall route planning
- Consistent routing (less re-routing)
- Good for unfamiliar areas
- Integrated with Street View

Weaknesses:
- Less current real-time data
- Slower to update incidents
- May not know local closures/construction
- Less creative in finding alternates

RECOMMENDATIONS:
- Use Waze for real-time navigation in traffic
- Use Google Maps for initial trip planning
- Cross-check both apps for critical deliveries
- Local driver knowledge trumps apps in some areas
- Follow MMDA Twitter/Facebook for major incidents
- Don't blindly follow apps into suspiciously narrow streets

SPECIAL CONSIDERATIONS:
- Both apps may not know recent flooding
- Apps don't account for temporary road closures
- Traffic enforcer instructions override app directions
- Some one-way streets not properly marked in apps
- Barangay checkpoints not in app databases
`.trim(),
    metadata: {
      source: 'App Performance Analysis',
      locations: ['Metro Manila'],
      timeOfDay: ['all_hours'],
      seasons: ['all_year'],
      lastUpdated: Date.now(),
      priority: 'medium',
    },
  },
];
