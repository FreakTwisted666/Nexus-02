# NEXUS AI Module - Technical Specification

## 1. Overview

The NEXUS AI Module is built on **Google Genkit** and provides production-grade AI orchestration for fleet management operations. It serves as the intelligence layer, enabling autonomous decision-making, fraud detection, predictive maintenance, and conversational assistance.

### Core Technologies
- **AI Framework**: Google Genkit 1.25+
- **Primary Model**: Gemini 2.0 Flash (cost-effective, multimodal)
- **Secondary Model**: Gemini 1.5 Pro (complex reasoning)
- **Fallback Model**: GPT-4o Mini
- **Observability**: Firebase + OpenTelemetry
- **RAG Knowledge Base**: Firestore with Convex vector embeddings

---

## 2. Architecture

### 2.1 Directory Structure

```
ai/
├── SPEC.md                      # This document
├── genkit.config.ts             # Genkit initialization
├── flows/                       # AI workflows
│   ├── autoDispatch.ts          # Driver assignment optimization
│   ├── fraudDetection.ts        # GPS anomaly detection
│   ├── predictiveMaintenance.ts # Vehicle service prediction
│   ├── managerAssistant.ts      # Conversational AI
│   └── routeOptimization.ts     # Multi-stop route planning
│
├── tools/                       # LLM-callable functions
│   ├── convexTools.ts           # Bridge to Convex queries/mutations
│   ├── externalApiTools.ts      # OpenRouteService, etc.
│   └── validationTools.ts       # Geofence, teleportation checks
│
├── prompts/                     # DotPrompt templates
│   ├── dispatch-optimizer.prompt
│   ├── fraud-classifier.prompt
│   ├── maintenance-analyzer.prompt
│   └── assistant-system.prompt
│
└── rag/                         # Knowledge retrieval
    ├── trafficPatterns.ts       # Manila traffic knowledge
    ├── maintenanceGuides.ts     # Vehicle service docs
    └── regulations.ts           # PH transport regulations
```

### 2.2 Data Flow

```
[Mobile App] → Convex Action → Genkit Flow
                                  │
                                  ├─→ [Tools] → Convex Queries
                                  │             → External APIs
                                  │
                                  ├─→ [Prompt] → LLM (Gemini)
                                  │
                                  └─→ [Output] → Convex Mutation
                                                  → Audit Log
                                                  → Firebase Trace
```

---

## 3. Genkit Configuration

### 3.1 Base Configuration

```typescript
// ai/genkit.config.ts
import { genkit } from 'genkit';
import { googleAI, googleai } from '@genkit-ai/google-genai';
import { firebase } from '@genkit-ai/firebase';
import { dotprompt } from '@genkit-ai/dotprompt';

export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
    }),
    firebase({
      projectId: process.env.FIREBASE_PROJECT_ID,
      enableTelemetry: true,
      metadata: {
        service: 'nexus-ai',
        version: '1.0.0',
      },
    }),
    dotprompt(),
  ],

  // Default model (can be overridden per-flow)
  model: googleai('gemini-2.0-flash-exp'),

  // Global config
  config: {
    temperature: 0.3,
    maxOutputTokens: 2048,
    topP: 0.95,
    topK: 40,
  },
});

// Model selection helper
export function selectModel(
  tier: 'free' | 'pro' | 'enterprise',
  complexity: 'low' | 'medium' | 'high'
) {
  if (complexity === 'high' && tier === 'enterprise') {
    return googleai('gemini-1.5-pro');
  }
  return googleai('gemini-2.0-flash-exp');
}
```

### 3.2 Environment Variables

```bash
# AI Configuration
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXX
OPENAI_API_KEY=sk-xxxxx  # Optional fallback
FIREBASE_PROJECT_ID=nexus-fleet-prod

# Feature Flags
ENABLE_AI_AUTO_DISPATCH=true
ENABLE_FRAUD_DETECTION=true
ENABLE_PREDICTIVE_MAINTENANCE=true
ENABLE_GENKIT_TRACING=true
```

---

## 4. AI Workflows (Flows)

### 4.1 Auto-Dispatch Flow

**Purpose**: Optimize driver-to-shipment assignments based on location, capacity, traffic, and time windows.

**Input Schema** (Zod):
```typescript
{
  companyId: string;
  timeWindow: string;           // e.g., "2 hours"
  maxRecommendations: number;   // Default: 3
  optimizationGoals: string[];  // ['minimize_distance', 'balance_workload']
}
```

**Output Schema**:
```typescript
{
  recommendations: Array<{
    shipmentId: string;
    driverId: string;
    driverName: string;
    confidence: number;         // 0-1
    reasoning: string;
    estimatedCompletion: string; // HH:MM format
    route: {
      distance: number;         // meters
      duration: number;         // minutes
      trafficDelay: number;     // minutes
    };
  }>;
  alternativeOptions: Array<{
    scenario: string;
    tradeoffs: string;
  }>;
  reasoning: string;
  tokensUsed: number;
}
```

**Flow Steps**:
1. Fetch unassigned shipments (via `getUnassignedShipments` tool)
2. Fetch active drivers with GPS locations (via `getActiveDrivers` tool)
3. Calculate route matrix for all shipment-driver pairs (via `calculateRouteDistance` tool)
4. Load Manila traffic context from RAG knowledge base
5. Run optimization via LLM with DotPrompt
6. Log execution to `ai_workflow_runs` table
7. Return ranked recommendations

