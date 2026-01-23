/**
 * NEXUS Fleet Management Platform
 *
 * AI Actions - Shipment Form Integration
 *
 * Convex actions that expose Genkit AI flows to the mobile app.
 * These actions serve as a bridge between the mobile client and the
 * Genkit backend, handling authentication, validation, and cost tracking.
 *
 * @module convex/ai/actions
 */

import { action } from '../_generated/server';
import { v } from 'convex/values';
import { magicFillFlow, shipmentSummaryFlow } from '../../ai/flows/shipmentForm';

// ============================================================================
// TYPES
// ============================================================================

/**
 * Priority levels for shipments
 */
export type ShipmentPriority = 'normal' | 'high' | 'urgent';

/**
 * Package dimensions
 */
export interface PackageDimensions {
  length?: string;
  width?: string;
  height?: string;
}

/**
 * Magic Fill result - extracted shipment data
 */
export interface MagicFillResult {
  customerName: string;
  customerPhone: string;
  pickupAddress: string;
  pickupCoordinates: string;
  deliveryAddress: string;
  deliveryCoordinates: string;
  packageWeight: string;
  packageDimensions: PackageDimensions;
  packageDescription: string;
  packageCategory: string;
  packageValue: string;
  selectedPriority: ShipmentPriority;
  specialInstructions: string;
  notes: string;
  fieldsFound: string[];
  confidence: number;
  missingFields: string[];
}

/**
 * Shipment Summary result
 */
export interface ShipmentSummaryResult {
  summary: string;
  highlights: string[];
}

// ============================================================================
// ACTIONS
// ============================================================================

/**
 * shipmentMagicFill Action
 *
 * Extracts shipment information from unstructured text (emails, messages, notes).
 * Calls the Genkit magicFillFlow and logs execution for cost tracking.
 *
 * @param rawText - Raw text to extract shipment data from
 * @param companyId - Optional company ID for multi-tenancy
 * @returns Extracted shipment data with confidence score
 *
 * @example
 * ```typescript
 * const result = await ctx.runAction("ai.shipmentMagicFill", {
 *   rawText: "Hi, I'm Juan. I need to ship a laptop from Manila to QC.",
 *   companyId: user.companyId,
 * });
 * ```
 */
export const shipmentMagicFill = action({
  args: {
    rawText: v.string(),
    companyId: v.optional(v.id('companies')),
  },
  returns: v.object({
    customerName: v.string(),
    customerPhone: v.string(),
    pickupAddress: v.string(),
    pickupCoordinates: v.string(),
    deliveryAddress: v.string(),
    deliveryCoordinates: v.string(),
    packageWeight: v.string(),
    packageDimensions: v.optional(
      v.object({
        length: v.optional(v.string()),
        width: v.optional(v.string()),
        height: v.optional(v.string()),
      })
    ),
    packageDescription: v.string(),
    packageCategory: v.string(),
    packageValue: v.string(),
    selectedPriority: v.optional(v.union(v.literal('normal'), v.literal('high'), v.literal('urgent'))),
    specialInstructions: v.string(),
    notes: v.string(),
    fieldsFound: v.array(v.string()),
    confidence: v.number(),
    missingFields: v.array(v.string()),
  }),
  handler: async (ctx, args) => {
    const startTime = Date.now();

    // Validate input
    const trimmed = args.rawText.trim();
    if (!trimmed) {
      throw new Error('Raw text cannot be empty');
    }
    if (trimmed.length < 10) {
      throw new Error('Text too short - need at least 10 characters');
    }

    try {
      // Call Genkit flow
      const result = await magicFillFlow({
        rawText: trimmed,
        companyId: args.companyId?.toString() ?? 'unknown',
      });

      // Log to ai_workflow_runs via cost_tracking
      await ctx.runMutation('cost_tracking:createWorkflowRun', {
        companyId: args.companyId ?? ('comp_system' as any),
        flowName: 'magicFillFlow',
        input: { rawText: trimmed, companyId: args.companyId?.toString() ?? 'unknown' },
        output: result as any,
        model: 'gemini-2.0-flash-exp',
        tokensUsed: { input: 0, output: 0, total: 0 },
        costUSD: 0,
        latencyMs: Date.now() - startTime,
        status: 'success',
        traceId: `magic-${Date.now()}`,
        triggeredBy: 'mobile-app',
      });

      return {
        customerName: result.customerName ?? '',
        customerPhone: result.customerPhone ?? '',
        pickupAddress: result.pickupAddress ?? '',
        pickupCoordinates: result.pickupCoordinates ?? '',
        deliveryAddress: result.deliveryAddress ?? '',
        deliveryCoordinates: result.deliveryCoordinates ?? '',
        packageWeight: result.packageWeight ?? '',
        packageDimensions: result.packageDimensions,
        packageDescription: result.packageDescription ?? '',
        packageCategory: result.packageCategory ?? '',
        packageValue: result.packageValue ?? '',
        selectedPriority: result.selectedPriority,
        specialInstructions: result.specialInstructions ?? '',
        notes: result.notes ?? '',
        fieldsFound: result.fieldsFound,
        confidence: result.confidence,
        missingFields: result.missingFields,
      };
    } catch (error) {
      // Log error
      await ctx.runMutation('cost_tracking:createWorkflowRun', {
        companyId: args.companyId ?? ('comp_system' as any),
        flowName: 'magicFillFlow',
        input: { rawText: trimmed },
        output: {} as any,
        model: 'gemini-2.0-flash-exp',
        tokensUsed: { input: 0, output: 0, total: 0 },
        costUSD: 0,
        latencyMs: Date.now() - startTime,
        status: 'error',
        errorMessage: error instanceof Error ? error.message : String(error),
        traceId: `magic-${Date.now()}`,
        triggeredBy: 'mobile-app',
      });
      throw error;
    }
  },
});

