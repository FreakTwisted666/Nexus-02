/**
 * NEXUS Fleet Management Platform
 *
 * Shipment Form AI Flows
 *
 * AI-powered flows for the shipment creation form:
 * - magicFillFlow: Extract shipment data from raw text (emails, messages)
 * - shipmentSummaryFlow: Generate concise summaries from form data
 *
 * @module ai/flows/shipmentForm
 */

import { z } from 'zod';
import { ai } from '../genkit.config.js';
import { createLogger } from '../lib/utils.js';

// Create logger for this flow
const logger = createLogger({ context: 'shipmentFormFlows' });

// ============================================================================
// TYPE DEFINITIONS AND SCHEMAS
// ============================================================================

/**
 * Parsed coordinates
 */
export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Package dimensions
 */
export interface PackageDimensions {
  length: number;
  width: number;
  height: number;
}

/**
 * Magic Fill flow input schema
 */
export const MagicFillInputSchema = z.object({
  /** Raw text to extract shipment data from */
  rawText: z.string().describe('Raw text from customer email, message, or notes'),

  /** Company ID for multi-tenancy */
  companyId: z.string().optional().describe('Company ID for scoping'),
});

/**
 * Magic Fill flow output schema
 */
export const MagicFillOutputSchema = z.object({
  /** Extracted customer name */
  customerName: z.string().optional().describe('Customer name extracted from text'),

  /** Extracted customer phone */
  customerPhone: z.string().optional().describe('Customer phone number'),

  /** Extracted pickup address */
  pickupAddress: z.string().optional().describe('Pickup address'),

  /** Extracted pickup coordinates */
  pickupCoordinates: z.string().optional().describe('Pickup coordinates in "lat, lng" format'),

  /** Extracted delivery address */
  deliveryAddress: z.string().optional().describe('Delivery address'),

  /** Extracted delivery coordinates */
  deliveryCoordinates: z.string().optional().describe('Delivery coordinates in "lat, lng" format'),

  /** Extracted package weight */
  packageWeight: z.string().optional().describe('Package weight in kg'),

  /** Extracted package dimensions */
  packageDimensions: z
    .object({
      length: z.string().optional(),
      width: z.string().optional(),
      height: z.string().optional(),
    })
    .optional()
    .describe('Package dimensions in cm'),

  /** Extracted package description */
  packageDescription: z.string().optional().describe('Package description'),

  /** Extracted package category */
  packageCategory: z.string().optional().describe('Package category'),

  /** Extracted declared value */
  packageValue: z.string().optional().describe('Declared value in PHP'),

  /** Extracted priority */
  selectedPriority: z.enum(['normal', 'high', 'urgent']).optional().describe('Shipment priority'),

  /** Extracted special instructions */
  specialInstructions: z.string().optional().describe('Special delivery instructions'),

  /** Extracted notes */
  notes: z.string().optional().describe('Additional notes'),

  /** Fields that were found/extracted */
  fieldsFound: z.array(z.string()).describe('List of field names that were successfully extracted'),

  /** Confidence score for extraction */
  confidence: z.number().describe('Confidence score 0-1'),

  /** Missing required fields */
  missingFields: z.array(z.string()).describe('Required fields that could not be extracted'),
});

/**
 * Shipment Summary flow input schema
 */
export const ShipmentSummaryInputSchema = z.object({
  /** Customer name */
  customerName: z.string().describe('Customer name'),

  /** Pickup address */
  pickupAddress: z.string().describe('Pickup address'),

  /** Delivery address */
  deliveryAddress: z.string().describe('Delivery address'),

  /** Package description */
  packageDescription: z.string().describe('Package description'),

  /** Package weight */
  packageWeight: z.string().describe('Package weight'),

  /** Priority level */
  priority: z.string().describe('Priority level'),

  /** Special instructions */
  specialInstructions: z.string().optional().describe('Special delivery instructions'),
});

/**
 * Shipment Summary flow output schema
 */
export const ShipmentSummaryOutputSchema = z.object({
  /** Generated summary */
  summary: z.string().describe('Concise shipment summary'),

  /** Key highlights */
  highlights: z.array(z.string()).describe('Key points from the shipment'),
});

// ============================================================================
// FLOW DEFINITIONS
// ============================================================================

/**
 * Magic Fill Flow
 *
 * Extracts shipment information from unstructured text.
 * Useful for quickly populating the form from customer emails or messages.
 *
 * Features:
 * - Extracts customer info (name, phone)
 * - Extracts addresses and coordinates
 * - Extracts package details (weight, dimensions, description)
 * - Detects priority level from context
 * - Returns confidence score and missing fields
 *
 * @example
 * ```typescript
 * const result = await magicFillFlow({
 *   rawText: `Hi, I'm Juan Dela Cruz. I need to ship a laptop from
 *   123 Market Street, Manila (14.5995, 120.9842) to
 *   456 Avenue A, Quezon City (14.6760, 121.0437).
 *   Weight is 2kg and it's fragile.`
 * });
 * ```
 */
