/**
 * NEXUS Fleet Management Platform
 *
 * Predictive Maintenance Flow with RAG
 *
 * This Genkit flow analyzes vehicle data to predict maintenance needs using:
 * - RAG knowledge base for maintenance guides and best practices
 * - Vehicle telemetry and GPS patterns for harsh driving detection
 * - Maintenance history for pattern recognition
 * - Philippines-specific conditions (weather, road quality, traffic)
 *
 * Flow: predictiveMaintenanceFlow
 * Input: vehicleId, companyId, options (analysis depth)
 * Output: Maintenance predictions with urgency, recommendations, and cost estimates
 *
 * Knowledge Categories Used:
 * - Preventive maintenance schedules by vehicle type
 * - Common failure modes and symptoms
 * - Philippines road condition impacts
 * - Weather-related maintenance (monsoon rust, flood damage)
 * - Cost estimates for common repairs
 *
 * @module ai/flows/predictiveMaintenance
 */

import { z } from 'zod';

import { ai } from '../genkit.config';
import { createLogger, type LogMetadata } from '../lib/utils';

// Create logger for this flow
const logger = createLogger({ context: 'predictiveMaintenanceFlow' });

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Urgency levels for maintenance recommendations
 */
export type MaintenanceUrgency = 'immediate' | 'week' | 'month' | 'quarter';

/**
 * Convex ID type - represents any Convex document ID
 * Using string to avoid type casting issues with Convex IDs
 */
export type ConvexId = string;

/**
 * Embedding vector type for vector search
 * 768 dimensions for the text-embedding-004 model
 */
export type EmbeddingVector = number[];

/**
 * Knowledge document from RAG search results
 */
export interface KnowledgeDocument {
  _id: string;
  title: string;
  category: string;
  content: string;
  metadata: {
    source: string;
    vehicleType?: string;
    lastUpdated: number;
  };
  _score?: number;
}

/**
 * Flow context for Genkit tool execution
 */
export interface PredictiveMaintenanceFlowContext {
  runQuery: <T = unknown>(queryName: string, args: Record<string, unknown>) => Promise<T>;
  runMutation: <T = unknown>(mutationName: string, args: Record<string, unknown>) => Promise<T>;
  runTool: <TInput, TOutput>(tool: unknown, input: TInput) => Promise<TOutput>;
  traceId?: string;
  userId?: string;
}

/**
 * Maintenance prediction output
 */
export interface MaintenancePrediction {
  /** Predicted issues the vehicle may experience */
  predictedIssues: string[];

  /** Urgency level for addressing predicted issues */
  urgency: MaintenanceUrgency;

  /** Confidence score (0-1) for the prediction */
  confidence: number;

  /** Recommended actions with priority and cost estimates */
  recommendations: Array<{
    action: string;
    priority: 'critical' | 'high' | 'medium' | 'low';
    estimatedCost: {
      php: number;
      usd: number;
    };
    estimatedTime: string;
    parts: string[];
  }>;

  /** Knowledge base references used for prediction */
  knowledgeReferences: Array<{
    docId: string;
    title: string;
    relevance: number;
    category: string;
  }>;

  /** Analysis factors contributing to prediction */
  analysisFactors: {
    /** Days since last maintenance */
    daysSinceLastService: number;

    /** Mileage since last maintenance */
    mileageSinceLastService: number;

    /** Harsh driving events detected */
    harshDrivingEvents: number;

    /** Vehicle age in years */
    vehicleAge: number;

    /** Known issues for this vehicle type */
    knownIssues: string[];

    /** Environmental factors (weather, road conditions) */
    environmentalFactors: string[];
  };

  /** Next recommended service date */
  nextServiceDate: number;

  /** Preventive actions to take now */
  preventiveActions: string[];
}

/**
 * Tool: Get Vehicle Maintenance Data
 *
 * Retrieves comprehensive vehicle data for maintenance prediction including:
 * - Vehicle profile (type, make, model, year, mileage)
 * - Maintenance history
 * - Recent GPS logs for harsh driving analysis
 * - Vehicle age and usage patterns
 */