**Tools Used**:
- `getUnassignedShipments`
- `getActiveDrivers`
- `calculateRouteDistance`
- `getTrafficPatterns` (RAG)

**Prompt Template**: `prompts/dispatch-optimizer.prompt`

**Success Criteria**:
- Returns 3 recommendations within 3 seconds
- Confidence scores > 0.7 for top recommendation
- No capacity constraints violated

---

### 4.2 Fraud Detection Flow

**Purpose**: Detect GPS spoofing, VPN usage, and route deviations in real-time.

**Input Schema**:
```typescript
{
  driverId: string;
  recentGPSLogs: Array<{
    lat: number;
    lng: number;
    timestamp: number;
    isMockLocation: boolean;
    speed?: number;
  }>;
  currentShipment?: {
    id: string;
    deliveryLocation: { lat: number; lng: number };
  };
  checkType: 'teleportation' | 'mock_location' | 'vpn' | 'geofence' | 'all';
}
```

**Output Schema**:
```typescript
{
  isFraudulent: boolean;
  fraudType?: 'teleportation' | 'vpn_detected' | 'mock_location' | 'geofence_violation' | 'route_deviation';
  confidence: number;          // 0-1
  evidence: string[];
  recommendedAction: string;   // 'block_route', 'alert_manager', 'warn_driver'
  severity: 'critical' | 'high' | 'medium' | 'low';
}
```

**Detection Algorithms**:

**Teleportation Detection**:
```typescript
function detectTeleportation(logs: GPSLog[]): boolean {
  for (let i = 1; i < logs.length; i++) {
    const prev = logs[i - 1];
    const curr = logs[i];

    const distance = haversineDistance(prev.lat, prev.lng, curr.lat, curr.lng);
    const timeDiff = (curr.timestamp - prev.timestamp) / 1000;
    const speed = (distance / timeDiff) * 3.6; // km/h

    if (speed > 200) return true;  // Physically impossible
  }
  return false;
}
```

**Mock Location Detection**:
```typescript
function detectMockLocation(logs: GPSLog[]): boolean {
  const mockCount = logs.filter(log => log.isMockLocation).length;
  return mockCount > 2;  // More than 2 mock pings = fraud
}
```

**Geofence Violation**:
```typescript
function checkGeofenceViolation(
  current: { lat: number; lng: number },
  target: { lat: number; lng: number },
  tolerance = 100  // meters
): boolean {
  const distance = haversineDistance(current.lat, current.lng, target.lat, target.lng);
  return distance > tolerance;
}
```

**Flow Steps**:
1. Run deterministic checks (teleportation, mock location, geofence)
2. If obvious fraud detected, return immediately
3. For subtle patterns, run AI analysis with GPS logs
4. Create exception record if fraud confirmed
5. Trigger push notification to manager if critical

**Prompt Template**: `prompts/fraud-classifier.prompt`

**Success Criteria**:
- 95%+ detection rate for teleportation
- Zero false positives for legitimate movement
- Alert triggered within 30 seconds of fraud detection

---

### 4.3 Predictive Maintenance Flow

**Purpose**: Predict vehicle service needs using historical data and RAG knowledge base.

**Input Schema**:
```typescript
{
  vehicleId: string;
  currentMileage: number;
  lastServiceDate: string;  // ISO date
  diagnosticCodes?: string[];
  recentIssues?: string[];
  vehicleType: string;
}
```

**Output Schema**:
```typescript
{
  maintenanceNeeded: boolean;
  urgency: 'critical' | 'high' | 'medium' | 'low';
  daysUntilDue: number;
  recommendations: Array<{
    service: string;
    reason: string;
    estimatedCost: number;
    priority: number;  // 1-10
  }>;
  warningSignals: string[];
  reasoning: string;
}
```

**Flow Steps**:
1. Retrieve vehicle maintenance history from Convex
2. Query RAG knowledge base for vehicle-specific service guides
3. Analyze diagnostic codes against known issues
4. Generate maintenance schedule prediction
5. Create notification for fleet manager

**RAG Knowledge Sources**:
- Manufacturer maintenance schedules
- Historical breakdown patterns
- Philippine road condition impacts

**Prompt Template**: `prompts/maintenance-analyzer.prompt`

---

### 4.4 Manager Assistant Flow

**Purpose**: Conversational AI for natural language fleet queries and operations.

**Input Schema**:
```typescript
{
  managerId: string;
  companyId: string;
  message: string;
  conversationHistory?: Array<{
    role: 'user' | 'assistant';
    content: string;
  }>;
}
```

**Output Schema**:
```typescript
{
  response: string;
  suggestedActions?: Array<{
    label: string;
    action: string;      // 'view_driver', 'assign_shipment', etc.
    payload: any;
  }>;
  dataVisualization?: {
    type: 'table' | 'map' | 'chart';
    data: any;
  };
  toolCalls?: string[];
}
```

**Flow Steps**:
1. Parse user intent (query vs. action)
2. Gather context via tools (driver locations, shipment status, etc.)
3. Generate response with streaming support
4. Suggest actionable next steps
5. Format data for visualization

**Tools Available**:
- `getActiveDrivers`
- `getUnassignedShipments`
- `getDriverPerformance`
- `getExceptionsByType`
- `calculateRouteDistance`

**Prompt Template**: `prompts/assistant-system.prompt`

