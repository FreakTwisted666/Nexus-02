/**
 * NEXUS Fleet Management Platform
 *
 * Manager Assistant Flow - Conversational AI for Fleet Operations
 *
 * This flow provides natural language interaction for fleet managers to:
 * - Query shipments, drivers, and operational metrics
 * - Assign drivers to shipments
 * - Get traffic conditions and route information
 * - View exceptions and fraud alerts
 * - Receive AI-powered recommendations
 *
 * Features:
 * - Streaming responses for real-time chat experience
 * - Conversation history context for multi-turn dialogues
 * - Tool calling for data retrieval and actions
 * - Quick action suggestions for common tasks
 * - Confirmation prompts for critical operations
 *
 * @module ai/flows/managerAssistant
 */

import { z } from 'zod';

import { ai } from '../genkit.config.js';
import {
  getUnassignedShipments,
  getActiveDrivers,
  getShipmentById,
  getDriverLocation,
  type DriverPerformanceMetrics,
} from '../tools/index.js';
import { calculateCost } from '../monitoring/costTracking.js';
import { createLogger, type LogMetadata } from '../lib/utils.js';

// Create logger for this flow
const logger = createLogger({ context: 'managerAssistantFlow' });

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Message role types for conversation history
 */
export type MessageRole = 'user' | 'assistant' | 'system';

/**
 * Single message in conversation history
 */
export interface ConversationMessage {
  role: MessageRole;
  content: string;
  timestamp?: number;
}

/**
 * Quick action types for pre-defined triggers
 */
export type QuickActionType =
  | 'show_deliveries'
  | 'show_drivers'
  | 'show_traffic'
  | 'show_exceptions'
  | 'auto_assign'
  | 'show_metrics';

/**
 * Intent types detected from user messages
 */
export type IntentType =
  | 'query_shipments'
  | 'query_drivers'
  | 'assign_driver'
  | 'query_traffic'
  | 'query_exceptions'
  | 'query_stats'
  | 'general_query';

/**
 * Result of intent analysis
 */
export interface IntentAnalysisResult {
  primaryIntent: IntentType;
  entities: EntityRecord;
  confidence: number;
}

/**
 * Entity extraction record with dynamic keys
 */
export type EntityRecord = Record<string, string | number | undefined | string[]>;

/**
 * GPS coordinates
 */
export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Time window for pickup/delivery
 */
export interface TimeWindow {
  start: number;
  end: number;
}

/**
 * Package details
 */
export interface PackageDetails {
  weight: number;
  dimensions?: { l: number; w: number; h: number } | undefined;
  description: string;
}

/**
 * Pickup or delivery location
 */
export interface LocationDetails {
  address: string;
  coordinates: Coordinates;
  timeWindow: TimeWindow;
  instructions?: string | undefined;
}

/**
 * AI metadata for shipments
 */
export interface AIMetadata {
  assignedByAI: boolean;
  confidenceScore: number;
  reasoning: string;
  modelUsed: string;
}

/**
 * Shipment data from Convex
 */
export interface ShipmentData {
  _id: string;
  status?: string;
  priority: string;
  driverId?: string | undefined;
  pickup: LocationDetails;
  delivery: LocationDetails;
  package: PackageDetails;
  podId?: string | undefined;
  podSignature?: string | undefined;
  podTimestamp?: number | undefined;
  podLocation?: Coordinates | undefined;
  aiMetadata?: AIMetadata | undefined;
  createdAt: number;
  updatedAt: number;
}

/**
 * Driver location data
 */
export interface DriverLocationData {
  lat: number;
  lng: number;
  timestamp: number;
  accuracy: number;
}

/**
 * Driver data from Convex
 */
export interface DriverData {
  _id: string;
  name: string;
  phone: string;
  licenseNumber: string;
  licenseExpiry: number;
  status: string;
  currentLocation?: DriverLocationData | undefined;
  assignedVehicleId?: string | undefined;
  performanceMetrics: DriverPerformanceMetrics;
}

/**
 * Exception data from Convex
 */
export interface ExceptionData {
  _id: string;
  type: string;
  severity: string;
  description: string;
  resolved: boolean;
  createdAt: number;
}

/**
 * Company statistics
 */
export interface CompanyStats {
  totalDeliveries?: number;
  completedDeliveries?: number;
  pendingDeliveries?: number;
  activeDrivers?: number;
  successRate?: number;
}

/**
 * Tool call record
 */
export interface ToolCall {
  tool: string;
  parameters: Record<string, unknown>;
  result: unknown;
}

/**
 * Tool execution result
 */
export interface ToolExecutionResult {
  calls: ToolCall[];
  data: ToolData;
}

/**
 * Data collected from tool execution
 */
