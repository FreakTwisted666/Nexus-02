# Metro Manila Traffic Patterns Knowledge Base

Comprehensive traffic pattern data for Metro Manila to support AI-powered route optimization and delivery time estimation in the NEXUS fleet management platform.

## Overview

This module provides:
- **15+ knowledge documents** covering all major Metro Manila traffic scenarios
- **Vector embeddings** (768 dimensions) using Google's text-embedding-004
- **RAG integration** with Convex for semantic search
- **Genkit tools** for AI flows to query traffic knowledge
- **Comprehensive coverage** of EDSA, C5, and major arterial roads

## Knowledge Categories

### 1. Congestion Hotspots
- **EDSA Main**: 23.8km artery with 10-15 km/h peak speeds
- **C5 Corridor**: Alternative route with 20-25 km/h peak speeds
- **España Avenue**: University Belt congestion (5-10 km/h peak)
- **Commonwealth Avenue**: Widest road (18 lanes) with 15-20 km/h peaks

### 2. Rush Hour Patterns
- **Morning Rush** (6-9 AM): Southbound movement heaviest
- **Evening Rush** (5-8 PM): Northbound movement heaviest
- **Friday Extended**: Until 9:00 PM due to weekend exodus
- **School Hours**: University Belt areas heavily affected

### 3. Seasonal Variations
- **Rainy Season** (June-Nov): 50-100% congestion increase
- **Flood-Prone Areas**: España, Taft, C5-Kalayaan, Marikina Valley
- **Christmas Season** (Sep-Jan): 50-100% congestion increase
- **Holy Week** (Mar/Apr): 70-80% traffic reduction

### 4. Route Alternatives
- **EDSA Alternatives**: Chino Roces, Buendia, interior streets
- **C5 Alternatives**: Lawton, Rizal Drive, J.P. Rizal
- **Skyway System**: 60-80 km/h average, PHP 300+ toll for full length

### 5. Construction Zones
- **MRT-7 Construction**: Commonwealth until 2026
- **Pasig River Bridges**: Periodic closures until 2026
- **Road Widening**: C5, Quezon Avenue, Alabang-Zapote
- **Drainage Upgrades**: España, Taft, Araneta until end 2025

### 6. Weather Impact
- **Typhoon Protocols**: Signal-based suspension guidelines
- **Monsoon Impact**: Chronic flooding during Habagat
- **Flood Depths**: Speed reductions and road closures

### 7. Best Practices
- **Optimal Windows**: Late night (10 PM-5 AM), mid-morning, mid-afternoon
- **Vehicle Considerations**: Motorcycles vs cars vs trucks
- **Navigation Apps**: Waze vs Google Maps reliability
- **Local Driving Culture**: Jeepneys, tricycles, counterflow

## File Structure

```
ai/rag/
├── index.ts                      # RAG module exports
├── trafficPatterns.ts            # Main knowledge base (15+ docs)
├── trafficPatterns.test.ts       # Comprehensive unit tests
├── initTrafficKnowledge.ts       # Embedding generation script
└── README.md                     # This file

ai/lib/
└── embeddings.ts                 # Embedding utilities (text-embedding-004)

convex/knowledge_docs/
├── queries.ts                    # RAG search queries
└── mutations.ts                  # Knowledge CRUD operations

ai/tools/
└── trafficTools.ts               # Genkit tools for AI flows
```

## Installation & Setup

### 1. Install Dependencies

```bash
npm install @google/generative-ai
```

### 2. Set Environment Variables

```bash
# .env file
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXX
CONVEX_URL=convex://your-deployment-id
```

### 3. Initialize Knowledge Base

Generate embeddings and insert into Convex:

```bash
npx tsx ai/rag/initTrafficKnowledge.ts
```

This will:
- Create text chunks from all knowledge documents
- Generate 768-dim embeddings using text-embedding-004
- Insert documents into Convex `knowledge_docs` table
- Provide progress tracking and cost estimates

**Estimated Cost**: ~$0.005-0.010 for full initialization (100 chunks × $0.0001/1K tokens)

### 4. Verify Installation

```bash
npx tsx ai/rag/trafficPatterns.test.ts
```

## Usage

### In Genkit Flows