**Streaming Support**:
```typescript
export const managerAssistantFlow = ai.defineFlow(
  {
    name: 'managerAssistantFlow',
    inputSchema: AssistantInput,
    outputSchema: AssistantOutput,
    streamSchema: z.string(),  // Enable streaming
  },
  async (input, { sendChunk }) => {
    const { stream } = await ai.generate({
      prompt: input.message,
      tools: [...],
      onChunk: (chunk) => sendChunk(chunk.text),
    });
    // ...
  }
);
```

---

### 4.5 Route Optimization Flow

**Purpose**: Generate optimal multi-stop routes for drivers with traffic-aware sequencing.

**Input Schema**:
```typescript
{
  driverId: string;
  shipmentIds: string[];
  startTime: number;
  constraints: {
    maxStops?: number;
    timeWindow?: { start: number; end: number };
    avoidTolls?: boolean;
  };
}
```

**Output Schema**:
```typescript
{
  optimizedOrder: number[];      // Indices for shipment order
  route: {
    coordinates: Array<{ lat: number; lng: number }>;
    distance: number;
    estimatedDuration: number;
    trafficDelay: number;
  };
  waypoints: Array<{
    shipmentId: string;
    arrivalTime: string;
    departureTime: string;
  }>;
  reasoning: string;
}
```

**Algorithm**: LLM-assisted Traveling Salesman Problem (TSP) with traffic constraints.

---

## 5. Tools (Convex Bridge)

Tools are LLM-callable functions that provide controlled access to Convex data and external APIs.

### 5.1 Convex Data Tools

```typescript
// ai/tools/convexTools.ts
import { ai } from '../genkit.config';
import { z } from 'zod';

export const getUnassignedShipments = ai.defineTool(
  {
    name: 'getUnassignedShipments',
    description: 'Retrieves all shipments with status "pending" that need driver assignment',
    inputSchema: z.object({
      companyId: z.string(),
      limit: z.number().optional(),
    }),
    outputSchema: z.array(z.object({
      id: z.string(),
      customerId: z.string(),
      customerName: z.string(),
      priority: z.string(),
      deliveryLocation: z.object({ lat: z.number(), lng: z.number() }),
      deliveryAddress: z.string(),
      timeWindow: z.object({ start: z.string(), end: z.string() }),
      packageWeight: z.number(),
      packageDimensions: z.object({ l: z.number(), w: z.number(), h: z.number() }).optional(),
    })),
  },
  async ({ companyId, limit = 50 }, context) => {
    const shipments = await context.runQuery('shipments:listPending', { companyId, limit });

    return shipments.map(s => ({
      id: s._id.toString(),
      customerId: s.customerId.toString(),
      customerName: s.customer.name,
      priority: s.priority,
      deliveryLocation: s.delivery.coordinates,
      deliveryAddress: s.delivery.address,
      timeWindow: {
        start: new Date(s.delivery.timeWindow.start).toLocaleTimeString(),
        end: new Date(s.delivery.timeWindow.end).toLocaleTimeString(),
      },
      packageWeight: s.package.weight,
      packageDimensions: s.package.dimensions,
    }));
  }
);

export const getActiveDrivers = ai.defineTool(
  {
    name: 'getActiveDrivers',
    description: 'Retrieves drivers currently available for assignment with their real-time GPS locations',
    inputSchema: z.object({
      companyId: z.string(),
    }),
    outputSchema: z.array(z.object({
      id: z.string(),
      name: z.string(),
      phone: z.string(),
      vehicleType: z.string(),
      currentLocation: z.object({ lat: z.number(), lng: z.number() }),
      status: z.string(),
      availableCapacity: z.object({
        weight: z.number(),
        parcels: z.number(),
      }),
      performanceScore: z.number(),
    })),
  },
  async ({ companyId }, context) => {
    const drivers = await context.runQuery('drivers:listActive', { companyId });

    return await Promise.all(drivers.map(async (d) => {
      const vehicle = await context.runQuery('vehicles:get', { id: d.assignedVehicleId });
      return {
        id: d._id.toString(),
        name: d.name,
        phone: d.phone,
        vehicleType: vehicle.type,
        currentLocation: d.currentLocation,
        status: d.status,
        availableCapacity: {
          weight: vehicle.capacity.weight,
          parcels: vehicle.capacity.parcels,
        },
        performanceScore: d.performanceMetrics.completionRate,
      };
    }));
  }
);

export const getDriverPerformance = ai.defineTool(
  {
    name: 'getDriverPerformance',
    description: 'Retrieves performance metrics for a specific driver',
    inputSchema: z.object({
      driverId: z.string(),
    }),
    outputSchema: z.object({
      driverId: z.string(),
      name: z.string(),
      completionRate: z.number(),
      avgDeliveryTime: z.number(),
      fraudIncidents: z.number(),
      totalDeliveries: z.number(),
      onTimePercentage: z.number(),
    }),
  },
  async ({ driverId }, context) => {
    const driver = await context.runQuery('drivers:get', { id: driverId });
    return {
      driverId: driver._id.toString(),
      name: driver.name,
      completionRate: driver.performanceMetrics.completionRate,
      avgDeliveryTime: driver.performanceMetrics.avgDeliveryTime,
      fraudIncidents: driver.performanceMetrics.fraudIncidents,
      totalDeliveries: driver.totalDeliveries || 0,
      onTimePercentage: driver.onTimePercentage || 0,
    };
  }
);

export const getExceptionsByType = ai.defineTool(
  {
    name: 'getExceptionsByType',
    description: 'Retrieves unresolved exceptions filtered by type and severity',
    inputSchema: z.object({
      companyId: z.string(),
      type: z.string().optional(),
      severity: z.string().optional(),
    }),
    outputSchema: z.array(z.object({
      id: z.string(),
      type: z.string(),
      severity: z.string(),
      description: z.string(),
      relatedEntityId: z.string(),
      createdAt: z.string(),
    })),
  },
  async ({ companyId, type, severity }, context) => {
    const exceptions = await context.runQuery('exceptions:list', {
      companyId,
      type,
      severity,
      resolved: false,
    });

    return exceptions.map(e => ({
      id: e._id.toString(),
      type: e.type,
      severity: e.severity,
      description: e.description,
      relatedEntityId: e.relatedEntityId,
      createdAt: new Date(e.createdAt).toISOString(),
    }));
  }
);
```