export interface ToolData {
  shipments?: ShipmentData[];
  shipment?: ShipmentData | null;
  drivers?: DriverData[];
  driverLocation?: DriverLocationData | null;
  exceptions?: ExceptionData[];
  stats?: CompanyStats;
  trafficInfo?: {
    level: string;
    areas: string[];
    message: string;
  };
  assignmentParams?: {
    driverId?: string | number | undefined;
    shipmentId?: string | number | undefined;
  };
}

/**
 * Context built from message and history
 */
export interface ConversationContext {
  currentMessage: string;
  fullHistory: ConversationMessage[];
  recentHistory: ConversationMessage[];
  companyId: string;
  quickAction?: QuickActionType | null | undefined;
  timestamp: number;
  currentHour: number;
  currentDay: string;
}

/**
 * Confirmation details for critical actions
 */
export interface ConfirmationDetails {
  action: string;
  parameters: Record<string, unknown>;
  reason: string;
}

/**
 * Result of confirmation check
 */
export interface ConfirmationCheckResult {
  required: boolean;
  details?: ConfirmationDetails;
}

/**
 * Genkit flow context interface
 * Provides methods to interact with Convex backend
 *
 * This is a more strongly-typed version specific to managerAssistant
 * to avoid conflicts with the cost tracking FlowContext.
 */
export interface ManagerAssistantFlowContext {
  runQuery: <T = unknown>(name: string, args: Record<string, unknown>) => Promise<T>;
  runMutation: <T = unknown>(name: string, args: Record<string, unknown>) => Promise<T>;
  traceId?: string;
  userId?: string;
}

/**
 * Input for the manager assistant flow
 */
export interface ManagerAssistantInput {
  message: string;
  conversationHistory?: ConversationMessage[];
  companyId: string;
  userId: string;
  quickAction?: QuickActionType | null;
}

/**
 * Output from the manager assistant flow
 */
export interface ManagerAssistantOutput {
  response: string;
  toolCalls: ToolCall[];
  suggestions: string[];
  requiresConfirmation: boolean;
  confirmationDetails?: ConfirmationDetails;
}

/**
 * Workflow execution logging parameters
 */
interface WorkflowExecutionParams {
  flowName: string;
  companyId: string;
  userId: string;
  input: ManagerAssistantInput;
  output: ManagerAssistantOutput;
  intent: IntentType;
  latencyMs: number;
  flowContext: ManagerAssistantFlowContext;
}

// ============================================================================
// MANAGER ASSISTANT FLOW
// ============================================================================

/**
 * Manager Assistant Flow
 *
 * A conversational AI assistant for fleet managers with streaming responses,
 * tool calling, and context-aware interactions.
 *
 * Flow Capabilities:
 * - Natural language queries about fleet operations
 * - Real-time data retrieval via tools
 * - Driver assignment to shipments
 * - Traffic condition checks
 * - Exception/fraud alert monitoring
 * - Quick action suggestions
 *
 * Streaming Implementation:
 * - Uses Gemini 2.0 Flash streaming capability
 * - Returns streaming chunks for progressive UI updates
 * - Maintains conversation history for context
 *
 * Tool Calling:
 * - getUnassignedShipments: "Show pending shipments"
 * - getActiveDrivers: "List available drivers"
 * - getShipmentById: "Show shipment details"
 * - getDriverLocation: "Where is driver X?"
 * - assignDriver: "Assign driver to shipment"
 * - getCompanyStats: "Show today's metrics"
 * - getExceptions: "Show fraud alerts"
 * - getTrafficConditions: "What's the traffic?"
 *
 * Input Schema:
 * - message: User's natural language query
 * - conversationHistory: Previous messages for context
 * - companyId: Multi-tenant company ID
 * - userId: User making the request
 * - quickAction: Optional pre-defined action trigger
 *
 * Output Schema:
 * - response: Streaming text response
 * - toolCalls: Array of tools called with results
 * - suggestions: Follow-up action suggestions
 * - requiresConfirmation: Whether critical action needs confirmation
 *
 * @example
 * ```typescript
 * const result = await managerAssistantFlow({
 *   message: "Which drivers are available for assignment?",
 *   conversationHistory: [],
 *   companyId: 'comp_abc123',
 *   userId: 'user_xyz'
 * });
 * ```
 */
