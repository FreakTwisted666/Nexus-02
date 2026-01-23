/**
 * NEXUS Fleet Management Platform
 *
 * AI Service - Mobile App
 *
 * Provides AI-powered features for the mobile app:
 * - Magic Fill: Extract shipment data from raw text
 * - Shipment Summary: Generate concise summaries
 *
 * These features use Genkit AI flows running on the Convex backend.
 *
 * @module apps/nexus/src/services/ai
 */

import { useConvexClient } from "convex/react";
import { api } from "convex/_generated/api";

// ============================================================================
// TYPES
// ============================================================================

/**
 * Coordinates interface
 */
export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Package dimensions interface
 */
export interface PackageDimensions {
  length: string;
  width: string;
  height: string;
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
  selectedPriority: 'normal' | 'high' | 'urgent';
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

/**
 * Magic Fill options
 */
export interface MagicFillOptions {
  /** Show loading indicator */
  showLoading?: boolean;
  /** Timeout in milliseconds */
  timeout?: number;
}

/**
 * Error types
 */
export class AIServiceError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
    this.name = 'AIServiceError';
  }
}

// ============================================================================
// MAGIC FILL - Extract shipment data from raw text
// ============================================================================

/**
 * Extracts shipment information from unstructured text.
 *
 * This function uses the Convex action which calls the Genkit magicFillFlow
 * to parse customer emails, messages, or notes and extract structured data.
 *
 * @param convex - Convex client instance
 * @param rawText - The raw text to extract data from
 * @param options - Optional configuration
 * @returns Extracted shipment data
 *
 * @example
 * ```tsx
 * const convex = useConvexClient();
 * const result = await magicFill(
 *   convex,
 *   `Hi, I'm Juan Dela Cruz. I need to ship a laptop from
 *    123 Market Street, Manila to 456 Avenue A, Quezon City.`
 * );
 *
 * console.log(result.customerName); // "Juan Dela Cruz"
 * console.log(result.pickupAddress); // "123 Market Street, Manila"
 * ```
 */
export const magicFill = async (
  convex: ReturnType<typeof useConvexClient>,
  rawText: string,
  options: MagicFillOptions = {}
): Promise<MagicFillResult> => {
  const { timeout = 30000 } = options;

  if (!rawText || rawText.trim().length === 0) {
    throw new AIServiceError('Text is required for magic fill', 'EMPTY_TEXT');
  }

  if (rawText.length < 10) {
    throw new AIServiceError('Text is too short to extract meaningful data', 'TEXT_TOO_SHORT');
  }

  try {
    // Call the Convex action which runs the Genkit flow
    const result = await convex.action(
      api.ai.shipmentMagicFill,
      { rawText }
    );

    return {
      customerName: result.customerName,
      customerPhone: result.customerPhone,
      pickupAddress: result.pickupAddress,
      pickupCoordinates: result.pickupCoordinates,
      deliveryAddress: result.deliveryAddress,
      deliveryCoordinates: result.deliveryCoordinates,
      packageWeight: result.packageWeight,
      packageDimensions: result.packageDimensions ?? {
        length: '',
        width: '',
        height: '',
      },
      packageDescription: result.packageDescription,
      packageCategory: result.packageCategory,
      packageValue: result.packageValue,
      selectedPriority: result.selectedPriority ?? 'normal',
      specialInstructions: result.specialInstructions,
      notes: result.notes,
      fieldsFound: result.fieldsFound,
      confidence: result.confidence,
      missingFields: result.missingFields,
    };
  } catch (error) {
    console.error('Magic Fill Error:', error);
    throw new AIServiceError(
      error instanceof Error ? error.message : 'Failed to extract shipment data',
      'MAGIC_FILL_FAILED'
    );
  }
};

// ============================================================================
// SHIPMENT SUMMARY - Generate concise summaries
// ============================================================================

/**
 * Generates a concise summary from shipment form data.
 *
 * This function uses the Convex action which calls the Genkit shipmentSummaryFlow
 * to create a brief summary for internal reference.
 *
 * @param convex - Convex client instance
 * @param shipmentData - The shipment data to summarize
 * @returns Generated summary with highlights
 *
 * @example
 * ```tsx
 * const convex = useConvexClient();
 * const result = await generateShipmentSummary(
 *   convex,
 *   {
 *     customerName: 'Juan Dela Cruz',
 *     pickupAddress: '123 Market Street, Manila',
 *     deliveryAddress: '456 Avenue A, Quezon City',
 *     packageDescription: 'Electronics - Laptop',
 *     packageWeight: '2.5',
 *     priority: 'high',
 *     specialInstructions: 'Call 30 minutes before delivery'
 *   }
 * );
 *
 * console.log(result.summary); // "2.5kg Electronics shipment for Juan..."
 * ```
 */
export const generateShipmentSummary = async (
  convex: ReturnType<typeof useConvexClient>,
  shipmentData: {
    customerName: string;
    pickupAddress: string;
    deliveryAddress: string;
    packageDescription: string;
    packageWeight: string;
    priority: string;
    specialInstructions?: string;
  }
): Promise<ShipmentSummaryResult> => {
  if (!shipmentData.customerName || !shipmentData.pickupAddress || !shipmentData.deliveryAddress) {
    throw new AIServiceError('Required fields missing for summary generation', 'MISSING_FIELDS');
  }

  try {
    // Call the Convex action which runs the Genkit flow
    const result = await convex.action(
      api.ai.generateShipmentSummary,
      shipmentData
    );

    return {
      summary: result.summary,
      highlights: result.highlights,
    };
  } catch (error) {
    console.error('Shipment Summary Error:', error);
    throw new AIServiceError(
      error instanceof Error ? error.message : 'Failed to generate shipment summary',
      'SUMMARY_FAILED'
    );
  }
};

// ============================================================================
// REACT HOOK - Convenient hook for using AI service
// ============================================================================

/**
 * React hook for AI service operations.
 * Provides access to Convex client and AI functions.
 *
 * @example
 * ```tsx
 * function ShipmentForm() {
 *   const { magicFill, generateShipmentSummary, isLoading } = useAIService();
 *
 *   const handleMagicFill = async () => {
 *     const result = await magicFill(rawText);
 *     // Populate form with result
 *   };
 * }
 * ```
 */
export function useAIService() {
  const convex = useConvexClient();

  return {
    /**
     * Extract shipment data from raw text using AI
     */
    magicFill: (rawText: string, options?: MagicFillOptions) =>
      magicFill(convex, rawText, options),

    /**
     * Generate shipment summary using AI
     */
    generateShipmentSummary: (shipmentData: Parameters<typeof generateShipmentSummary>[1]) =>
      generateShipmentSummary(convex, shipmentData),
  };
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  magicFill,
  generateShipmentSummary,
  useAIService,
};