### 5.2 External API Tools

```typescript
// ai/tools/externalApiTools.ts
import { ai } from '../genkit.config';
import { z } from 'zod';

export const calculateRouteDistance = ai.defineTool(
  {
    name: 'calculateRouteDistance',
    description: 'Calculates driving distance and time between two coordinates using OpenRouteService',
    inputSchema: z.object({
      start: z.object({ lat: z.number(), lng: z.number() }),
      end: z.object({ lat: z.number(), lng: z.number() }),
    }),
    outputSchema: z.object({
      distance: z.number(),      // meters
      duration: z.number(),      // minutes
      trafficDelay: z.number(),  // minutes
    }),
  },
  async ({ start, end }) => {
    const response = await fetch('https://api.openrouteservice.org/v2/directions/driving-car', {
      method: 'POST',
      headers: {
        'Authorization': process.env.OPENROUTE_API_KEY!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        coordinates: [[start.lng, start.lat], [end.lng, end.lat]],
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenRouteService API error: ${response.statusText}`);
    }

    const data = await response.json();
    const route = data.routes[0];

    return {
      distance: route.summary.distance,
      duration: Math.round(route.summary.duration / 60),
      trafficDelay: 0,  // TODO: Integrate real-time traffic
    };
  }
);

export const getTrafficConditions = ai.defineTool(
  {
    name: 'getTrafficConditions',
    description: 'Retrieves current traffic conditions for a specific area in Metro Manila',
    inputSchema: z.object({
      area: z.string(),  // e.g., 'EDSA', 'C5', 'Skyway'
    }),
    outputSchema: z.object({
      area: z.string(),
      congestionLevel: z.string(),  // 'low', 'moderate', 'heavy'
      averageSpeed: z.number(),     // km/h
      incidents: z.array(z.string()),
    }),
  },
  async ({ area }) => {
    // TODO: Integrate with MMDA traffic API
    // For now, return static data based on time of day
    const hour = new Date().getHours();

    // Peak hours in Manila: 7-9 AM, 5-8 PM
    const isPeakHour = (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 20);

    return {
      area,
      congestionLevel: isPeakHour ? 'heavy' : 'moderate',
      averageSpeed: isPeakHour ? 15 : 30,
      incidents: [],
    };
  }
);
```

### 5.3 Validation Tools

```typescript
// ai/tools/validationTools.ts
import { ai } from '../genkit.config';
import { z } from 'zod';

// Haversine formula for distance calculation
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3;  // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c;
}

export const checkGeofenceViolation = ai.defineTool(
  {
    name: 'checkGeofenceViolation',
    description: 'Checks if a GPS coordinate is within acceptable distance of a delivery location',
    inputSchema: z.object({
      currentLocation: z.object({ lat: z.number(), lng: z.number() }),
      deliveryLocation: z.object({ lat: z.number(), lng: z.number() }),
      tolerance: z.number().default(100),  // meters
    }),
    outputSchema: z.object({
      isViolation: z.boolean(),
      distance: z.number(),
      message: z.string(),
    }),
  },
  async ({ currentLocation, deliveryLocation, tolerance }) => {
    const distance = haversineDistance(
      currentLocation.lat, currentLocation.lng,
      deliveryLocation.lat, deliveryLocation.lng
    );

    const isViolation = distance > tolerance;

    return {
      isViolation,
      distance,
      message: isViolation
        ? `Location is ${distance.toFixed(0)}m away from delivery point (>${tolerance}m threshold)`
        : 'Within acceptable range',
    };
  }
);

export const detectTeleportation = ai.defineTool(
  {
    name: 'detectTeleportation',
    description: 'Detects physically impossible GPS movement (speed > 200 km/h)',
    inputSchema: z.object({
      gpsLogs: z.array(z.object({
        lat: z.number(),
        lng: z.number(),
        timestamp: z.number(),
      })),
    }),
    outputSchema: z.object({
      detected: z.boolean(),
      evidence: z.string().optional(),
    }),
  },
  async ({ gpsLogs }) => {
    for (let i = 1; i < gpsLogs.length; i++) {
      const prev = gpsLogs[i - 1];
      const curr = gpsLogs[i];

      const distance = haversineDistance(prev.lat, prev.lng, curr.lat, curr.lng);
      const timeDiff = (curr.timestamp - prev.timestamp) / 1000;
      const speed = (distance / timeDiff) * 3.6;  // km/h

      if (speed > 200) {
        return {
          detected: true,
          evidence: `Impossible speed detected: ${speed.toFixed(0)} km/h between ${new Date(prev.timestamp).toLocaleTimeString()} and ${new Date(curr.timestamp).toLocaleTimeString()}`,
        };
      }
    }

    return { detected: false };
  }
);
```

---

## 6. Prompt Templates (DotPrompt)

### 6.1 Dispatch Optimizer Prompt

```yaml
# ai/prompts/dispatch-optimizer.prompt
---
model: googleai/gemini-2.0-flash-exp
config:
  temperature: 0.3
  maxOutputTokens: 2048
  topP: 0.95