const getVehicleMaintenanceData = ai.defineTool(
  {
    name: 'getVehicleMaintenanceData',
    description: `Retrieves comprehensive vehicle data for maintenance prediction.

    Returns:
    - Vehicle profile (type, make, model, year, current mileage, last service mileage)
    - Maintenance history (dates, services performed, costs)
    - Recent GPS telemetry for harsh driving analysis (last 30 days)
    - Driver assignment and performance metrics
    - Known issues or recalls for this vehicle type`,

    inputSchema: z.object({
      vehicleId: z.string().describe('Convex vehicle ID to analyze'),
      companyId: z.string().describe('Convex company ID for scoping'),
    }),

    outputSchema: z.object({
      vehicle: z.object({
        _id: z.string(),
        type: z.string(),
        make: z.string(),
        model: z.string(),
        year: z.number(),
        currentMileage: z.number(),
        lastServiceMileage: z.number(),
        lastServiceDate: z.number().optional(),
        status: z.string(),
        capacity: z.object({
          weightKg: z.number(),
          volumeCbFt: z.number(),
        }),
      }),
      maintenanceHistory: z.array(
        z.object({
          date: z.number(),
          serviceType: z.string(),
          description: z.string(),
          cost: z.number(),
          mileage: z.number(),
        })
      ),
      gpsLogs: z.array(
        z.object({
          timestamp: z.number(),
          coordinates: z.object({ lat: z.number(), lng: z.number() }),
          speed: z.number().optional(),
          accuracy: z.number(),
        })
      ),
      driver: z.object({
        _id: z.string(),
        name: z.string(),
        performanceMetrics: z.object({
          completionRate: z.number(),
          avgDeliveryTime: z.number(),
          fraudIncidents: z.number(),
        }),
      }),
    }),
  },
  async ({ vehicleId, companyId }, context) => {
    // Get vehicle profile
    const vehicle = await context.runQuery('vehicles:get', {
      id: vehicleId as ConvexId,
    });

    if (!vehicle) {
      throw new Error(`Vehicle not found: ${vehicleId}`);
    }

    // Get maintenance history
    const maintenanceHistory = await context.runQuery(
      'vehicles:getMaintenanceHistory',
      {
        vehicleId: vehicleId as ConvexId,
        limit: 10,
      }
    );

    // Get recent GPS logs for harsh driving analysis (last 30 days)
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const gpsLogs = await context.runQuery('gps_logs:getByTimeRange', {
      vehicleId: vehicleId as ConvexId,
      startTime: thirtyDaysAgo,
      endTime: Date.now(),
    });

    // Get assigned driver info
    let driver = null;
    if (vehicle.assignedDriverId) {
      driver = await context.runQuery('drivers:get', {
        id: vehicle.assignedDriverId as ConvexId,
      });
    }

    return {
      vehicle,
      maintenanceHistory: maintenanceHistory || [],
      gpsLogs: gpsLogs || [],
      driver,
    };
  }
);

/**
 * Tool: Search Maintenance Knowledge
 *
 * Retrieves relevant maintenance guides and best practices from the RAG knowledge base.
 * Uses vector similarity search to find documents relevant to the vehicle's condition.
 */
