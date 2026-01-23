/**
 * Genkit AI Workflows
 *
 * This directory contains all Genkit flow definitions for the NEXUS platform.
 *
 * Core Flows:
 * - autoDispatch: Intelligent shipment-to-driver assignment
 * - fraudDetection: GPS anomaly detection (teleportation, mock locations)
 * - predictiveMaintenance: Vehicle service prediction using RAG
 * - managerAssistant: Conversational AI for fleet queries
 *
 * Flow Pattern:
 * ```typescript
 * export const myFlow = ai.defineFlow(
 *   {
 *     name: 'myFlow',
 *     inputSchema: z.object({ ... }),
 *     outputSchema: z.object({ ... }),
 *   },
 *   async (input, flowContext) => {
 *     // 1. Use tools to gather data from Convex
 *     const data = await ai.tool('myTool')({ ... });
 *
 *     // 2. Use prompts for LLM interaction
 *     const result = await ai.prompt('my-prompt')({ ... });
 *
 *     // 3. Log workflow execution for observability
 *     await flowContext.runMutation('ai_workflow_runs:create', { ... });
 *
 *     return result.output;
 *   }
 * );
 * ```
 *
 * All flows must:
 * - Use Zod schemas for input/output validation
 * - Log to ai_workflow_runs table for cost tracking
 * - Include OpenTelemetry tracing
 * - Have comprehensive docstrings
 */

// Export auto-dispatch flow
export {
  autoDispatchFlow,
  autoDispatchFlowMetadata,
  AutoDispatchInputSchema,
  AutoDispatchOutputSchema,
} from './autoDispatch';

export type {
  AutoDispatchInput,
  AutoDispatchOutput,
} from './autoDispatch';

// Export predictive maintenance flow
export { predictiveMaintenanceFlow, tools as predictiveMaintenanceTools } from './predictiveMaintenance';
export type { MaintenancePrediction, MaintenanceUrgency } from './predictiveMaintenance';

// Export manager assistant flow
export {
  managerAssistantFlow,
  quickActions,
  conversationStarters,
} from './managerAssistant';

// Export route optimization flow
export {
  routeOptimizationFlow,
} from './routeOptimization';

export type {
  RouteOptimizationInput,
  RouteOptimizationOutput,
} from '../schemas/routeOptimizationSchemas';

// Export shipment form flows
export {
  magicFillFlow,
  magicFillFlowMetadata,
  shipmentSummaryFlow,
  shipmentSummaryFlowMetadata,
} from './shipmentForm';

export type {
  MagicFillInput,
  MagicFillOutput,
  ShipmentSummaryInput,
  ShipmentSummaryOutput,
} from './shipmentForm';