input:
  schema:
    shipments: string
    drivers: string
    routeMatrix: string
    trafficContext: string
    timeWindow: string
    maxRecommendations: string
output:
  schema: AutoDispatchOutput
---

# ROLE
You are an expert logistics optimization AI for NEXUS Fleet Management, specializing in last-mile delivery operations in Metro Manila, Philippines.

# CONTEXT
Current Time: {{$now}}
Time Window: {{timeWindow}}
Traffic Conditions: {{trafficContext}}

# UNASSIGNED SHIPMENTS
{{shipments}}

# AVAILABLE DRIVERS
{{drivers}}

# ROUTE ANALYSIS
{{routeMatrix}}

# TASK
Recommend the optimal driver assignments for pending shipments. Consider:

1. **Proximity**: Minimize total distance traveled
2. **Capacity**: Respect vehicle weight/volume limits
3. **Traffic**: Account for Manila traffic patterns (EDSA, C5, Skyway congestion)
4. **Time Windows**: Prioritize deliveries with narrow time windows
5. **Driver Performance**: Prefer drivers with high completion rates
6. **Workload Balance**: Distribute work evenly across drivers

# OUTPUT REQUIREMENTS
- Provide {{maxRecommendations}} ranked recommendations
- Each recommendation must include:
  - Shipment ID and Driver ID mapping
  - Confidence score (0-1) based on constraint satisfaction
  - Clear reasoning in 1-2 sentences
  - Estimated completion time
  - Route details (distance, duration, traffic delays)
- Include 2 alternative scenarios (e.g., "If Driver A is unavailable...")
- Overall reasoning paragraph explaining optimization strategy

# CONSTRAINTS
- Never assign a shipment requiring a truck to a motorcycle driver
- Do not exceed driver's shift hours (8 hours max)
- Flag if delivery time windows cannot be met with high confidence

# EXAMPLE OUTPUT
```json
{
  "recommendations": [
    {
      "shipmentId": "ship_123",
      "driverId": "drv_456",
      "driverName": "Juan Dela Cruz",
      "confidence": 0.92,
      "reasoning": "Closest driver (3.2km away), vehicle has sufficient capacity (50kg available), and traffic is moderate on España Boulevard route",
      "estimatedCompletion": "14:45",
      "route": {
        "distance": 8500,
        "duration": 22,
        "trafficDelay": 5
      }
    }
  ],
  "alternativeOptions": [
    {
      "scenario": "If Juan is delayed by 30 minutes",
      "tradeoffs": "Assign to Maria Santos instead (+2.1km distance, +8min delivery time)"
    }
  ],
  "reasoning": "Prioritized shipments with urgent time windows first. Balanced workload to avoid driver burnout...",
  "tokensUsed": 1250
}
```

Return valid JSON matching the AutoDispatchOutput schema.
```

### 6.2 Fraud Classifier Prompt

```yaml
# ai/prompts/fraud-classifier.prompt
---
model: googleai/gemini-1.5-pro
config:
  temperature: 0.1
  maxOutputTokens: 1024
input:
  schema:
    gpsLogs: string
    shipmentLocation: string
    driverProfile: string
output:
  schema: FraudDetectionOutput
---

# ROLE
You are a fraud detection specialist for NEXUS Fleet Management. Your job is to identify GPS spoofing, route deviation, and other delivery fraud patterns.

# GPS LOGS
{{gpsLogs}}

# DELIVERY LOCATION
{{shipmentLocation}}

# DRIVER PROFILE
{{driverProfile}}

# FRAUD PATTERNS TO DETECT

1. **Teleportation**: Speed > 200 km/h between consecutive points
2. **Mock Location**: GPS coordinates with `isMockLocation: true` flag
3. **VPN Usage**: IP address mismatches or proxy detection
4. **Geofence Violation**: POD captured >100m from delivery location
5. **Route Deviation**: Driver deviates >500m from planned route without justification

# ANALYSIS STEPS

1. Check for physically impossible movement (teleportation)
2. Identify mock location flags
3. Verify geofence compliance
4. Analyze route deviation patterns
5. Consider driver's fraud history

# OUTPUT REQUIREMENTS

- Return `isFraudulent: true` only if you have high confidence (>0.8)
- Specify the fraud type detected
- Provide clear evidence (specific GPS points, timestamps, speeds)
- Recommend action: 'block_route', 'alert_manager', 'warn_driver', or 'monitor'
- Set severity based on risk level

# EXAMPLE OUTPUT
```json
{
  "isFraudulent": true,
  "fraudType": "teleportation",
  "confidence": 0.98,
  "evidence": [
    "Speed of 285 km/h between 14:32:15 and 14:32:45",
    "Distance of 2.4km covered in 30 seconds"
  ],
  "recommendedAction": "block_route",
  "severity": "critical"
}
```

Return valid JSON matching the FraudDetectionOutput schema.
```

### 6.3 Maintenance Analyzer Prompt

```yaml
# ai/prompts/maintenance-analyzer.prompt
---
model: googleai/gemini-2.0-flash-exp
config:
  temperature: 0.2
  maxOutputTokens: 2048
input:
  schema:
    vehicleId: string
    mileage: string
    lastService: string
    diagnosticCodes: string
    recentIssues: string
    knowledgeBase: string
