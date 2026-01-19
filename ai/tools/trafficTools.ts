/**
 * Traffic Knowledge Tools for Genkit
 *
 * These tools allow AI flows to query the Metro Manila traffic knowledge
 * base for route optimization and delivery time estimation.
 *
 * @module ai/tools/trafficTools
 */

import { z } from 'zod';

import { ai } from '../genkit.config';

/**
 * Tool: Retrieves traffic patterns for specific locations
 *
 * This tool enables AI flows to access traffic knowledge for route
 * optimization, helping estimate travel times and suggest optimal
 * delivery windows.
 */
export const getTrafficPatterns = ai.defineTool(
  {
    name: 'getTrafficPatterns',
    description: `
Retrieves traffic pattern information for Metro Manila locations.

Use this tool when:
- Planning delivery routes through Metro Manila
- Estimating travel times for specific routes
- Determining optimal delivery windows
- Checking for congestion hotspots on planned routes
- Evaluating seasonal traffic impacts (rainy season, holidays)

Returns detailed traffic patterns including:
- Average speeds by time of day
- Rush hour patterns
- Congestion hotspots
- Alternative route suggestions
- Seasonal variations
    `.trim(),
    inputSchema: z.object({
      locations: z.array(z.string()).describe(
        'Array of locations the route passes through (e.g., ["EDSA", "Makati", "Ortigas"])'
      ),
      timeOfDay: z.enum([
        'morning_rush',
        'evening_rush',
        'mid_day',
        'late_night',
        'all_day',
      ]).optional().describe(
        'Time of day for traffic prediction'
      ),
      season: z.enum([
        'rainy_season',
        'christmas_season',
        'holy_week',
        'normal',
      ]).optional().describe(
        'Season for traffic prediction'
      ),
    }),
    outputSchema: z.object({
      summary: z.string().describe('Overall traffic assessment'),
      locations: z.array(z.object({
        name: z.string(),
        conditions: z.string(),
        averageSpeed: z.string(),
        recommendations: z.array(z.string()),
      })),
      optimalWindows: z.array(z.string()).describe('Best delivery time windows'),
      alternatives: z.array(z.string()).describe('Alternative route suggestions'),
      alerts: z.array(z.string()).describe('Traffic alerts or warnings'),
    }),
  },
  async ({ locations, timeOfDay = 'all_day', season = 'normal' }, context) => {
    // Query traffic knowledge from Convex
    const relevantDocs = await context.runQuery('knowledge_docs:getTrafficKnowledgeForRoute', {
      locations,
      limit: 10,
    });

    // Process documents into structured response
    const locationInfo: Array<{
      name: string;
      conditions: string;
      averageSpeed: string;
      recommendations: string[];
    }> = [];

    const optimalWindows: string[] = [];
    const alternatives: string[] = [];
    const alerts: string[] = [];

    // Extract information from documents
    for (const doc of relevantDocs) {
      const content = doc.content;
      const title = doc.title;

      // Extract location-specific information
      for (const loc of locations) {
        if (content.toLowerCase().includes(loc.toLowerCase())) {
          const speedMatch = content.match(/(\d+)-(\d+)\s*km\/h/);
          const avgSpeed = speedMatch
            ? `${speedMatch[1]}-${speedMatch[2]} km/h`
            : 'Unknown';

          const conditions = timeOfDay === 'all_day'
            ? 'Varies by time - see recommendations'
            : season === 'rainy_season'
            ? 'Highly variable - rain increases congestion 50-100%'
            : 'Normal patterns';

          const recommendations: string[] = [];

          // Extract recommendations from content
          const recMatch = content.match(/RECOMMENDATIONS:\s*\n((?:- .+\n?)+)/i);
          if (recMatch) {
            const lines = recMatch[1].split('\n');
            for (const line of lines) {
              if (line.startsWith('- ')) {
                recommendations.push(line.substring(2).trim());
              }
            }
          }

          if (!locationInfo.find(l => l.name === loc)) {
            locationInfo.push({
              name: loc,
              conditions,
              averageSpeed: avgSpeed,
              recommendations: recommendations.slice(0, 3),
            });
          }
        }
      }

      // Extract optimal windows
      if (title.includes('Best Practices') || title.includes('Delivery')) {
        const windowMatch = content.match(
          /Best Times:?\n((?:\d.+\n?)+)/i
        );
        if (windowMatch) {
          const lines = windowMatch[1].split('\n');
          for (const line of lines) {
            if (line.trim() && line.match(/\d/)) {
              optimalWindows.push(line.trim());
            }
          }
        }
      }

      // Extract alternatives
      if (title.includes('Alternative') || title.includes('Route')) {
        const altMatch = content.match(
          /(?:ALTERNATIVES|Alternative Routes):?\n((?:.+\n?)+)/i
        );
        if (altMatch) {
          const lines = altMatch[1].split('\n');
          for (const line of lines) {
            if (line.trim() && !line.startsWith(' ')) {
              alternatives.push(line.trim());
            }
          }
        }
      }

      // Extract alerts
      if (season === 'rainy_season' && title.includes('Rain')) {
        alerts.push('Rainy season: Expect 50-100% increased congestion during rain');
      }
      if (season === 'christmas_season' && title.includes('Christmas')) {
        alerts.push('Christmas season: Expect 50-100% increased congestion');
      }
    }

    // Generate summary
    const hasCongestion = locationInfo.some(
      l => l.averageSpeed.includes('10-15') || l.averageSpeed.includes('15-20')
    );

    const summary = hasCongestion
      ? `Heavy congestion expected on this route. Average speeds will be significantly below normal. Consider rescheduling deliveries to off-peak hours or using alternative routes.`
      : `Moderate traffic conditions expected. Route is passable but may experience delays during peak hours.`;

    // Add default optimal windows if none found
    if (optimalWindows.length === 0) {
      optimalWindows.push(
        'Late Night: 10:00 PM - 5:00 AM (lightest traffic)',
        'Mid-Morning: 10:00 AM - 11:30 AM (post-rush)',
        'Mid-Afternoon: 1:30 PM - 4:00 PM (pre-evening rush)'
      );
    }

    // Add default alerts based on time/season
    if (timeOfDay === 'morning_rush') {
      alerts.push('Morning rush hour: 6:00-9:00 AM - expect heavy congestion');
    }
    if (timeOfDay === 'evening_rush') {
      alerts.push('Evening rush hour: 5:00-8:00 PM - expect heavy congestion');
    }

    return {
      summary,
      locations: locationInfo,
      optimalWindows: optimalWindows.slice(0, 5),
      alternatives: alternatives.slice(0, 5),
      alerts: alerts.slice(0, 5),
    };
  }
);