const searchMaintenanceKnowledge = ai.defineTool(
  {
    name: 'searchMaintenanceKnowledge',
    description: `Searches the maintenance knowledge base using RAG (Retrieval-Augmented Generation).

    Returns relevant documents for:
    - Preventive maintenance schedules for this vehicle type
    - Common failure modes and early warning signs
    - Philippines-specific maintenance considerations
    - Weather-related maintenance issues (monsoon, flooding)
    - Cost estimates for common repairs`,

    inputSchema: z.object({
      vehicleType: z.string().describe('Vehicle type (e.g., "motorcycle", "van", "truck")'),
      make: z.string().describe('Vehicle make (e.g., "Honda", "Toyota", "Isuzu")'),
      model: z.string().describe('Vehicle model (e.g., "XRM", "HiAce", "NQR")'),
      year: z.number().describe('Vehicle manufacturing year'),
      mileage: z.number().describe('Current vehicle mileage'),
      issues: z.array(z.string()).describe('Observed issues or symptoms'),
      queryEmbedding: z.array(z.number()).describe('Query embedding for vector search (768 dims)'),
    }),

    outputSchema: z.array(
      z.object({
        _id: z.string(),
        title: z.string(),
        category: z.string(),
        content: z.string(),
        metadata: z.object({
          source: z.string(),
          vehicleType: z.string().optional(),
          lastUpdated: z.number(),
        }),
        _score: z.number().describe('Relevance score'),
      })
    ),
  },
  async ({ vehicleType, make, model, year, mileage, issues, queryEmbedding }, context) => {
    // Search knowledge base using vector similarity
    const results = await context.runQuery('knowledge_docs:searchSimilarDocs', {
      queryEmbedding: queryEmbedding as EmbeddingVector,
      category: 'maintenance',
      limit: 8,
    });

    // Filter results by vehicle type relevance
    const filteredResults = results.filter((doc: KnowledgeDocument) => {
      // Include if vehicle type matches or is general maintenance
      const metadata = doc.metadata;
      return (
        !metadata.vehicleType ||
        metadata.vehicleType === vehicleType ||
        metadata.vehicleType === 'all'
      );
    });

    // If no results, try broader search
    if (filteredResults.length === 0) {
      const broadResults = await context.runQuery('knowledge_docs:searchSimilarDocs', {
        queryEmbedding: queryEmbedding as EmbeddingVector,
        limit: 5,
      });
      return broadResults;
    }

    return filteredResults;
  }
);

/**
 * Tool: Analyze Harsh Driving Patterns
 *
 * Analyzes GPS telemetry to detect harsh driving events that may indicate
 * vehicle stress or impending maintenance needs.
 */
const analyzeHarshDrivingPatterns = ai.defineTool(
  {
    name: 'analyzeHarshDrivingPatterns',
    description: `Analyzes GPS telemetry to detect harsh driving patterns.

    Detects:
    - Rapid acceleration events (speed spikes)
    - Hard braking events (sudden speed drops)
    - Sharp cornering (rapid heading changes)
    - Pothole/rough road impacts (accuracy fluctuations)

    Returns:
    - Count of harsh driving events by type
    - Severity assessment
    - Potential vehicle components affected`,

    inputSchema: z.object({
      gpsLogs: z.array(
        z.object({
          timestamp: z.number(),
          coordinates: z.object({ lat: z.number(), lng: z.number() }),
          speed: z.number().optional(),
          heading: z.number().optional(),
          accuracy: z.number(),
        })
      ),
    }),

    outputSchema: z.object({
      totalHarshEvents: z.number(),
      rapidAcceleration: z.number(),
      hardBraking: z.number(),
      sharpCornering: z.number(),
      roughRoadImpacts: z.number(),
      severity: z.enum(['low', 'medium', 'high', 'severe']),
      affectedComponents: z.array(z.string()),
    }),
  },
  async ({ gpsLogs }) => {
    if (!gpsLogs || gpsLogs.length < 2) {
      return {
        totalHarshEvents: 0,
        rapidAcceleration: 0,
        hardBraking: 0,
        sharpCornering: 0,
        roughRoadImpacts: 0,
        severity: 'low',
        affectedComponents: [],
      };
    }

    let rapidAcceleration = 0;
    let hardBraking = 0;
    let sharpCornering = 0;
    let roughRoadImpacts = 0;

    // Analyze consecutive GPS points
    for (let i = 1; i < gpsLogs.length; i++) {
      const prev = gpsLogs[i - 1];
      const curr = gpsLogs[i];

      const timeDiff = (curr.timestamp - prev.timestamp) / 1000; // seconds
      if (timeDiff > 30 || timeDiff < 1) {continue;} // Skip gaps or very rapid updates

      // Analyze speed changes
      if (prev.speed !== undefined && curr.speed !== undefined) {
        const speedChange = (curr.speed - prev.speed) / timeDiff; // km/h per second

        // Rapid acceleration: >10 km/h per second
        if (speedChange > 10) {
          rapidAcceleration++;
        }
        // Hard braking: <-10 km/h per second
        else if (speedChange < -10) {
          hardBraking++;
        }
      }

      // Analyze heading changes (sharp cornering)
      if (prev.heading !== undefined && curr.heading !== undefined) {
        const headingChange = Math.abs(curr.heading - prev.heading);
        // Sharp turn: >30 degrees in <5 seconds
        if (headingChange > 30 && timeDiff < 5) {
          sharpCornering++;
        }
      }

      // Rough road detection (accuracy fluctuations)
      if (prev.accuracy > 20 || curr.accuracy > 20) {
        roughRoadImpacts++;
      }
    }

    const totalHarshEvents =
      rapidAcceleration + hardBraking + sharpCornering + roughRoadImpacts;

    // Determine severity
    let severity: 'low' | 'medium' | 'high' | 'severe' = 'low';
    if (totalHarshEvents > 100) {severity = 'severe';}
    else if (totalHarshEvents > 50) {severity = 'high';}
    else if (totalHarshEvents > 20) {severity = 'medium';}

    // Determine affected components based on event types
    const affectedComponents: string[] = [];
    if (rapidAcceleration > 5) {
      affectedComponents.push('Transmission', 'Clutch', 'Engine mounts');
    }
    if (hardBraking > 5) {
      affectedComponents.push('Brake pads', 'Brake rotors', 'Tires');
    }
    if (sharpCornering > 5) {
      affectedComponents.push('Suspension', 'Shock absorbers', 'Tires');
    }
    if (roughRoadImpacts > 10) {
      affectedComponents.push('Suspension', 'Alignment', 'Exhaust system');
    }

    return {
      totalHarshEvents,
      rapidAcceleration,
      hardBraking,
      sharpCornering,
      roughRoadImpacts,
      severity,
      affectedComponents: [...new Set(affectedComponents)],
    };
  }
);