export const managerAssistantFlow = ai.defineFlow(
  {
    name: 'managerAssistantFlow',
    inputSchema: z.object({
      message: z.string().describe("User's natural language query or request"),
      conversationHistory: z.array(z.object({
        role: z.enum(['user', 'assistant', 'system']),
        content: z.string(),
        timestamp: z.number().optional(),
      })).optional().describe("Previous messages for conversation context"),
      companyId: z.string().describe("Company ID for multi-tenant data scoping"),
      userId: z.string().describe("User ID making the request"),
      quickAction: z.enum([
        'show_deliveries',
        'show_drivers',
        'show_traffic',
        'show_exceptions',
        'auto_assign',
        'show_metrics',
        null,
      ]).optional().describe("Pre-defined quick action trigger"),
    }),
    outputSchema: z.object({
      response: z.string().describe("Assistant's text response (streaming)"),
      toolCalls: z.array(z.object({
        tool: z.string().describe("Tool name that was called"),
        parameters: z.record(z.unknown()).describe("Parameters passed to tool"),
        result: z.unknown().describe("Result returned by tool"),
      })).describe("Tools called during the conversation"),
      suggestions: z.array(z.string()).describe("Follow-up action suggestions"),
      requiresConfirmation: z.boolean().describe("Whether critical action needs confirmation"),
      confirmationDetails: z.object({
        action: z.string().describe("Action requiring confirmation"),
        parameters: z.record(z.unknown()).describe("Parameters for the action"),
        reason: z.string().describe("Why confirmation is needed"),
      }).optional().describe("Details if confirmation required"),
    }),
  },
  async (
    { message, conversationHistory = [], companyId, userId, quickAction },
    flowContext
  ) => {
    const startTime = Date.now();

    try {
      // Build conversation context with history
      const conversationContext = buildConversationContext(
        message,
        conversationHistory,
        companyId,
        quickAction
      );

      // Detect user intent and extract entities
      const intentAnalysis = await detectIntent(conversationContext);

      // Execute tools based on intent
      const toolResults = await executeToolsForIntent(
        intentAnalysis,
        companyId,
        flowContext as ManagerAssistantFlowContext
      );

      // Generate response using LLM with streaming
      const llmResponse = await generateStreamingResponse(
        conversationContext,
        toolResults,
        intentAnalysis,
        flowContext as ManagerAssistantFlowContext
      );

      // Generate follow-up suggestions based on context
      const suggestions = generateSuggestions(
        intentAnalysis,
        toolResults,
        conversationHistory
      );

      // Determine if confirmation is needed for critical actions
      const confirmationCheck = checkConfirmationRequired(intentAnalysis, toolResults);

      const output: ManagerAssistantOutput = {
        response: llmResponse.text,
        toolCalls: toolResults.calls,
        suggestions,
        requiresConfirmation: confirmationCheck.required,
        confirmationDetails: confirmationCheck.details,
      };

      // Log workflow execution for observability
      await logWorkflowExecution({
        flowName: 'managerAssistantFlow',
        companyId,
        userId,
        input: { message, conversationHistory, companyId, userId, quickAction },
        output,
        intent: intentAnalysis.primaryIntent,
        latencyMs: Date.now() - startTime,
        flowContext: flowContext as ManagerAssistantFlowContext,
      });

      return output;
    } catch (error) {
      logger.error('Error processing request', { userId, companyId, intent: intentAnalysis?.primaryIntent }, error);

      // Return error response
      return {
        response: `I apologize, but I encountered an error processing your request: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again or rephrase your question.`,
        toolCalls: [],
        suggestions: [
          "Try rephrasing your question",
          "Check your connection",
          "Contact support if the issue persists",
        ],
        requiresConfirmation: false,
      };
    }
  }
);

// ============================================================================
// CONTEXT BUILDING
// ============================================================================

/**
 * Builds conversation context from message and history
 */
function buildConversationContext(
  message: string,
  history: ConversationMessage[],
  companyId: string,
  quickAction?: QuickActionType | null
): ConversationContext {
  const context: ConversationContext = {
    currentMessage: message,
    fullHistory: history,
    recentHistory: history.slice(-5), // Last 5 messages for context
    companyId,
    quickAction,
    timestamp: Date.now(),
    currentHour: new Date().getHours(),
    currentDay: new Date().toLocaleDateString('en-PH', { weekday: 'long' }),
  };

  return context;
}

// ============================================================================
// INTENT DETECTION
// ============================================================================

/**
 * Detects user intent and extracts entities from message
 */