/**
 * generateShipmentSummary Action
 *
 * Generates a concise summary from shipment form data.
 * Calls the Genkit shipmentSummaryFlow and logs execution for cost tracking.
 *
 * @param customerName - Customer name
 * @param pickupAddress - Pickup location
 * @param deliveryAddress - Delivery location
 * @param packageDescription - Package description
 * @param packageWeight - Package weight in kg
 * @param priority - Priority level (normal/high/urgent)
 * @param specialInstructions - Optional delivery instructions
 * @returns Generated summary with highlights
 *
 * @example
 * ```typescript
 * const result = await ctx.runAction("ai.generateShipmentSummary", {
 *   customerName: "Juan Dela Cruz",
 *   pickupAddress: "123 Market St, Manila",
 *   deliveryAddress: "456 Ave A, QC",
 *   packageDescription: "Laptop",
 *   packageWeight: "2.5",
 *   priority: "high",
 * });
 * ```
 */
export const generateShipmentSummary = action({
  args: {
    customerName: v.string(),
    pickupAddress: v.string(),
    deliveryAddress: v.string(),
    packageDescription: v.string(),
    packageWeight: v.string(),
    priority: v.string(),
    specialInstructions: v.optional(v.string()),
  },
  returns: v.object({
    summary: v.string(),
    highlights: v.array(v.string()),
  }),
  handler: async (ctx, args) => {
    const startTime = Date.now();

    // Validate required fields
    const requiredFields = [
      'customerName',
      'pickupAddress',
      'deliveryAddress',
      'packageDescription',
      'packageWeight',
      'priority',
    ] as const;

    for (const field of requiredFields) {
      const value = args[field];
      if (!value || (typeof value === 'string' && value.trim().length === 0)) {
        throw new Error(`${field} is required`);
      }
    }

    try {
      // Call Genkit flow
      const result = await shipmentSummaryFlow({
        customerName: args.customerName,
        pickupAddress: args.pickupAddress,
        deliveryAddress: args.deliveryAddress,
        packageDescription: args.packageDescription,
        packageWeight: args.packageWeight,
        priority: args.priority,
        specialInstructions: args.specialInstructions ?? '',
      });

      // Log to ai_workflow_runs via cost_tracking
      await ctx.runMutation('cost_tracking:createWorkflowRun', {
        companyId: 'comp_system' as any,
        flowName: 'shipmentSummaryFlow',
        input: args,
        output: result as any,
        model: 'gemini-2.0-flash-exp',
        tokensUsed: { input: 0, output: 0, total: 0 },
        costUSD: 0,
        latencyMs: Date.now() - startTime,
        status: 'success',
        traceId: `summary-${Date.now()}`,
        triggeredBy: 'mobile-app',
      });

      return result;
    } catch (error) {
      await ctx.runMutation('cost_tracking:createWorkflowRun', {
        companyId: 'comp_system' as any,
        flowName: 'shipmentSummaryFlow',
        input: args,
        output: {} as any,
        model: 'gemini-2.0-flash-exp',
        tokensUsed: { input: 0, output: 0, total: 0 },
        costUSD: 0,
        latencyMs: Date.now() - startTime,
        status: 'error',
        errorMessage: error instanceof Error ? error.message : String(error),
        traceId: `summary-${Date.now()}`,
        triggeredBy: 'mobile-app',
      });
      throw error;
    }
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  shipmentMagicFill,
  generateShipmentSummary,
};