export const magicFillFlow = ai.defineFlow(
  {
    name: 'magicFillFlow',
    inputSchema: MagicFillInputSchema,
    outputSchema: MagicFillOutputSchema,
  },
  async (input) => {
    const startTime = Date.now();
    logger.info('Magic Fill Flow started', { textLength: input.rawText.length });

    try {
      const response = await ai.generate({
        model: ai.model('gemini-2.0-flash-exp'),
        prompt: `You are a shipment data extraction assistant for a logistics company in the Philippines.
Extract shipment information from the following text and return it as a JSON object.

IMPORTANT RULES:
1. Phone numbers: Extract and format as +63 XXX XXX XXXX (Philippine format)
2. Coordinates: Should be in "lat, lng" decimal format (e.g., "14.5995, 120.9842")
3. Addresses: Extract complete addresses including street, city, and province if available
4. Package category: Choose from: Documents, Electronics, Fragile Items, Food & Perishables, Furniture, Clothing, Automotive Parts, Medical Supplies, Other
5. Priority: Detect from context words like "urgent", "rush", "asap" = urgent; "express", "priority" = high; otherwise = normal
6. Dimensions: Should be in cm (centimeters)
7. Weight: Should be in kg (kilograms)
8. Value: Should be in PHP (Philippine Pesos) - detect currency symbols or context

Return ONLY a valid JSON object with this exact structure:
{
  "customerName": "extracted name or empty string",
  "customerPhone": "extracted phone or empty string",
  "pickupAddress": "extracted pickup address or empty string",
  "pickupCoordinates": "lat, lng format or empty string",
  "deliveryAddress": "extracted delivery address or empty string",
  "deliveryCoordinates": "lat, lng format or empty string",
  "packageWeight": "weight as string (number only) or empty string",
  "packageDimensions": {
    "length": "length as string or empty string",
    "width": "width as string or empty string",
    "height": "height as string or empty string"
  },
  "packageDescription": "description or empty string",
  "packageCategory": "one of the categories or empty string",
  "packageValue": "value as string (number only) or empty string",
  "selectedPriority": "normal" | "high" | "urgent",
  "specialInstructions": "instructions or empty string",
  "notes": "additional notes or empty string"
}

If a field cannot be found, return an empty string for that field.
For dimensions, if only one or two values are found, set the missing ones to empty strings.

TEXT TO EXTRACT FROM:
${input.rawText}`,
        config: {
          temperature: 0.2,
          maxOutputTokens: 1024,
        },
      });

      // Parse the response
      let parsedData: any;
      try {
        // Extract JSON from response (handle markdown code blocks if present)
        let jsonText = response.text.trim();
        if (jsonText.startsWith('```')) {
          jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        }
        parsedData = JSON.parse(jsonText);
      } catch (parseError) {
        logger.error('Failed to parse AI response as JSON', { error: parseError });
        throw new Error('Failed to extract shipment data from text. Please try again.');
      }

      // Determine which fields were found
      const fieldsFound: string[] = [];
      const missingFields: string[] = [];

      const requiredFields = [
        'customerName',
        'customerPhone',
        'pickupAddress',
        'pickupCoordinates',
        'deliveryAddress',
        'deliveryCoordinates',
        'packageWeight',
        'packageDescription',
      ];

      for (const field of requiredFields) {
        const value = parsedData[field];
        if (value && typeof value === 'string' && value.trim().length > 0) {
          fieldsFound.push(field);
        } else {
          missingFields.push(field);
        }
      }

      // Check for optional fields
      const optionalFields = ['packageCategory', 'packageValue', 'specialInstructions', 'notes', 'selectedPriority'];
      for (const field of optionalFields) {
        const value = parsedData[field];
        if (value && typeof value === 'string' && value.trim().length > 0) {
          fieldsFound.push(field);
        }
      }

      // Check dimensions
      if (parsedData.packageDimensions) {
        const dims = parsedData.packageDimensions;
        if (dims.length || dims.width || dims.height) {
          fieldsFound.push('packageDimensions');
        }
      }

      // Calculate confidence based on required fields found
      const confidence = fieldsFound.length > 0
        ? fieldsFound.filter((f) => requiredFields.includes(f)).length / requiredFields.length
        : 0;

      const latencyMs = Date.now() - startTime;
      logger.info('Magic Fill Flow completed', {
        fieldsFound: fieldsFound.length,
        confidence,
        latencyMs,
      });

      return {
        customerName: parsedData.customerName || '',
        customerPhone: parsedData.customerPhone || '',
        pickupAddress: parsedData.pickupAddress || '',
        pickupCoordinates: parsedData.pickupCoordinates || '',
        deliveryAddress: parsedData.deliveryAddress || '',
        deliveryCoordinates: parsedData.deliveryCoordinates || '',
        packageWeight: parsedData.packageWeight || '',
        packageDimensions: parsedData.packageDimensions || {
          length: '',
          width: '',
          height: '',
        },
        packageDescription: parsedData.packageDescription || '',
        packageCategory: parsedData.packageCategory || '',
        packageValue: parsedData.packageValue || '',
        selectedPriority: parsedData.selectedPriority || 'normal',
        specialInstructions: parsedData.specialInstructions || '',
        notes: parsedData.notes || '',
        fieldsFound,
        confidence,
        missingFields,
      };
    } catch (error) {
      logger.error('Magic Fill Flow failed', { error });
      throw error;
    }
  }
);