/**
 * Tool: Estimates travel time with traffic considerations
 *
 * Provides AI-powered travel time estimates that account for
 * Metro Manila traffic patterns, congestion, and seasonal factors.
 */
export const estimateTravelTime = ai.defineTool(
  {
    name: 'estimateTravelTime',
    description: `
Estimates travel time for a Metro Manila route considering traffic patterns.

Use this tool when:
- Providing delivery time estimates to customers
- Planning delivery schedules
- Calculating route durations
- Assessing impact of traffic on delivery times

Factors considered:
- Route distance
- Time of day
- Seasonal variations
- Known congestion points
- Weather impacts (if specified)
    `.trim(),
    inputSchema: z.object({
      distanceKm: z.number().describe('Distance in kilometers'),
      locations: z.array(z.string()).describe('Major locations on route'),
      timeOfDay: z.enum([
        'morning_rush',
        'evening_rush',
        'mid_day',
        'late_night',
      ]).describe('Time of travel'),
      isRainy: z.boolean().optional().describe('True if currently raining or forecasted'),
      isHolidaySeason: z.boolean().optional().describe('True if Christmas/Holy week period'),
    }),
    outputSchema: z.object({
      estimatedMinutes: z.number().describe('Estimated travel time in minutes'),
      range: z.object({
        min: z.number(),
        max: z.number(),
      }).describe('Optimistic and pessimistic estimates'),
      factors: z.array(z.string()).describe('Factors affecting the estimate'),
      confidence: z.enum(['high', 'medium', 'low']).describe('Confidence level'),
    }),
  },
  async ({ distanceKm, locations, timeOfDay, isRainy = false, isHolidaySeason = false }, context) => {
    // Base speed (km/h) by time of day
    const baseSpeeds = {
      morning_rush: 15,
      evening_rush: 12,
      mid_day: 25,
      late_night: 40,
    };

    let avgSpeed = baseSpeeds[timeOfDay];
    const factors: string[] = [];
    let totalReduction = 0;

    // Apply location-based adjustments
    for (const loc of locations) {
      const locLower = loc.toLowerCase();
      if (locLower.includes('edsa')) {
        avgSpeed *= 0.7;
        totalReduction += 30;
        factors.push('EDSA congestion: -30% speed');
      }
      if (locLower.includes('c5')) {
        avgSpeed *= 0.8;
        totalReduction += 20;
        factors.push('C5 traffic: -20% speed');
      }
      if (locLower.includes('espana') || locLower.includes('quiapo')) {
        avgSpeed *= 0.6;
        totalReduction += 40;
        factors.push('España/University Belt: -40% speed');
      }
      if (locLower.includes('commonwealth')) {
        avgSpeed *= 0.85;
        totalReduction += 15;
        factors.push('Commonwealth: -15% speed');
      }
    }

    // Apply weather adjustments
    if (isRainy) {
      avgSpeed *= 0.5;
      totalReduction += 50;
      factors.push('Rain: -50% speed');
    }

    // Apply seasonal adjustments
    if (isHolidaySeason) {
      avgSpeed *= 0.7;
      totalReduction += 30;
      factors.push('Holiday season: -30% speed');
    }

    // Calculate travel time
    const estimatedMinutes = (distanceKm / avgSpeed) * 60;

    // Calculate range
    const range = {
      min: Math.round(estimatedMinutes * 0.7),
      max: Math.round(estimatedMinutes * 1.5),
    };

    // Determine confidence
    let confidence: 'high' | 'medium' | 'low';
    if (totalReduction < 30 && !isRainy) {
      confidence = 'high';
    } else if (totalReduction < 60 || (isRainy && totalReduction < 80)) {
      confidence = 'medium';
    } else {
      confidence = 'low';
    }

    // Add base time of day factor
    if (timeOfDay === 'morning_rush') {
      factors.push('Morning rush hour (6-9 AM)');
    } else if (timeOfDay === 'evening_rush') {
      factors.push('Evening rush hour (5-8 PM)');
    }

    return {
      estimatedMinutes: Math.round(estimatedMinutes),
      range,
      factors,
      confidence,
    };
  }
);