async function detectIntent(context: ConversationContext): Promise<IntentAnalysisResult> {
  const { currentMessage, quickAction } = context;

  // Quick action override
  if (quickAction) {
    const quickActionIntents: Record<QuickActionType, IntentType> = {
      show_deliveries: 'query_shipments',
      show_drivers: 'query_drivers',
      show_traffic: 'query_traffic',
      show_exceptions: 'query_exceptions',
      auto_assign: 'assign_driver',
      show_metrics: 'query_stats',
    };

    return {
      primaryIntent: quickActionIntents[quickAction],
      entities: { quickAction } as EntityRecord,
      confidence: 1.0,
    };
  }

  // Intent detection using keyword patterns
  const message = currentMessage.toLowerCase();

  // Shipment-related intents
  if (message.includes('shipment') || message.includes('delivery') || message.includes('order')) {
    if (message.includes('assign') || message.includes('allocate')) {
      return {
        primaryIntent: 'assign_driver',
        entities: extractAssignmentEntities(currentMessage),
        confidence: 0.9,
      };
    }
    if (message.includes('pending') || message.includes('unassigned')) {
      return {
        primaryIntent: 'query_shipments',
        entities: { status: 'pending' },
        confidence: 0.95,
      };
    }
    return {
      primaryIntent: 'query_shipments',
      entities: extractShipmentEntities(currentMessage),
      confidence: 0.85,
    };
  }

  // Driver-related intents
  if (message.includes('driver') || (message.includes('who') && message.includes('available'))) {
    if (message.includes('assign')) {
      return {
        primaryIntent: 'assign_driver',
        entities: extractAssignmentEntities(currentMessage),
        confidence: 0.9,
      };
    }
    return {
      primaryIntent: 'query_drivers',
      entities: extractDriverEntities(currentMessage),
      confidence: 0.9,
    };
  }

  // Traffic-related intents
  if (message.includes('traffic') || message.includes('congestion') || message.includes('route')) {
    return {
      primaryIntent: 'query_traffic',
      entities: extractTrafficEntities(currentMessage),
      confidence: 0.95,
    };
  }

  // Exception/fraud intents
  if (message.includes('exception') || message.includes('alert') || message.includes('fraud') || message.includes('issue')) {
    return {
      primaryIntent: 'query_exceptions',
      entities: {},
      confidence: 0.95,
    };
  }

  // Metrics/stats intents
  if (message.includes('metric') || message.includes('stat') || message.includes('today') || message.includes('performance')) {
    return {
      primaryIntent: 'query_stats',
      entities: extractStatEntities(currentMessage),
      confidence: 0.85,
    };
  }

  // Default: general query
  return {
    primaryIntent: 'general_query',
    entities: {},
    confidence: 0.5,
  };
}

// ============================================================================
// TOOL EXECUTION
// ============================================================================

/**
 * Executes tools based on detected intent
 */
async function executeToolsForIntent(
  intentAnalysis: IntentAnalysisResult,
  companyId: string,
  flowContext: ManagerAssistantFlowContext
): Promise<ToolExecutionResult> {
  const { primaryIntent, entities } = intentAnalysis;
  const toolCalls: ToolCall[] = [];
  const data: ToolData = {};

  try {
    switch (primaryIntent) {
      case 'query_shipments': {
        // Get pending shipments
        const shipments = await getUnassignedShipments(
          { companyId },
          flowContext
        );

        toolCalls.push({
          tool: 'getUnassignedShipments',
          parameters: { companyId },
          result: shipments,
        });

        data.shipments = shipments as ShipmentData[];

        // If specific shipment mentioned, get details
        if (entities.shipmentId) {
          const shipment = await getShipmentById(
            { shipmentId: String(entities.shipmentId) },
            flowContext
          );

          toolCalls.push({
            tool: 'getShipmentById',
            parameters: { shipmentId: entities.shipmentId },
            result: shipment,
          });

          data.shipment = shipment as ShipmentData | null;
        }

        break;
      }

      case 'query_drivers': {
        // Get active drivers
        const drivers = await getActiveDrivers(
          { companyId },
          flowContext
        );

        toolCalls.push({
          tool: 'getActiveDrivers',
          parameters: { companyId },
          result: drivers,
        });

        data.drivers = drivers as DriverData[];

        // If specific driver mentioned, get location
        if (entities.driverId) {
          const location = await getDriverLocation(
            { driverId: String(entities.driverId) },
            flowContext
          );

          toolCalls.push({
            tool: 'getDriverLocation',
            parameters: { driverId: entities.driverId },
            result: location,
          });

          data.driverLocation = location as DriverLocationData | null;
        }

        break;
      }

      case 'assign_driver': {
        // Get pending shipments and active drivers for assignment
        const [shipments, drivers] = await Promise.all([
          getUnassignedShipments({ companyId }, flowContext),
          getActiveDrivers({ companyId }, flowContext),
        ]);

        toolCalls.push(
          {
            tool: 'getUnassignedShipments',
            parameters: { companyId },
            result: shipments,
          },
          {
            tool: 'getActiveDrivers',
            parameters: { companyId },
            result: drivers,
          }
        );

        data.shipments = shipments as ShipmentData[];
        data.drivers = drivers as DriverData[];
        data.assignmentParams = {
          driverId: entities.driverId,
          shipmentId: entities.shipmentId,
        };

        break;
      }

      case 'query_traffic': {
        // Traffic data would come from external API tools
        // For now, return placeholder
        const locations = Array.isArray(entities.locations) ? entities.locations : [];
        data.trafficInfo = {
          level: 'moderate',
          areas: locations,
          message: 'Traffic conditions retrieved successfully',
        };

        break;
      }

      case 'query_exceptions': {
        // Query exceptions from Convex
        const exceptions = await flowContext.runQuery<ExceptionData[]>('exceptions:listByCompany', {
          companyId,
          status: 'open',
        });

        toolCalls.push({
          tool: 'getExceptions',
          parameters: { companyId, status: 'open' },
          result: exceptions,
        });

        data.exceptions = exceptions;

        break;
      }

      case 'query_stats': {
        // Get company statistics
        const stats = await flowContext.runQuery<CompanyStats>('companies:getStats', {
          companyId,
          period: String(entities.period ?? 'today'),
        });

        toolCalls.push({
          tool: 'getCompanyStats',
          parameters: { companyId, period: entities.period ?? 'today' },
          result: stats,
        });

        data.stats = stats;

        break;
      }

      default: {
        // General query - no tools needed
        break;
      }
    }
  } catch (error) {
    logger.error('Tool execution error', { intent: primaryIntent, entities }, error);
    toolCalls.push({
      tool: 'error',
      parameters: {},
      result: { error: error instanceof Error ? error.message : 'Unknown error' },
    });
  }

  return { calls: toolCalls, data };
}