/**
 * Magic Fill Flow Metadata
 *
 * Exported metadata for UI integration
 */
export const magicFillFlowMetadata = {
  name: 'magicFillFlow',
  description: 'Extract shipment data from unstructured text',
  inputSchema: MagicFillInputSchema,
  outputSchema: MagicFillOutputSchema,
  category: 'shipment-form' as const,
  keywords: ['extract', 'parse', 'auto-fill', 'email', 'magic'] as const,
};

// ============================================================================
// SHIPMENT SUMMARY FLOW
// ============================================================================

/**
 * Shipment Summary Flow
 *
 * Generates a concise summary from shipment form data.
 * Useful for quick reference and internal documentation.
 *
 * @example
 * ```typescript
 * const result = await shipmentSummaryFlow({
 *   customerName: 'Juan Dela Cruz',
 *   pickupAddress: '123 Market Street, Manila',
 *   deliveryAddress: '456 Avenue A, Quezon City',
 *   packageDescription: 'Electronics - Laptop',
 *   packageWeight: '2.5',
 *   priority: 'high',
 *   specialInstructions: 'Call 30 minutes before delivery'
 * });
 * ```
 */
export const shipmentSummaryFlow = ai.defineFlow(
  {
    name: 'shipmentSummaryFlow',
    inputSchema: ShipmentSummaryInputSchema,
    outputSchema: ShipmentSummaryOutputSchema,
  },
  async (input) => {
    const startTime = Date.now();
    logger.info('Shipment Summary Flow started', { customerName: input.customerName });

    try {
      const response = await ai.generate({
        model: ai.model('gemini-2.0-flash-exp'),
        prompt: `Generate a concise shipment summary for internal use.

CUSTOMER: ${input.customerName}
FROM: ${input.pickupAddress}
TO: ${input.deliveryAddress}
PACKAGE: ${input.packageDescription} (${input.packageWeight} kg)
PRIORITY: ${input.priority}
SPECIAL INSTRUCTIONS: ${input.specialInstructions || 'None'}

Create:
1. A one-sentence summary (max 30 words)
2. 3-5 bullet points highlighting key information

Return as JSON:
{
  "summary": "one sentence summary",
  "highlights": ["bullet point 1", "bullet point 2", ...]
}`,
        config: {
          temperature: 0.5,
          maxOutputTokens: 500,
        },
      });

      // Parse the response
      let parsedData: any;
      try {
        let jsonText = response.text.trim();
        if (jsonText.startsWith('```')) {
          jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        }
        parsedData = JSON.parse(jsonText);
      } catch (parseError) {
        logger.error('Failed to parse AI response as JSON', { error: parseError });
        // Fallback to simple format
        return {
          summary: `${input.packageDescription} from ${input.pickupAddress} to ${input.deliveryAddress} for ${input.customerName}.`,
          highlights: [
            `Customer: ${input.customerName}`,
            `Route: ${input.pickupAddress} → ${input.deliveryAddress}`,
            `Priority: ${input.priority}`,
            input.specialInstructions && `Notes: ${input.specialInstructions}`,
          ].filter(Boolean) as string[],
        };
      }

      const latencyMs = Date.now() - startTime;
      logger.info('Shipment Summary Flow completed', { latencyMs });

      return {
        summary: parsedData.summary || '',
        highlights: parsedData.highlights || [],
      };
    } catch (error) {
      logger.error('Shipment Summary Flow failed', { error });
      throw error;
    }
  }
);

/**
 * Shipment Summary Flow Metadata
 *
 * Exported metadata for UI integration
 */
export const shipmentSummaryFlowMetadata = {
  name: 'shipmentSummaryFlow',
  description: 'Generate a concise summary from shipment data',
  inputSchema: ShipmentSummaryInputSchema,
  outputSchema: ShipmentSummaryOutputSchema,
  category: 'shipment-form' as const,
  keywords: ['summary', 'generate', 'describe'] as const,
};

// ============================================================================
// EXPORTS
// ============================================================================

export type MagicFillInput = z.infer<typeof MagicFillInputSchema>;
export type MagicFillOutput = z.infer<typeof MagicFillOutputSchema>;
export type ShipmentSummaryInput = z.infer<typeof ShipmentSummaryInputSchema>;
export type ShipmentSummaryOutput = z.infer<typeof ShipmentSummaryOutputSchema>;

export default {
  magicFillFlow,
  magicFillFlowMetadata,
  shipmentSummaryFlow,
  shipmentSummaryFlowMetadata,
};