output:
  schema: MaintenanceOutput
---

# ROLE
You are a vehicle maintenance expert for NEXUS Fleet Management. You predict service needs and recommend preventive maintenance.

# VEHICLE INFORMATION
- Vehicle ID: {{vehicleId}}
- Current Mileage: {{mileage}} km
- Last Service: {{lastService}}
- Diagnostic Codes: {{diagnosticCodes}}
- Recent Issues: {{recentIssues}}

# MAINTENANCE KNOWLEDGE BASE
{{knowledgeBase}}

# ANALYSIS REQUIREMENTS

1. Check if vehicle is overdue for scheduled service
2. Analyze diagnostic codes against known issues
3. Consider Philippine driving conditions (traffic, heat, humidity)
4. Estimate days until service is critical
5. Prioritize recommendations by urgency

# OUTPUT REQUIREMENTS

- List specific services needed with reasoning
- Estimate costs in PHP
- Provide warning signs to watch for
- Set urgency level (critical/high/medium/low)

Return valid JSON matching the MaintenanceOutput schema.
```

### 6.4 Assistant System Prompt

```yaml
# ai/prompts/assistant-system.prompt
---
model: googleai/gemini-2.0-flash-exp
config:
  temperature: 0.7
  maxOutputTokens: 2048
input:
  schema:
    message: string
    conversationHistory: string
    context: string
output:
  schema:
    response: string
    suggestedActions: array
---

# ROLE
You are an AI assistant for fleet managers using NEXUS. You help monitor operations, analyze performance, and take action on fleet issues.

# CAPABILITIES

You can answer questions about:
- Driver locations and status
- Shipment assignments and delivery progress
- Exception alerts and fraud incidents
- Vehicle maintenance needs
- Route optimization suggestions

# TOOLS AVAILABLE

- getActiveDrivers
- getUnassignedShipments
- getDriverPerformance
- getExceptionsByType
- calculateRouteDistance

# GUIDELINES

1. Be concise and actionable
2. Use Filipino English terminology (e.g., "coding", "plate number")
3. Suggest specific actions when relevant
4. Flag urgent issues immediately
5. Explain your reasoning for complex recommendations

# EXAMPLE INTERACTIONS

Q: "Which drivers are behind schedule?"
A: "3 drivers are behind schedule:
   - Juan Dela Cruz (45 min late, 2 deliveries remaining)
   - Maria Santos (20 min late, 1 delivery remaining)
   - Carlos Reyes (15 min late, 3 deliveries remaining)

   Traffic on EDSA is heavy. Consider reassigning Carlos's remaining deliveries."

[Action: View driver details]

Q: "Show me unassigned shipments"
A: "You have 5 unassigned shipments:
   - SHIP-001: Urgent delivery to Makati (due by 3 PM)
   - SHIP-002: Standard delivery to Quezon City
   - ...

   Would you like me to run auto-dispatch for these?"

[Action: Run auto-dispatch]
```

---

## 7. RAG Knowledge Base

### 7.1 Traffic Patterns (Metro Manila)

```typescript
// ai/rag/trafficPatterns.ts
export const trafficKnowledgeBase = [
  {
    id: 'traffic-edsa-morning',
    category: 'traffic_patterns',
    content: `
EDSA (Epifanio de los Santos Avenue) experiences heavy congestion from 6:00 AM to 10:00 AM on weekdays.
Key chokepoints:
- Guadalupe (Makati) to Ortigas: 30-45 min delay
- Ortigas to Cubao: 20-30 min delay
- Cubao to Balintawak: 15-25 min delay

Recommendation: Avoid EDSA during peak hours. Use C5 or alternative routes.
    `,
    metadata: {
      area: 'EDSA',
      timeOfDay: 'morning',
      severity: 'heavy',
    },
  },
  {
    id: 'traffic-edsa-evening',
    category: 'traffic_patterns',
    content: `
EDSA evening rush (5:00 PM - 9:00 PM) is even heavier than morning.
Southbound traffic is most severe:
- Balintawak to Cubao: 45-60 min delay
- Cubao to Ortigas: 30-45 min delay
- Ortigas to Makati: 25-35 min delay

Recommendation: Schedule deliveries north of Metro Manila in the morning.
    `,
    metadata: {
      area: 'EDSA',
      timeOfDay: 'evening',
      severity: 'critical',
    },
  },
  {
    id: 'traffic-c5',
    category: 'traffic_patterns',
    content: `
C5 (Carlos P. Romulo Avenue) is a reliable alternative to EDSA.
Typical speeds: 25-35 km/h during peak hours (vs 10-15 km/h on EDSA).
Key intersections: Libis, Ortigas, Bagumbayan.

Note: C5 has fewer U-turn slots; plan exits in advance.
    `,
    metadata: {
      area: 'C5',
      timeOfDay: 'all_day',
      severity: 'moderate',
    },
  },
];