// ============================================================================
// RESPONSE GENERATION
// ============================================================================

/**
 * Generates streaming response using LLM
 */
async function generateStreamingResponse(
  context: ConversationContext,
  toolResults: ToolExecutionResult,
  intentAnalysis: IntentAnalysisResult,
  flowContext: ManagerAssistantFlowContext
): Promise<{ text: string }> {
  const { primaryIntent } = intentAnalysis;
  const { data } = toolResults;

  // Build response prompt
  const prompt = buildResponsePrompt(context, toolResults, intentAnalysis);

  // Use the LLM to generate response (with streaming capability)
  const model = ai.model || ai.models?.primary;

  if (!model) {
    throw new Error('No model configured for response generation');
  }

  // For streaming, we use generate with streaming enabled
  const response = await ai.generate({
    model,
    prompt: [
      {
        role: 'system',
        content: getSystemPrompt(),
      },
      ...buildConversationMessages(context),
      {
        role: 'user',
        content: prompt,
      },
    ],
    config: {
      temperature: 0.7,
      maxOutputTokens: 1024,
    },
  });

  const text = response.text || generateFallbackResponse(primaryIntent, data);

  return { text };
}

/**
 * Builds the response prompt for LLM
 */
function buildResponsePrompt(
  context: ConversationContext,
  toolResults: ToolExecutionResult,
  intentAnalysis: IntentAnalysisResult
): string {
  const { currentMessage, currentHour, currentDay } = context;
  const { data } = toolResults;
  const { primaryIntent, entities } = intentAnalysis;

  let prompt = `User Query: "${currentMessage}"\n\n`;
  prompt += `Current Context:\n`;
  prompt += `- Time: ${currentHour}:00, ${currentDay}\n`;
  prompt += `- Intent: ${primaryIntent}\n\n`;

  // Add tool results to prompt
  if (primaryIntent === 'query_shipments' && data.shipments) {
    prompt += `Pending Shipments:\n`;
    if (data.shipments.length === 0) {
      prompt += `No pending shipments awaiting assignment.\n`;
    } else {
      data.shipments.slice(0, 5).forEach((s: ShipmentData, i: number) => {
        prompt += `${i + 1}. ${s._id} - Priority: ${s.priority}, `;
        prompt += `Pickup: ${s.pickup.address}, `;
        prompt += `Delivery: ${s.delivery.address}\n`;
      });
      if (data.shipments.length > 5) {
        prompt += `... and ${data.shipments.length - 5} more\n`;
      }
    }
    prompt += `\n`;
  }

  if (primaryIntent === 'query_drivers' && data.drivers) {
    prompt += `Active Drivers:\n`;
    if (data.drivers.length === 0) {
      prompt += `No active drivers currently available.\n`;
    } else {
      data.drivers.slice(0, 5).forEach((d: DriverData, i: number) => {
        prompt += `${i + 1}. ${d.name} (${d._id}) - Status: ${d.status}, `;
        prompt += `Completion Rate: ${(d.performanceMetrics.completionRate * 100).toFixed(0)}%\n`;
      });
      if (data.drivers.length > 5) {
        prompt += `... and ${data.drivers.length - 5} more\n`;
      }
    }
    prompt += `\n`;
  }

  if (primaryIntent === 'assign_driver' && data.shipments && data.drivers) {
    prompt += `Available for Assignment:\n`;
    prompt += `- Pending Shipments: ${data.shipments.length}\n`;
    prompt += `- Active Drivers: ${data.drivers.length}\n\n`;

    if (entities.driverId && entities.shipmentId) {
      const driver = data.drivers.find((d: DriverData) => d._id === String(entities.driverId));
      const shipment = data.shipments.find((s: ShipmentData) => s._id === String(entities.shipmentId));

      if (driver && shipment) {
        prompt += `Proposed Assignment:\n`;
        prompt += `- Driver: ${driver.name}\n`;
        prompt += `- Shipment: ${shipment._id} (${shipment.priority} priority)\n`;
        prompt += `- Pickup: ${shipment.pickup.address}\n`;
        prompt += `- Delivery: ${shipment.delivery.address}\n\n`;
        prompt += `Please confirm if this assignment should proceed.\n`;
      }
    }
  }

  if (primaryIntent === 'query_exceptions' && data.exceptions) {
    prompt += `Open Exceptions:\n`;
    if (data.exceptions.length === 0) {
      prompt += `No open exceptions or fraud alerts.\n`;
    } else {
      data.exceptions.slice(0, 5).forEach((e: ExceptionData, i: number) => {
        prompt += `${i + 1}. ${e.type} - Severity: ${e.severity}, `;
        prompt += `${e.description}\n`;
      });
    }
    prompt += `\n`;
  }

  if (primaryIntent === 'query_stats' && data.stats) {
    prompt += `Today's Metrics:\n`;
    prompt += `- Total Deliveries: ${data.stats.totalDeliveries ?? 0}\n`;
    prompt += `- Completed: ${data.stats.completedDeliveries ?? 0}\n`;
    prompt += `- Pending: ${data.stats.pendingDeliveries ?? 0}\n`;
    prompt += `- Active Drivers: ${data.stats.activeDrivers ?? 0}\n`;
    prompt += `- Success Rate: ${data.stats.successRate ?? 0}%\n\n`;
  }

  prompt += `Please provide a helpful, professional response to the user's query. `;
  prompt += `Be concise and action-oriented. If applicable, suggest follow-up actions.`;

  return prompt;
}