/**
 * Tool: Gets traffic alerts for Metro Manila
 *
 * Retrieves current traffic alerts, construction zones, and
 * special events affecting traffic flow.
 */
export const getTrafficAlerts = ai.defineTool(
  {
    name: 'getTrafficAlerts',
    description: `
Retrieves current traffic alerts and incidents for Metro Manila.

Use this tool when:
- Checking for current traffic disruptions
- Planning routes around incidents
- Assessing real-time traffic conditions

Alerts include:
- Construction zones
- Road closures
- Flood warnings
- Special events
- Accident reports
    `.trim(),
    inputSchema: z.object({
      locations: z.array(z.string()).optional().describe(
        'Specific locations to check (optional)'
      ),
    }),
    outputSchema: z.object({
      alerts: z.array(z.object({
        type: z.enum(['construction', 'flood', 'closure', 'event', 'accident']),
        severity: z.enum(['low', 'medium', 'high', 'critical']),
        location: z.string(),
        description: z.string(),
        expectedDuration: z.string().optional(),
      })),
      summary: z.string(),
    }),
  },
  async ({ locations = [] }, context) => {
    // Query construction zone documents
    const allDocs = await context.runQuery('knowledge_docs:getDocsByCategory', {
      category: 'traffic_construction_zones',
    });

    const alerts: Array<{
      type: 'construction' | 'flood' | 'closure' | 'event' | 'accident';
      severity: 'low' | 'medium' | 'high' | 'critical';
      location: string;
      description: string;
      expectedDuration?: string;
    }> = [];

    // Extract alerts from construction documents
    for (const doc of allDocs) {
      const content = doc.content;
      const title = doc.title;

      // Parse construction zones
      const constructionMatch = content.matchAll(
        /(\d+\.\s+[^:]+):\n([^]+\n?)(?=\n\d+\.|$)/g
      );

      for (const match of constructionMatch) {
        const location = match[1].trim();
        const details = match[2].trim();

        // Check if location matches requested locations
        const isRelevant =
          locations.length === 0 ||
          locations.some(reqLoc =>
            location.toLowerCase().includes(reqLoc.toLowerCase()) ||
            details.toLowerCase().includes(reqLoc.toLowerCase())
          );

        if (isRelevant) {
          // Extract expected duration
          const durationMatch = details.match(/Duration:\s*([^.\n]+)/i);
          const expectedDuration = durationMatch
            ? durationMatch[1].trim()
            : undefined;

          alerts.push({
            type: 'construction',
            severity: 'medium',
            location,
            description: details.substring(0, 200),
            expectedDuration,
          });
        }
      }
    }

    // Add seasonal flood alerts during rainy season
    const currentMonth = new Date().getMonth();
    const isRainySeason = currentMonth >= 5 && currentMonth <= 10; // June to November

    if (isRainySeason && (locations.length === 0 || locations.some(l =>
      l.toLowerCase().includes('espa') ||
      l.toLowerCase().includes('taft') ||
      l.toLowerCase().includes('marikina')
    ))) {
      alerts.push({
        type: 'flood',
        severity: 'high',
        location: 'Metro Manila - Flood-prone areas',
        description: 'Rainy season active. España, Taft, and Marikina areas prone to flooding. Monitor MMDA flood bulletins.',
        expectedDuration: 'Until November',
      });
    }

    // Generate summary
    const criticalCount = alerts.filter(a => a.severity === 'critical').length;
    const highCount = alerts.filter(a => a.severity === 'high').length;

    let summary = `Found ${alerts.length} active alerts`;
    if (criticalCount > 0) {
      summary += `, including ${criticalCount} critical`;
    } else if (highCount > 0) {
      summary += `, including ${highCount} high priority`;
    }

    return {
      alerts,
      summary,
    };
  }
);

// Export all tools
export const trafficTools = {
  getTrafficPatterns,
  estimateTravelTime,
  getTrafficAlerts,
};