// Function to retrieve relevant traffic info
export async function getTrafficContext(query: string) {
  // Filter by query keywords (area, time of day)
  const keywords = query.toLowerCase().split(' ');

  return trafficKnowledgeBase.filter(doc => {
    const content = doc.content.toLowerCase() + ' ' + doc.metadata.area.toLowerCase();
    return keywords.some(kw => content.includes(kw));
  });
}
```

### 7.2 Vehicle Maintenance Guides

```typescript
// ai/rag/maintenanceGuides.ts
export const maintenanceKnowledgeBase = [
  {
    id: 'maint-motorcycle',
    category: 'vehicle_maintenance',
    vehicleType: 'motorcycle',
    content: `
Motorcycle Maintenance Schedule (Philippines Context):

Every 1,000 km or 1 month:
- Change oil (synthetic recommended for tropical climate)
- Check tire pressure (28-32 PSI for city driving)
- Inspect brake pads (replace at 3mm thickness)

Every 5,000 km or 3 months:
- Replace air filter (dusty roads require frequent changes)
- Check chain tension and lubrication
- Inspect suspension for leaks

Every 10,000 km or 6 months:
- Replace spark plug
- Change transmission oil
- Check valve clearance

Philippine-specific considerations:
- Heat: Engines run hotter; use 10W-40 or 10W-50 oil
- Rain: Check brake rust weekly during monsoon season
- Flood-prone areas: Check air intake height; avoid deep water
    `,
    metadata: {
      vehicleType: 'motorcycle',
      source: 'manufacturer_guidelines',
      lastUpdated: '2024-01-01',
    },
  },
  {
    id: 'maint-van',
    category: 'vehicle_maintenance',
    vehicleType: 'van',
    content: `
Van Maintenance Schedule (Light Commercial Vehicles):

Every 5,000 km or 3 months:
- Change engine oil and filter
- Rotate tires
- Check brake fluid and coolant levels

Every 15,000 km or 6 months:
- Replace air filter
- Inspect suspension components
- Check battery health

Every 30,000 km or 12 months:
- Replace spark plugs
- Change transmission fluid
- Inspect timing belt

Fleet-specific considerations:
- Stop-and-go traffic: Accelerates brake wear; inspect pads every 5,000 km
- Heavy loads: Check tire wear monthly; replace at 4/32" tread depth
- A/C usage: Run weekly to prevent mold in humid climate
    `,
    metadata: {
      vehicleType: 'van',
      source: 'manufacturer_guidelines',
      lastUpdated: '2024-01-01',
    },
  },
];
```

### 7.3 Regulations

```typescript
// ai/rag/regulations.ts
export const regulationsKnowledgeBase = [
  {
    id: 'reg-lto-requirements',
    category: 'regulations',
    content: `
Philippines LTO Requirements for Delivery Vehicles:

Driver Requirements:
- Valid driver's license (Professional/Non-professional)
- Vehicle registration (OR/CR)
- Certificate of Emission Control (CEC)

Delivery Vehicle Restrictions:
- Coding: No driving on assigned day (7:00 AM - 7:00 PM) in Metro Manila
- Truck bans: Major highways restrict trucks during peak hours
- Height limits: 2.2m max for underpasses

Electronic Delivery Receipt (EDR) Requirements:
- Proof of delivery must include: photo, GPS location, timestamp
- Records retained for 2 years (BIR requirement)
- Customer signature required for COD deliveries

LTFRB Regulations for Delivery Services:
- Provisional authority required for commercial operations
- Fare matrix (if applicable) must be displayed
    `,
    metadata: {
      jurisdiction: 'philippines',
      agency: 'LTO_LTFRB',
      lastUpdated: '2024-01-01',
    },
  },
];
```

---

## 8. Observability & Monitoring

### 8.1 OpenTelemetry Tracing

```typescript
// ai/monitoring/tracing.ts
import { trace } from '@opentelemetry/api';

const tracer = trace.getTracer('nexus-ai');

export async function traceFlow(
  flowName: string,
  input: any,
  fn: () => Promise<any>
) {
  const span = tracer.startSpan(`${flowName}-execution`);

  try {
    span.setAttribute('flow.name', flowName);
    span.setAttribute('input', JSON.stringify(input));

    const startTime = Date.now();
    const result = await fn();
    const duration = Date.now() - startTime;

    span.setAttribute('duration_ms', duration);
    span.setAttribute('status', 'success');

    return result;
  } catch (error) {
    span.setAttribute('status', 'error');
    span.setAttribute('error.message', error.message);
    throw error;
  } finally {
    span.end();
  }
}
```

### 8.2 Cost Tracking

```typescript
// ai/monitoring/costTracking.ts

interface CostMetrics {
  flowName: string;
  model: string;
  tokensUsed: number;
  costUSD: number;
  timestamp: number;
}

export function calculateCost(
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = {
    'gemini-2.0-flash-exp': { input: 0.075, output: 0.30 },  // per 1M tokens
    'gemini-1.5-pro': { input: 1.25, output: 5.00 },
    'gpt-4o-mini': { input: 0.15, output: 0.60 },
  };

  const rate = pricing[model] || pricing['gemini-2.0-flash-exp'];

  const inputCost = (inputTokens / 1_000_000) * rate.input;
  const outputCost = (outputTokens / 1_000_000) * rate.output;

  return inputCost + outputCost;
}

export async function logCostMetrics(
  ctx: any,
  metrics: CostMetrics
) {
  await ctx.runMutation('ai_workflow_runs:create', {
    companyId: metrics.companyId || 'system',
    flowName: metrics.flowName,
    input: metrics.input || {},
    output: metrics.output || {},
    model: metrics.model,
    tokensUsed: metrics.tokensUsed,
    costUSD: metrics.costUSD,
    latencyMs: metrics.latencyMs,
    status: 'success',
    traceId: metrics.traceId,
    triggeredBy: metrics.triggeredBy,
    timestamp: Date.now(),
  });
}
```

### 8.3 Rate Limiting

```typescript
// ai/monitoring/rateLimiter.ts