```typescript
import { ai } from './genkit.config';
import { getTrafficPatterns, estimateTravelTime } from './tools/trafficTools';

// Flow with traffic-aware routing
export const planDeliveryRoute = ai.defineFlow(
  {
    name: 'planDeliveryRoute',
    inputSchema: z.object({
      pickup: z.object({ lat: z.number(), lng: z.number() }),
      delivery: z.object({ lat: z.number(), lng: z.number() }),
      locations: z.array(z.string()),
    }),
    outputSchema: z.object({
      route: z.object({ /* ... */ }),
      estimatedTime: z.number(),
      recommendations: z.array(z.string()),
    }),
  },
  async (input, context) => {
    // Get traffic patterns for route
    const traffic = await ai.tool('getTrafficPatterns')({
      locations: input.locations,
      timeOfDay: 'morning_rush',
    });

    // Estimate travel time
    const timeEstimate = await ai.tool('estimateTravelTime')({
      distanceKm: 15,
      locations: input.locations,
      timeOfDay: 'morning_rush',
    });

    return {
      route: optimizedRoute,
      estimatedTime: timeEstimate.estimatedMinutes,
      recommendations: traffic.optimalWindows,
    };
  }
);
```

### In Convex Actions

```typescript
// convex/myAction.ts
import { v } from 'convex/values';
import { action } from './_generated/server';
import { ai } from '../ai/genkit.config';

export const planRoute = action({
  args: {
    locations: v.array(v.string()),
    timeOfDay: v.string(),
  },
  handler: async (ctx, args) => {
    // Query traffic knowledge
    const relevantDocs = await ctx.runQuery('knowledge_docs:searchSimilarDocs', {
      queryEmbedding: await generateEmbedding(`Traffic patterns for ${args.locations.join(', ')}`),
      category: 'traffic_congestion_hotspots',
      limit: 5,
    });

    // Use context in prompt
    const trafficContext = relevantDocs.map(doc => doc.content).join('\n\n');

    return trafficContext;
  },
});
```

### Direct API Access

```typescript
import {
  filterTrafficKnowledge,
  getTrafficContextForRoute,
  formatTrafficContext,
  getTrafficSummary,
} from './ai/rag';

// Get EDSA traffic summary
const summary = getTrafficSummary('EDSA');
console.log(summary?.congestionLevel); // 'severe'
console.log(summary?.averageSpeed); // { offPeak: 35, peak: 12, unit: 'km/h' }

// Get route context
const routeContext = getTrafficContextForRoute(
  ['EDSA', 'Makati', 'Ortigas'],
  'evening_rush',
  'rainy_season'
);

// Format for AI prompt
const formattedContext = formatTrafficContext(routeContext);
```

## Genkit Tools

### getTrafficPatterns

Retrieves traffic patterns for specific locations.

```typescript
const result = await getTrafficPatterns({
  locations: ['EDSA', 'Makati'],
  timeOfDay: 'morning_rush',
  season: 'rainy_season',
});
```

**Returns:**
- `summary`: Overall traffic assessment
- `locations`: Array of location-specific conditions
- `optimalWindows`: Best delivery time windows
- `alternatives`: Alternative route suggestions
- `alerts`: Traffic alerts and warnings

### estimateTravelTime

Estimates travel time considering traffic patterns.

```typescript
const estimate = await estimateTravelTime({
  distanceKm: 20,
  locations: ['EDSA', 'C5'],
  timeOfDay: 'evening_rush',
  isRainy: true,
  isHolidaySeason: false,
});
```

**Returns:**
- `estimatedMinutes`: Estimated travel time
- `range`: Optimistic/pessimistic estimates
- `factors`: Factors affecting the estimate
- `confidence`: Confidence level (high/medium/low)

### getTrafficAlerts

Retrieves current traffic alerts and incidents.

```typescript
const alerts = await getTrafficAlerts({
  locations: ['EDSA', 'Commonwealth'],
});
```

**Returns:**
- `alerts`: Array of active alerts (construction, floods, closures)
- `summary`: Alert summary

## Testing

Run the comprehensive test suite:

```bash
# Run all tests
npm test ai/rag/trafficPatterns.test.ts

# Run with coverage
npm test -- --coverage ai/rag/trafficPatterns.test.ts

# Run specific test
npm test -- -t "should filter by location"
```

Test coverage:
- ✅ Knowledge document structure and content
- ✅ Filtering by location, category, time, season
- ✅ Route context retrieval
- ✅ Context formatting for AI
- ✅ Traffic summary generation
- ✅ Embedding chunk creation
- ✅ RAG export format
- ✅ Document quality validation

## Data Sources

Traffic knowledge is sourced from:
- **MMDA** (Metropolitan Manila Development Authority)
- **PAGASA** (Philippine Atmospheric, Geophysical and Astronomical Services Administration)
- **Local government traffic offices** (Manila, Quezon City, Makati, etc.)
- **Skyway Corporation**
- **DPWH** (Department of Public Works and Highways)

## Maintenance

### Quarterly Review
Knowledge documents should be reviewed quarterly for:
- Construction zone updates
- New traffic patterns
- Seasonal adjustments
- Source verification

### Update Process

1. Update `trafficPatterns.ts` with new information
2. Update `lastUpdated` timestamp in metadata
3. Re-run initialization script:
   ```bash
   npx tsx ai/rag/initTrafficKnowledge.ts
   ```
4. Verify with tests:
   ```bash
   npm test ai/rag/trafficPatterns.test.ts
   ```

## Performance

### Embedding Generation
- **Chunk Size**: ~500 tokens per chunk
- **Total Chunks**: ~100 chunks for full knowledge base
- **Generation Time**: ~30-60 seconds
- **Cost**: $0.005-0.010 per full initialization

### Vector Search
- **Dimensions**: 768 (text-embedding-004)
- **Index**: HNSW (Hierarchical Navigable Small World)
- **Search Time**: <100ms for 1000 documents
- **Accuracy**: High semantic similarity

## API Reference

### Functions

| Function | Description | Returns |
|----------|-------------|---------|
| `filterTrafficKnowledge()` | Filter docs by criteria | `TrafficKnowledgeDoc[]` |
| `getTrafficContextForRoute()` | Get context for specific route | `TrafficKnowledgeDoc[]` |
| `formatTrafficContext()` | Format docs for AI prompt | `string` |
| `getTrafficSummary()` | Get traffic summary for location | Summary object |
| `createEmbeddingChunks()` | Create chunks for embedding | `string[]` |
| `getAllTrafficKnowledgeForRAG()` | Export for RAG indexing | RAG document array |

### Types

```typescript
interface TrafficKnowledgeDoc {
  id: string;
  title: string;
  category: TrafficCategory;
  content: string;
  embedding?: number[];
  metadata: {
    source: string;
    locations: string[];
    timeOfDay?: string[];
    seasons?: string[];
    lastUpdated: number;
    priority: 'high' | 'medium' | 'low';
  };
}

type TrafficCategory =
  | 'congestion_hotspots'
  | 'rush_hour_patterns'
  | 'seasonal_variations'
  | 'route_alternatives'
  | 'construction_zones'
  | 'weather_impact'
  | 'holiday_patterns';
```

## Troubleshooting

### Issue: Embedding generation fails

**Solution**: Check GEMINI_API_KEY is valid and has API access:
```bash
echo $GEMINI_API_KEY
```

### Issue: Vector search returns no results

**Solution**: Verify knowledge base is initialized:
```typescript
const stats = await ctx.runQuery('knowledge_docs:getKnowledgeStats', {});
console.log(stats.totalDocuments); // Should be > 0
```

### Issue: Tests fail with "document not found"

**Solution**: Ensure all required documents exist in `trafficPatterns.ts`:
```bash
npm test ai/rag/trafficPatterns.test.ts
```

## License

Part of the NEXUS Fleet Management Platform.

## Contributing

When adding new traffic knowledge:

1. Create new document in `trafficPatterns.ts`
2. Follow existing structure with title, category, content, metadata
3. Add tests to `trafficPatterns.test.ts`
4. Update this README with new information
5. Re-initialize embeddings

## Support

For issues or questions:
- GitHub Issues: [NEXUS Repository]
- Documentation: `docs/` directory
- Genkit Docs: https://github.com/firebase/genkit