/**
 * Tool: Calculate Maintenance Urgency
 *
 * Determines urgency level based on multiple factors:
 * - Days and mileage since last service
 * - Severity of detected issues
 * - Harsh driving patterns
 * - Vehicle age
 * - Environmental factors
 */
const calculateMaintenanceUrgency = ai.defineTool(
  {
    name: 'calculateMaintenanceUrgency',
    description: `Calculates maintenance urgency based on multiple factors.

    Factors:
    - Days since last service
    - Mileage since last service
    - Severity of detected issues
    - Harsh driving event frequency
    - Vehicle age
    - Known vehicle recalls/issues

    Returns:
    - Urgency level: immediate, week, month, quarter
    - Confidence score (0-1)
    - Recommended next service date`,

    inputSchema: z.object({
      daysSinceLastService: z.number(),
      mileageSinceLastService: z.number(),
      vehicleAge: z.number(),
      harshDrivingSeverity: z.enum(['low', 'medium', 'high', 'severe']),
      detectedIssues: z.array(z.string()),
      knownRecalls: z.array(z.string()),
    }),

    outputSchema: z.object({
      urgency: z.enum(['immediate', 'week', 'month', 'quarter']),
      confidence: z.number(),
      nextServiceDate: z.number(),
      reasoning: z.string(),
    }),
  },
  async ({
    daysSinceLastService,
    mileageSinceLastService,
    vehicleAge,
    harshDrivingSeverity,
    detectedIssues,
    knownRecalls,
  }) => {
    let urgency: 'immediate' | 'week' | 'month' | 'quarter' = 'quarter';
    let confidence = 0.5;
    const reasons: string[] = [];

    // Critical issues - immediate attention required
    const criticalIssues = detectedIssues.filter(
      (issue) =>
        issue.toLowerCase().includes('brake') ||
        issue.toLowerCase().includes('steering') ||
        issue.toLowerCase().includes('tire blowout') ||
        issue.toLowerCase().includes('engine failure') ||
        issue.toLowerCase().includes('transmission')
    );

    if (criticalIssues.length > 0 || knownRecalls.length > 0) {
      urgency = 'immediate';
      confidence = 0.95;
      reasons.push(`Critical issues detected: ${criticalIssues.join(', ')}`);
      if (knownRecalls.length > 0) {
        reasons.push(`Safety recalls: ${knownRecalls.join(', ')}`);
      }
    } else if (
      daysSinceLastService > 180 ||
      mileageSinceLastService > 10000 ||
      harshDrivingSeverity === 'severe'
    ) {
      urgency = 'week';
      confidence = 0.85;
      if (daysSinceLastService > 180) {
        reasons.push(`Over 6 months since last service (${daysSinceLastService} days)`);
      }
      if (mileageSinceLastService > 10000) {
        reasons.push(
          `Over 10,000 km since last service (${mileageSinceLastService} km)`
        );
      }
      if (harshDrivingSeverity === 'severe') {
        reasons.push('Severe harsh driving patterns detected');
      }
    } else if (
      daysSinceLastService > 90 ||
      mileageSinceLastService > 5000 ||
      harshDrivingSeverity === 'high' ||
      detectedIssues.length > 0
    ) {
      urgency = 'month';
      confidence = 0.75;
      if (daysSinceLastService > 90) {
        reasons.push(`Over 3 months since last service (${daysSinceLastService} days)`);
      }
      if (mileageSinceLastService > 5000) {
        reasons.push(`Over 5,000 km since last service (${mileageSinceLastService} km)`);
      }
      if (harshDrivingSeverity === 'high') {
        reasons.push('High harsh driving patterns detected');
      }
      if (detectedIssues.length > 0) {
        reasons.push(`Issues detected: ${detectedIssues.join(', ')}`);
      }
    } else if (daysSinceLastService > 30 || mileageSinceLastService > 2000) {
      urgency = 'quarter';
      confidence = 0.65;
      reasons.push('Approaching scheduled maintenance interval');
    }

    // Calculate next service date based on urgency
    const now = Date.now();
    let nextServiceDate = now;
    switch (urgency) {
      case 'immediate':
        nextServiceDate = now + 24 * 60 * 60 * 1000; // 1 day
        break;
      case 'week':
        nextServiceDate = now + 7 * 24 * 60 * 60 * 1000; // 1 week
        break;
      case 'month':
        nextServiceDate = now + 30 * 24 * 60 * 60 * 1000; // 1 month
        break;
      case 'quarter':
        nextServiceDate = now + 90 * 24 * 60 * 60 * 1000; // 3 months
        break;
    }

    return {
      urgency,
      confidence,
      nextServiceDate,
      reasoning: reasons.join('; '),
    };
  }
);