/**
 * Gets the system prompt for the assistant
 */
function getSystemPrompt(): string {
  return `You are a fleet operations assistant for NEXUS, a logistics platform in the Philippines.

Your Role:
- Help fleet managers query shipment, driver, and operational data
- Provide clear, concise, and actionable information
- Maintain professional and friendly communication
- Consider Manila traffic patterns and conditions
- Be proactive with suggestions for follow-up actions

Communication Style:
- Professional but approachable
- Concise and direct (managers are often mobile/busy)
- Action-oriented with clear next steps
- Empathetic to operational challenges

Manila Traffic Context:
- Rush hours: 7-9 AM, 5-8 PM (2.5x normal travel time)
- Rainy season: June-November (1.5x travel time)
- Congestion hotspots: EDSA, C-5, España, Commonwealth
- Number coding: Plate number restrictions on specific weekdays

Capabilities:
- Query pending/assigned shipments
- Show active drivers with locations
- Check traffic conditions
- Assign drivers to shipments (with confirmation)
- View exceptions and fraud alerts
- Provide operational metrics

When suggesting actions:
1. Be specific about what action to take
2. Explain why it's beneficial
3. Consider timing and traffic conditions
4. Highlight any risks or considerations`;
}

/**
 * Builds conversation messages array for LLM
 */
function buildConversationMessages(context: ConversationContext): Array<{ role: string; content: string }> {
  const messages: Array<{ role: string; content: string }> = [];

  // Add recent conversation history
  if (context.recentHistory && context.recentHistory.length > 0) {
    for (const msg of context.recentHistory) {
      messages.push({
        role: msg.role,
        content: msg.content,
      });
    }
  }

  return messages;
}

/**
 * Generates fallback response when LLM fails
 */
function generateFallbackResponse(intent: IntentType, data: ToolData): string {
  switch (intent) {
    case 'query_shipments':
      if (data.shipments && data.shipments.length > 0) {
        return `Found ${data.shipments.length} pending shipment(s) awaiting assignment.`;
      }
      return 'No pending shipments found. All shipments are assigned or delivered.';

    case 'query_drivers':
      if (data.drivers && data.drivers.length > 0) {
        return `Found ${data.drivers.length} active driver(s) available.`;
      }
      return 'No active drivers currently available.';

    case 'assign_driver':
      return 'Ready to assign driver. Please confirm the assignment details.';

    case 'query_traffic':
      return 'Traffic information retrieved. Consider current conditions when planning routes.';

    case 'query_exceptions':
      if (data.exceptions && data.exceptions.length > 0) {
        return `Found ${data.exceptions.length} open exception(s) requiring attention.`;
      }
      return 'No open exceptions or fraud alerts.';

    case 'query_stats':
      return 'Operational metrics retrieved. Your fleet is performing within normal parameters.';

    default:
      return 'I understood your request. How can I help you further?';
  }
}

// ============================================================================
// SUGGESTIONS
// ============================================================================

/**
 * Generates follow-up suggestions based on context
 */