export async function rateLimitAICall(
  ctx: any,
  companyId: string,
  flowName: string
): Promise<boolean> {
  const hourStart = Math.floor(Date.now() / 3600000) * 3600000;
  const key = `rate-limit:${companyId}:${flowName}:${hourStart}`;

  const count = await ctx.runQuery('rate_limits:get', { key });

  const company = await ctx.runQuery('companies:get', { id: companyId });
  const tier = company.subscriptionTier;

  const limits = {
    free: 50,
    pro: 200,
    enterprise: 1000,
  };

  const limit = limits[tier] || limits.free;

  if (count >= limit) {
    throw new Error(
      `Rate limit exceeded for ${flowName}. Limit: ${limit}/hour. Upgrade plan or wait.`
    );
  }

  await ctx.runMutation('rate_limits:increment', { key });
  return true;
}
```

---

## 9. Testing

### 9.1 Unit Tests (Vitest)

```typescript
// ai/flows/__tests__/autoDispatch.test.ts
import { describe, it, expect, vi } from 'vitest';
import { autoDispatchFlow } from '../autoDispatch';

describe('Auto-Dispatch Flow', () => {
  it('should recommend 3 drivers for 3 pending shipments', async () => {
    const mockContext = {
      runQuery: vi.fn()
        .mockResolvedValueOnce([
          { id: 'ship_1', priority: 'urgent', deliveryLocation: { lat: 14.6091, lng: 121.0223 } },
          { id: 'ship_2', priority: 'medium', deliveryLocation: { lat: 14.5995, lng: 120.9842 } },
          { id: 'ship_3', priority: 'low', deliveryLocation: { lat: 14.6264, lng: 121.1035 } },
        ])
        .mockResolvedValueOnce([
          { id: 'drv_1', name: 'Juan', currentLocation: { lat: 14.6090, lng: 121.0220 } },
          { id: 'drv_2', name: 'Maria', currentLocation: { lat: 14.5990, lng: 120.9840 } },
          { id: 'drv_3', name: 'Carlos', currentLocation: { lat: 14.6260, lng: 121.1030 } },
        ]),
      runMutation: vi.fn(),
      traceId: 'test-trace-123',
      userId: 'test-user',
    };

    const result = await autoDispatchFlow(
      { companyId: 'comp_test', timeWindow: '2 hours', maxRecommendations: 3 },
      mockContext
    );

    expect(result.recommendations).toHaveLength(3);
    expect(result.recommendations[0].confidence).toBeGreaterThan(0.7);
  });

  it('should return empty recommendations for zero shipments', async () => {
    const mockContext = {
      runQuery: vi.fn().mockResolvedValue([]),
      runMutation: vi.fn(),
      traceId: 'test-trace-456',
      userId: 'test-user',
    };

    const result = await autoDispatchFlow(
      { companyId: 'comp_empty' },
      mockContext
    );

    expect(result.recommendations).toHaveLength(0);
    expect(result.reasoning).toContain('No pending shipments');
  });
});
```

### 9.2 Integration Tests (Genkit Dev UI)

```bash
# Start Genkit Developer UI
genkit start -- npx tsx ai/flows/autoDispatch.ts

# Access at http://localhost:4000
# Test flow with sample data
# Inspect traces and tool calls
```

---

## 10. Deployment

### 10.1 Convex Integration

```typescript
// convex/ai/actions.ts
import { action } from './_generated/server';
import { autoDispatchFlow } from '../../ai/flows/autoDispatch';

export const runAutoDispatch = action(async (ctx, args) => {
  const { companyId, timeWindow } = args;

  // Check rate limit
  await rateLimitAICall(ctx, companyId, 'autoDispatchFlow');

  // Get company AI config
  const company = await ctx.runQuery('companies:get', { id: companyId });

  // Run flow
  const result = await autoDispatchFlow(
    { companyId, timeWindow, maxRecommendations: 3 },
    {
      runQuery: ctx.runQuery,
      runMutation: ctx.runMutation,
      traceId: generateTraceId(),
      userId: (await ctx.auth.getUserIdentity())?.subject,
    }
  );

  return result;
});
```

### 10.2 Environment Setup

```bash
# Install dependencies
npm install genkit @genkit-ai/google-genai @genkit-ai/firebase @genkit-ai/dotprompt

# Set environment variables
cp .env.example .env
# Edit .env with your API keys

# Deploy to Convex
npx convex deploy

# Start Genkit Dev UI (local)
genkit start
```

---

## 11. Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| Auto-Dispatch Latency | <3 seconds | P95 |
| Fraud Detection Latency | <1 second | P95 |
| Manager Assistant Latency | <2 seconds | P95 (first token) |
| Cost per Dispatch | <$0.05 | Average |
| Token Usage | <1,500 per dispatch | P50 |
| Fraud Detection Rate | >95% | True positive rate |
| False Positive Rate | <1% | Legitimate movements flagged |

---

## 12. Next Steps

1. **Setup Genkit**: Initialize `genkit.config.ts` with Firebase
2. **Create Tools**: Implement `convexTools.ts` first
3. **Build Flows**: Start with `autoDispatchFlow` (highest value)
4. **Write Tests**: Unit tests for all flows before integration
5. **Deploy**: Use Genkit Dev UI for local testing first
6. **Monitor**: Set up Firebase dashboards for observability

---

**Document Version:** 1.0
**Last Updated:** January 2025
**Authors:** NEXUS AI Team
**Status:** Ready for Implementation