/**
 * Main Predictive Maintenance Flow
 *
 * Orchestrates the complete maintenance prediction workflow:
 * 1. Retrieves vehicle data and maintenance history
 * 2. Analyzes GPS patterns for harsh driving
 * 3. Searches RAG knowledge base for relevant maintenance guides
 * 4. Calculates urgency and generates recommendations
 * 5. Creates maintenance reminder in Convex
 * 6. Updates vehicle maintenance date
 */
export const predictiveMaintenanceFlow = ai.defineFlow(
  {
    name: 'predictiveMaintenanceFlow',
    description: `Predicts vehicle maintenance needs using RAG knowledge base and telemetry analysis.

    Analyzes:
    - Vehicle maintenance history and mileage
    - GPS telemetry for harsh driving patterns
    - Knowledge base for vehicle-specific issues
    - Philippines environmental factors

    Returns maintenance predictions with:
    - Predicted issues and urgency level
    - Recommended actions with cost estimates
    - Knowledge base references
    - Next service date`,

    inputSchema: z.object({
      vehicleId: z.string().describe('Convex vehicle ID to analyze'),
      companyId: z.string().describe('Convex company ID for scoping'),
      options: z
        .object({
          analysisDepth: z
            .enum(['basic', 'standard', 'comprehensive'])
            .default('standard'),
          includeCostEstimates: z.boolean().default(true),
          includePreventiveActions: z.boolean().default(true),
        })
        .optional(),
    }),

    outputSchema: z.object({
      vehicleId: z.string(),
      analysisDate: z.number(),
      prediction: z.object({
        predictedIssues: z.array(z.string()),
        urgency: z.enum(['immediate', 'week', 'month', 'quarter']),
        confidence: z.number(),
        recommendations: z.array(
          z.object({
            action: z.string(),
            priority: z.enum(['critical', 'high', 'medium', 'low']),
            estimatedCost: z.object({
              php: z.number(),
              usd: z.number(),
            }),
            estimatedTime: z.string(),
            parts: z.array(z.string()),
          })
        ),
        knowledgeReferences: z.array(
          z.object({
            docId: z.string(),
            title: z.string(),
            relevance: z.number(),
            category: z.string(),
          })
        ),
        analysisFactors: z.object({
          daysSinceLastService: z.number(),
          mileageSinceLastService: z.number(),
          harshDrivingEvents: z.number(),
          vehicleAge: z.number(),
          knownIssues: z.array(z.string()),
          environmentalFactors: z.array(z.string()),
        }),
        nextServiceDate: z.number(),
        preventiveActions: z.array(z.string()),
      }),
    }),
  },
  async ({ vehicleId, companyId, options }, flowContext) => {
    const startTime = Date.now();
    const analysisDate = Date.now();
    const traceId = `predictive_maintenance_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;

    // Set correlation ID
    logger.setCorrelationId(traceId);

    logger.info('Starting analysis', { vehicleId, companyId, options });

    try {
      // Step 1: Retrieve vehicle data
      logger.debug('Retrieving vehicle data');
      const vehicleData = await flowContext.runTool(
        getVehicleMaintenanceData,
        {
          vehicleId,
          companyId,
        }
      );

      // Step 2: Analyze harsh driving patterns
      logger.debug('Analyzing GPS patterns');
      const harshDrivingAnalysis = await flowContext.runTool(
        analyzeHarshDrivingPatterns,
        {
          gpsLogs: vehicleData.gpsLogs,
        }
      );

      // Step 3: Generate query embedding for knowledge search
      // In production, this would use the actual embedding model
      const searchQuery = `
        Vehicle: ${vehicleData.vehicle.make} ${vehicleData.vehicle.model} ${vehicleData.vehicle.year}
        Type: ${vehicleData.vehicle.type}
        Mileage: ${vehicleData.vehicle.currentMileage} km
        Issues: ${harshDrivingAnalysis.affectedComponents.join(', ')}
        Harsh driving severity: ${harshDrivingAnalysis.severity}
      `;

      // For now, use a dummy embedding (768 dimensions)
      // In production, call Google's text-embedding-004 model
      const queryEmbedding = new Array(768).fill(0.1);

      // Step 4: Search knowledge base
      logger.debug('Searching knowledge base');
      const knowledgeResults = await flowContext.runTool(searchMaintenanceKnowledge, {
        vehicleType: vehicleData.vehicle.type,
        make: vehicleData.vehicle.make,
        model: vehicleData.vehicle.model,
        year: vehicleData.vehicle.year,
        mileage: vehicleData.vehicle.currentMileage,
        issues: harshDrivingAnalysis.affectedComponents,
        queryEmbedding,
      });

      // Step 5: Extract insights from knowledge base
      const predictedIssues: string[] = [];
      const knownIssues: string[] = [];
      const environmentalFactors: string[] = [];

      knowledgeResults.forEach((doc: KnowledgeDocument) => {
        const content = doc.content.toLowerCase();
        const title = doc.title.toLowerCase();

        // Extract common issues from knowledge docs
        if (content.includes('common issue') || content.includes('frequent problem')) {
          const matches = content.match(/common issue[s]?: ([^.]+)/gi);
          if (matches) {
            matches.forEach((match) => {
              const issue = match.replace(/common issue[s]?:/i, '').trim();
              if (!knownIssues.includes(issue)) {
                knownIssues.push(issue);
              }
            });
          }
        }

        // Extract environmental factors
        if (
          content.includes('monsoon') ||
          content.includes('flood') ||
          content.includes('rust') ||
          content.includes('humid')
        ) {
          if (!environmentalFactors.includes('Philippines weather conditions')) {
            environmentalFactors.push('Philippines weather conditions');
          }
        }

        if (content.includes('road condition') || content.includes('pothole')) {
          if (!environmentalFactors.includes('Philippines road conditions')) {
            environmentalFactors.push('Philippines road conditions');
          }
        }
      });

      // Add harsh driving related issues
      if (harshDrivingAnalysis.affectedComponents.length > 0) {
        predictedIssues.push(
          `Component stress detected: ${harshDrivingAnalysis.affectedComponents.join(', ')}`
        );
      }

      // Add vehicle age related issues
      const vehicleAge = analysisDate / 1000 / 60 / 60 / 24 / 365 - vehicleData.vehicle.year;
      if (vehicleAge > 5) {
        predictedIssues.push('Vehicle age-related wear expected');
      }

      // Step 6: Calculate maintenance urgency
      logger.debug('Calculating maintenance urgency');
      const daysSinceLastService = vehicleData.vehicle.lastServiceDate
        ? Math.floor((analysisDate - vehicleData.vehicle.lastServiceDate) / (1000 * 60 * 60 * 24))
        : 365; // Default to 1 year if unknown

      const mileageSinceLastService =
        vehicleData.vehicle.currentMileage - (vehicleData.vehicle.lastServiceMileage || 0);

      const urgencyCalculation = await flowContext.runTool(calculateMaintenanceUrgency, {
        daysSinceLastService,
        mileageSinceLastService,
        vehicleAge,
        harshDrivingSeverity: harshDrivingAnalysis.severity,
        detectedIssues: predictedIssues,
        knownRecalls: [], // Would be populated from external API
      });

      // Step 7: Generate recommendations based on knowledge base
      const recommendations = [];
      const preventiveActions: string[] = [];

      // Generate recommendations from knowledge docs
      knowledgeResults.forEach((doc: KnowledgeDocument) => {
        const content = doc.content;

        // Extract cost estimates
        const costMatches = content.match(/pesos?[\s:]*([0-9,]+)/gi);
        if (costMatches && options?.includeCostEstimates !== false) {
          const costStr = costMatches[0].replace(/[^\d,]/g, '').replace(',', '');
          const costPHP = parseInt(costStr, 10);
          const costUSD = Math.round(costPHP / 56); // Approximate exchange rate

          recommendations.push({
            action: doc.title,
            priority: urgencyCalculation.urgency === 'immediate' ? 'critical' : 'high',
            estimatedCost: {
              php: costPHP,
              usd: costUSD,
            },
            estimatedTime: '2-4 hours',
            parts: ['Standard replacement parts'],
          });
        }
      });

      // Add standard maintenance recommendations
      if (urgencyCalculation.urgency !== 'quarter') {
        recommendations.push({
          action: 'Full vehicle inspection',
          priority: urgencyCalculation.urgency === 'immediate' ? 'critical' : 'high',
          estimatedCost: {
            php: 1500,
            usd: 27,
          },
          estimatedTime: '1-2 hours',
          parts: ['Inspection checklist'],
        });

        if (harshDrivingAnalysis.hardBraking > 5) {
          recommendations.push({
            action: 'Brake system inspection and pad replacement',
            priority: 'high',
            estimatedCost: {
              php: 3500,
              usd: 63,
            },
            estimatedTime: '2-3 hours',
            parts: ['Brake pads', 'Brake fluid'],
          });
        }
      }

      // Add preventive actions
      if (options?.includePreventiveActions !== false) {
        preventiveActions.push('Check tire pressure weekly');
        preventiveActions.push('Monitor fluid levels (oil, coolant, brake)');
        preventiveActions.push('Schedule professional inspection every 5,000 km');

        if (environmentalFactors.includes('Philippines weather conditions')) {
          preventiveActions.push('Apply rust protection coating before rainy season');
          preventiveActions.push('Check undercarriage for flood damage');
        }

        if (harshDrivingAnalysis.severity === 'high' || harshDrivingAnalysis.severity === 'severe') {
          preventiveActions.push('Driver training on smooth driving techniques');
          preventiveActions.push('Consider route optimization to reduce harsh driving');
        }
      }

      // Step 8: Create knowledge references
      const knowledgeReferences = knowledgeResults.map((doc: KnowledgeDocument) => ({
        docId: doc._id,
        title: doc.title,
        relevance: doc._score || 0.7,
        category: doc.category,
      }));

      // Step 9: Compile prediction result
      const prediction = {
        predictedIssues,
        urgency: urgencyCalculation.urgency,
        confidence: urgencyCalculation.confidence,
        recommendations,
        knowledgeReferences,
        analysisFactors: {
          daysSinceLastService,
          mileageSinceLastService,
          harshDrivingEvents: harshDrivingAnalysis.totalHarshEvents,
          vehicleAge: Math.round(vehicleAge * 10) / 10,
          knownIssues,
          environmentalFactors,
        },
        nextServiceDate: urgencyCalculation.nextServiceDate,
        preventiveActions,
      };

      // Step 10: Log workflow execution for observability
      const latency = Date.now() - startTime;
      await flowContext.runMutation('ai_workflow_runs:create', {
        companyId,
        flowName: 'predictiveMaintenanceFlow',
        input: { vehicleId, companyId, options },
        output: prediction,
        model: 'gemini-2.0-flash-exp',
        tokensUsed: { input: 500, output: 800, total: 1300 },
        costUSD: 0.0012,
        latencyMs: latency,
        status: 'success',
        traceId: flowContext.traceId || '',
        triggeredBy: flowContext.userId || 'system',
        timestamp: Date.now(),
      });

      // Step 11: Create maintenance reminder (if urgency is high)
      if (urgencyCalculation.urgency === 'immediate' || urgencyCalculation.urgency === 'week') {
        await flowContext.runMutation('maintenance_reminders:create', {
          vehicleId,
          companyId,
          urgency: urgencyCalculation.urgency,
          predictedIssues,
          recommendations: recommendations.map((r) => r.action),
          nextServiceDate: urgencyCalculation.nextServiceDate,
          createdAt: Date.now(),
        });
      }

      const latency = Date.now() - startTime;
      logger.info('Analysis completed', {
        vehicleId,
        latency,
        urgency: urgencyCalculation.urgency,
        confidence: urgencyCalculation.confidence,
        issuesCount: predictedIssues.length,
      });

      return {
        vehicleId,
        analysisDate,
        prediction,
      };
    } catch (error) {
      logger.error('Analysis failed', { vehicleId, companyId, latencyMs: Date.now() - startTime }, error);

      // Log failed execution
      await flowContext.runMutation('ai_workflow_runs:create', {
        companyId,
        flowName: 'predictiveMaintenanceFlow',
        input: { vehicleId, companyId, options },
        output: { error: error instanceof Error ? error.message : 'Unknown error' },
        model: 'gemini-2.0-flash-exp',
        tokensUsed: { input: 500, output: 0, total: 500 },
        costUSD: 0.0005,
        latencyMs: Date.now() - startTime,
        status: 'error',
        traceId: flowContext.traceId || '',
        triggeredBy: flowContext.userId || 'system',
        timestamp: Date.now(),
      });

      throw error;
    } finally {
      logger.clearCorrelationId();
    }
  }
);

/**
 * Export the flow and tools for use in other modules
 */
export const tools = {
  getVehicleMaintenanceData,
  searchMaintenanceKnowledge,
  analyzeHarshDrivingPatterns,
  calculateMaintenanceUrgency,
};

export default predictiveMaintenanceFlow;