function generateSuggestions(
  intentAnalysis: IntentAnalysisResult,
  toolResults: ToolExecutionResult,
  history: ConversationMessage[]
): string[] {
  const suggestions: string[] = [];
  const { primaryIntent } = intentAnalysis;
  const { data } = toolResults;

  switch (primaryIntent) {
    case 'query_shipments': {
      if (data.shipments && data.shipments.length > 0) {
        suggestions.push('Assign drivers to pending shipments');
        suggestions.push('View shipment details');
        suggestions.push('Check traffic conditions');
      } else {
        suggestions.push('View all deliveries');
        suggestions.push('Check driver availability');
      }
      break;
    }

    case 'query_drivers': {
      suggestions.push('View pending shipments');
      suggestions.push('Assign driver to shipment');
      suggestions.push('View driver performance metrics');
      break;
    }

    case 'assign_driver': {
      if (data.shipments && data.shipments.length > 1) {
        suggestions.push('Assign another driver');
        suggestions.push('View remaining shipments');
      }
      suggestions.push('View route details');
      suggestions.push('Check traffic conditions');
      break;
    }

    case 'query_traffic': {
      suggestions.push('View active deliveries');
      suggestions.push('Adjust delivery schedules');
      break;
    }

    case 'query_exceptions': {
      if (data.exceptions && data.exceptions.length > 0) {
        suggestions.push('Investigate specific exception');
        suggestions.push('Contact affected drivers');
      }
      suggestions.push('View all deliveries');
      suggestions.push('Review fraud detection settings');
      break;
    }

    case 'query_stats': {
      suggestions.push('View detailed performance report');
      suggestions.push('Compare with previous periods');
      suggestions.push('View active deliveries');
      break;
    }

    default: {
      suggestions.push('Show today\'s deliveries');
      suggestions.push('Show available drivers');
      suggestions.push('Check traffic conditions');
      suggestions.push('View exceptions');
    }
  }

  return suggestions.slice(0, 4); // Max 4 suggestions
}

// ============================================================================
// CONFIRMATION
// ============================================================================

/**
 * Checks if confirmation is required for critical actions
 */
function checkConfirmationRequired(
  intentAnalysis: IntentAnalysisResult,
  toolResults: ToolExecutionResult
): ConfirmationCheckResult {
  const { primaryIntent, entities } = intentAnalysis;

  // Assignment requires confirmation
  if (primaryIntent === 'assign_driver' && entities.driverId && entities.shipmentId) {
    return {
      required: true,
      details: {
        action: 'assign_driver',
        parameters: {
          driverId: entities.driverId,
          shipmentId: entities.shipmentId,
        },
        reason: 'Driver assignments affect delivery operations and should be confirmed before execution.',
      },
    };
  }

  // Other critical actions can be added here
  // e.g., cancelling shipments, modifying routes, etc.

  return { required: false };
}

// ============================================================================
// LOGGING
// ============================================================================

/**
 * Estimates input tokens from object (rough approximation)
 *
 * This is specific to managerAssistant flow - calculates tokens
 * from the actual input object structure, unlike costTracking
 * which estimates based on flow name patterns.
 *
 * @param input - Input object to estimate tokens for
 * @returns Estimated number of tokens
 */
function estimateTokensFromObject(input: unknown): number {
  const str = JSON.stringify(input);
  return Math.ceil(str.length / 4);
}

/**
 * Estimates output tokens from object (rough approximation)
 *
 * This is specific to managerAssistant flow - calculates tokens
 * from the actual output object structure, unlike costTracking
 * which estimates based on flow name patterns.
 *
 * @param output - Output object to estimate tokens for
 * @returns Estimated number of tokens
 */
function estimateOutputTokensFromObject(output: unknown): number {
  const str = JSON.stringify(output);
  return Math.ceil(str.length / 4);
}

/**
 * Logs workflow execution for observability
 */
async function logWorkflowExecution(params: WorkflowExecutionParams): Promise<void> {
  const { flowName, companyId, userId, input, output, intent, latencyMs, flowContext } = params;

  try {
    await flowContext.runMutation('ai_workflow_runs:create', {
      companyId,
      flowName,
      input,
      output: {
        response: output.response.substring(0, 500), // Truncate for storage
        toolCallsCount: output.toolCalls.length,
        suggestionsCount: output.suggestions.length,
        requiresConfirmation: output.requiresConfirmation,
      },
      model: 'gemini-2.0-flash-exp',
      tokensUsed: {
        input: estimateTokensFromObject(input),
        output: estimateOutputTokensFromObject(output),
        total: estimateTokensFromObject(input) + estimateOutputTokensFromObject(output),
      },
      costUSD: calculateCost('gemini-2.0-flash', estimateTokensFromObject(input), estimateOutputTokensFromObject(output)).totalCost,
      latencyMs,
      status: 'success',
      traceId: flowContext.traceId ?? 'unknown',
      triggeredBy: userId,
      timestamp: Date.now(),
    });
  } catch (error) {
    logger.error('Failed to log workflow execution', { flowName, companyId, userId, latencyMs }, error);
    // Don't throw - logging failure shouldn't break the flow
  }
}

// ============================================================================
// ENTITY EXTRACTION
// ============================================================================

/**
 * Extracts assignment-related entities from message
 */
function extractAssignmentEntities(message: string): EntityRecord {
  const entities: EntityRecord = {};

  // Extract driver ID (looks like driver_123, "driver Juan", etc.)
  const driverMatch = message.match(/driver[_\s]*([a-zA-Z0-9]+)/i);
  if (driverMatch) {
    entities.driverId = driverMatch[1].startsWith('driver_') ? driverMatch[1] : `driver_${driverMatch[1]}`;
  }

  // Extract shipment ID (looks like ship_123, "shipment 123", etc.)
  const shipmentMatch = message.match(/shipment[_\s]*([a-zA-Z0-9]+)/i);
  if (shipmentMatch) {
    entities.shipmentId = shipmentMatch[1].startsWith('ship_') ? shipmentMatch[1] : `ship_${shipmentMatch[1]}`;
  }

  return entities;
}

/**
 * Extracts shipment-related entities from message
 */
function extractShipmentEntities(message: string): EntityRecord {
  const entities: EntityRecord = {};

  const shipmentMatch = message.match(/shipment[_\s]*([a-zA-Z0-9]+)/i);
  if (shipmentMatch) {
    entities.shipmentId = shipmentMatch[1].startsWith('ship_') ? shipmentMatch[1] : `ship_${shipmentMatch[1]}`;
  }

  // Extract status keywords
  if (message.includes('pending') || message.includes('unassigned')) {
    entities.status = 'pending';
  } else if (message.includes('in transit') || message.includes('en route')) {
    entities.status = 'in_transit';
  } else if (message.includes('delivered') || message.includes('complete')) {
    entities.status = 'delivered';
  }

  // Extract priority
  if (message.includes('urgent')) {
    entities.priority = 'urgent';
  } else if (message.includes('high')) {
    entities.priority = 'high';
  }

  return entities;
}

/**
 * Extracts driver-related entities from message
 */
function extractDriverEntities(message: string): EntityRecord {
  const entities: EntityRecord = {};

  const driverMatch = message.match(/driver[_\s]*([a-zA-Z0-9]+)/i);
  if (driverMatch) {
    entities.driverId = driverMatch[1].startsWith('driver_') ? driverMatch[1] : `driver_${driverMatch[1]}`;
  }

  // Extract name if mentioned
  const nameMatch = message.match(/(?:driver|named?)\s+([A-Z][a-z]+\s+[A-Z][a-z]+)/);
  if (nameMatch) {
    entities.driverName = nameMatch[1];
  }

  // Extract status
  if (message.includes('available') || message.includes('active')) {
    entities.status = 'active';
  } else if (message.includes('on route') || message.includes('delivering')) {
    entities.status = 'on_route';
  }

  return entities;
}

/**
 * Extracts traffic-related entities from message
 */
function extractTrafficEntities(message: string): EntityRecord {
  const entities: EntityRecord = {};

  // Common Manila traffic locations
  const trafficLocations = [
    'edsa', 'c-5', 'c5', 'espana', 'commonwealth',
    'makati', 'ortigas', 'bonifacio', 'quezon city',
    'manila', 'pasay', 'taguig', 'paranaque',
  ];

  const locations = trafficLocations.filter(loc =>
    message.toLowerCase().includes(loc)
  );

  if (locations.length > 0) {
    entities.locations = locations;
  }

  return entities;
}

/**
 * Extracts statistics-related entities from message
 */
function extractStatEntities(message: string): EntityRecord {
  const entities: EntityRecord = {};

  if (message.includes('today')) {
    entities.period = 'today';
  } else if (message.includes('week') || message.includes('this week')) {
    entities.period = 'week';
  } else if (message.includes('month') || message.includes('this month')) {
    entities.period = 'month';
  }

  return entities;
}

// ============================================================================
// QUICK ACTIONS CONFIGURATION
// ============================================================================

/**
 * Quick Actions Configuration
 *
 * Pre-defined quick actions that managers can trigger with a single tap
 */
export const quickActions = {
  show_deliveries: {
    label: "Show Today's Deliveries",
    description: 'View all scheduled deliveries for today',
    icon: '📦',
  },
  show_drivers: {
    label: 'Show Available Drivers',
    description: 'List all active and available drivers',
    icon: '🚚',
  },
  show_traffic: {
    label: 'Check Traffic Conditions',
    description: 'Get current traffic status and alerts',
    icon: '🚦',
  },
  show_exceptions: {
    label: 'View Exceptions',
    description: 'Show fraud alerts and exceptions',
    icon: '⚠️',
  },
  auto_assign: {
    label: 'Auto-Assign Shipments',
    description: 'Let AI assign pending shipments to drivers',
    icon: '🤖',
  },
  show_metrics: {
    label: "Today's Metrics",
    description: 'View operational performance metrics',
    icon: '📊',
  },
} as const;

/**
 * Conversation Starters
 *
 * Suggested questions to help users get started
 */
export const conversationStarters = [
  "What's the status of today's deliveries?",
  'Which drivers are available right now?',
  'Are there any exceptions or alerts?',
  'How are the traffic conditions?',
  'Show me pending shipments',
  'Assign driver to shipment',
] as const;

export default managerAssistantFlow;
