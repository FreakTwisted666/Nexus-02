/**
 * NEXUS Fleet Management Platform
 *
 * Test Suite: AI Actions - Shipment Summary
 *
 * Tests for the generateShipmentSummary action which bridges the Genkit shipmentSummaryFlow
 * to the mobile app via Convex actions.
 *
 * TDD Phase: RED - Tests are written before implementation
 *
 * @module convex/ai/__tests__/summaryAction.test
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Id } from '../../_generated/dataModel';
import { mockConvexContext } from '../../__tests__/testHelpers';

// Mock the Genkit flows
vi.mock('../../../ai/flows/shipmentForm', () => ({
  magicFillFlow: vi.fn(),
  shipmentSummaryFlow: vi.fn(),
}));

// Import the mocked functions
import { shipmentSummaryFlow } from '../../../ai/flows/shipmentForm';

// Helper to access handler from Convex action default exports
const h = <T,>(q: { handler: T }): T => q.handler;

// Import the action
import { generateShipmentSummary } from '../actions';

// Alias for testing with handler extraction helper
const generateShipmentSummaryAction = { handler: generateShipmentSummary.handler.bind(generateShipmentSummary) };

// ===== TEST CONTEXT SETUP =====

function createSummaryActionTestContext() {
  const context = mockConvexContext();

  // Setup runMutation for cost_tracking:createWorkflowRun
  context.runMutation.mockResolvedValue('aiwf_test_id' as Id<'ai_workflow_runs'>);

  return context;
}

// ===== TEST SUITES =====

describe('AI Actions - generateShipmentSummary', () => {
  let context: ReturnType<typeof createSummaryActionTestContext>;

  beforeEach(() => {
    context = createSummaryActionTestContext();
    vi.clearAllMocks();
  });

  describe('Input Validation', () => {
    const validInput = {
      customerName: 'Juan Dela Cruz',
      pickupAddress: '123 Market Street, Manila',
      deliveryAddress: '456 Avenue A, Quezon City',
      packageDescription: 'Electronics - Laptop',
      packageWeight: '2.5',
      priority: 'high',
      specialInstructions: 'Call 30 minutes before delivery',
    };

    it('should reject empty customerName', async () => {
      await expect(
        h(generateShipmentSummaryAction)(context as any, {
          ...validInput,
          customerName: '   ',
        })
      ).rejects.toThrow('customerName is required');
    });

    it('should reject empty pickupAddress', async () => {
      await expect(
        h(generateShipmentSummaryAction)(context as any, {
          ...validInput,
          pickupAddress: '',
        })
      ).rejects.toThrow('pickupAddress is required');
    });

    it('should reject empty deliveryAddress', async () => {
      await expect(
        h(generateShipmentSummaryAction)(context as any, {
          ...validInput,
          deliveryAddress: '  ',
        })
      ).rejects.toThrow('deliveryAddress is required');
    });

    it('should reject empty packageDescription', async () => {
      await expect(
        h(generateShipmentSummaryAction)(context as any, {
          ...validInput,
          packageDescription: '',
        })
      ).rejects.toThrow('packageDescription is required');
    });

    it('should reject empty packageWeight', async () => {
      await expect(
        h(generateShipmentSummaryAction)(context as any, {
          ...validInput,
          packageWeight: '',
        })
      ).rejects.toThrow('packageWeight is required');
    });

    it('should reject empty priority', async () => {
      await expect(
        h(generateShipmentSummaryAction)(context as any, {
          ...validInput,
          priority: '',
        })
      ).rejects.toThrow('priority is required');
    });

    it('should accept valid input with optional specialInstructions omitted', async () => {
      const mockResult = {
        summary: '2.5kg Electronics shipment for Juan Dela Cruz from Manila to Quezon City.',
        highlights: [
          'Customer: Juan Dela Cruz',
          'Route: Manila → Quezon City',
          'Priority: High',
          'Call before delivery required',
        ],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      const { specialInstructions, ...inputWithoutInstructions } = validInput;

      await expect(
        h(generateShipmentSummaryAction)(context as any, inputWithoutInstructions)
      ).resolves.toEqual(mockResult);
    });
  });

  describe('Flow Integration', () => {
    it('should call shipmentSummaryFlow with all required fields', async () => {
      const mockResult = {
        summary: 'Test summary for shipment',
        highlights: ['Highlight 1', 'Highlight 2'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      const input = {
        customerName: 'Maria Santos',
        pickupAddress: '789 Commerce St, Pasig',
        deliveryAddress: '123 Market St, Makati',
        packageDescription: 'Documents',
        packageWeight: '1.0',
        priority: 'normal',
        specialInstructions: 'Leave with guard',
      };

      await h(generateShipmentSummaryAction)(context as any, input);

      expect(shipmentSummaryFlow).toHaveBeenCalledWith(input);
    });

    it('should pass empty string for missing optional specialInstructions', async () => {
      const mockResult = {
        summary: 'Test summary',
        highlights: ['Test'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      const input = {
        customerName: 'Test Customer',
        pickupAddress: '123 St, Manila',
        deliveryAddress: '456 Ave, Quezon City',
        packageDescription: 'Package',
        packageWeight: '5',
        priority: 'high',
      };

      await h(generateShipmentSummaryAction)(context as any, input);

      expect(shipmentSummaryFlow).toHaveBeenCalledWith(
        expect.objectContaining({
          specialInstructions: '',
        })
      );
    });
  });

  describe('Output Validation', () => {
    it('should return summary string from flow', async () => {
      const mockResult = {
        summary: '5kg Electronics package for Pedro Reyes from Manila to Makati. High priority delivery requested.',
        highlights: ['Urgent delivery', 'Fragile items'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      const result = await h(generateShipmentSummaryAction)(context as any, {
        customerName: 'Pedro Reyes',
        pickupAddress: '100 Main St, Manila',
        deliveryAddress: '200 Oak Ave, Makati',
        packageDescription: 'Electronics',
        packageWeight: '5',
        priority: 'urgent',
      });

      expect(result.summary).toBe(mockResult.summary);
    });

    it('should return highlights array from flow', async () => {
      const mockResult = {
        summary: 'Summary text',
        highlights: [
          'Customer: Juan Dela Cruz',
          'Route: Market Street → Avenue A',
          'Priority: High',
          'Weight: 2.5kg',
        ],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      const result = await h(generateShipmentSummaryAction)(context as any, {
        customerName: 'Juan Dela Cruz',
        pickupAddress: '123 Market Street, Manila',
        deliveryAddress: '456 Avenue A, Quezon City',
        packageDescription: 'Laptop',
        packageWeight: '2.5',
        priority: 'high',
      });

      expect(result.highlights).toEqual(mockResult.highlights);
    });

    it('should return 3-5 highlights as specified by flow', async () => {
      const mockResult = {
        summary: 'Summary',
        highlights: ['Point 1', 'Point 2', 'Point 3', 'Point 4'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      const result = await h(generateShipmentSummaryAction)(context as any, {
        customerName: 'Test',
        pickupAddress: '123 Test St',
        deliveryAddress: '456 Test Ave',
        packageDescription: 'Test Package',
        packageWeight: '1',
        priority: 'normal',
      });

      expect(result.highlights).toHaveLength(4);
    });
  });

  describe('Summary Length Validation', () => {
    it('should return summary under 30 words', async () => {
      const mockResult = {
        summary: '2.5kg Electronics package for Juan Dela Cruz from Manila to Quezon City with high priority.',
        highlights: ['High priority', 'Electronics'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      const result = await h(generateShipmentSummaryAction)(context as any, {
        customerName: 'Juan Dela Cruz',
        pickupAddress: '123 Market Street, Manila',
        deliveryAddress: '456 Avenue A, Quezon City',
        packageDescription: 'Electronics',
        packageWeight: '2.5',
        priority: 'high',
      });

      const wordCount = result.summary.split(/\s+/).length;
      expect(wordCount).toBeLessThanOrEqual(30);
    });
  });

  describe('Cost Tracking', () => {
    it('should log workflow run to ai_workflow_runs on success', async () => {
      const mockResult = {
        summary: 'Test summary',
        highlights: ['Test highlight'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      const input = {
        customerName: 'Test Customer',
        pickupAddress: '123 Pickup St',
        deliveryAddress: '456 Delivery Ave',
        packageDescription: 'Test Package',
        packageWeight: '1.0',
        priority: 'normal',
      };

      await h(generateShipmentSummaryAction)(context as any, input);

      expect(context.runMutation).toHaveBeenCalledWith(
        'cost_tracking:createWorkflowRun',
        expect.objectContaining({
          flowName: 'shipmentSummaryFlow',
          model: 'gemini-2.0-flash-exp',
          status: 'success',
        })
      );
    });

    it('should include input in workflow run log', async () => {
      const mockResult = {
        summary: 'Summary',
        highlights: ['Highlight'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      const input = {
        customerName: 'Maria Santos',
        pickupAddress: '789 Commerce St, Pasig',
        deliveryAddress: '123 Market St, Makati',
        packageDescription: 'Documents',
        packageWeight: '0.5',
        priority: 'normal',
      };

      await h(generateShipmentSummaryAction)(context as any, input);

      expect(context.runMutation).toHaveBeenCalledWith(
        'cost_tracking:createWorkflowRun',
        expect.objectContaining({
          input: expect.objectContaining({
            customerName: 'Maria Santos',
          }),
        })
      );
    });

    it('should track latency', async () => {
      const mockResult = {
        summary: 'Summary',
        highlights: ['H1'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      await h(generateShipmentSummaryAction)(context as any, {
        customerName: 'Test',
        pickupAddress: '123 St',
        deliveryAddress: '456 Ave',
        packageDescription: 'Package',
        packageWeight: '1',
        priority: 'normal',
      });

      expect(context.runMutation).toHaveBeenCalledWith(
        'cost_tracking:createWorkflowRun',
        expect.objectContaining({
          latencyMs: expect.any(Number),
        })
      );
    });
  });

  describe('Error Handling', () => {
    it('should log error when shipmentSummaryFlow fails', async () => {
      const error = new Error('AI model timeout');
      vi.mocked(shipmentSummaryFlow).mockRejectedValue(error);

      await expect(
        h(generateShipmentSummaryAction)(context as any, {
          customerName: 'Test',
          pickupAddress: '123 St',
          deliveryAddress: '456 Ave',
          packageDescription: 'Package',
          packageWeight: '1',
          priority: 'normal',
        })
      ).rejects.toThrow('AI model timeout');

      expect(context.runMutation).toHaveBeenCalledWith(
        'cost_tracking:createWorkflowRun',
        expect.objectContaining({
          status: 'error',
          errorMessage: 'AI model timeout',
        })
      );
    });

    it('should include error details in workflow run log', async () => {
      const error = new Error('Rate limit exceeded');
      vi.mocked(shipmentSummaryFlow).mockRejectedValue(error);

      try {
        await h(generateShipmentSummaryAction)(context as any, {
          customerName: 'Test',
          pickupAddress: '123 St',
          deliveryAddress: '456 Ave',
          packageDescription: 'Package',
          packageWeight: '1',
          priority: 'normal',
        });
      } catch (e) {
        // Expected to throw
      }

      expect(context.runMutation).toHaveBeenCalledWith(
        'cost_tracking:createWorkflowRun',
        expect.objectContaining({
          errorMessage: 'Rate limit exceeded',
        })
      );
    });
  });

  describe('Special Instructions Handling', () => {
    it('should pass specialInstructions when provided', async () => {
      const mockResult = {
        summary: 'Summary with notes',
        highlights: ['Special instructions included'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      const input = {
        customerName: 'Test',
        pickupAddress: '123 St',
        deliveryAddress: '456 Ave',
        packageDescription: 'Package',
        packageWeight: '1',
        priority: 'normal',
        specialInstructions: 'Please call before delivery',
      };

      await h(generateShipmentSummaryAction)(context as any, input);

      expect(shipmentSummaryFlow).toHaveBeenCalledWith(
        expect.objectContaining({
          specialInstructions: 'Please call before delivery',
        })
      );
    });

    it('should include specialInstructions in highlights when present', async () => {
      const mockResult = {
        summary: 'Summary',
        highlights: ['Call before delivery required', 'Fragile items'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      const result = await h(generateShipmentSummaryAction)(context as any, {
        customerName: 'Test',
        pickupAddress: '123 St',
        deliveryAddress: '456 Ave',
        packageDescription: 'Fragile Package',
        packageWeight: '1',
        priority: 'normal',
        specialInstructions: 'Call before delivery',
      });

      expect(result.highlights).toContain('Call before delivery required');
    });
  });

  describe('Priority Handling', () => {
    it('should handle urgent priority', async () => {
      const mockResult = {
        summary: 'Urgent shipment summary',
        highlights: ['Urgent delivery required'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      await h(generateShipmentSummaryAction)(context as any, {
        customerName: 'Test',
        pickupAddress: '123 St',
        deliveryAddress: '456 Ave',
        packageDescription: 'Package',
        packageWeight: '1',
        priority: 'urgent',
      });

      expect(shipmentSummaryFlow).toHaveBeenCalledWith(
        expect.objectContaining({
          priority: 'urgent',
        })
      );
    });

    it('should handle high priority', async () => {
      const mockResult = {
        summary: 'High priority summary',
        highlights: ['High priority'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      await h(generateShipmentSummaryAction)(context as any, {
        customerName: 'Test',
        pickupAddress: '123 St',
        deliveryAddress: '456 Ave',
        packageDescription: 'Package',
        packageWeight: '1',
        priority: 'high',
      });

      expect(shipmentSummaryFlow).toHaveBeenCalledWith(
        expect.objectContaining({
          priority: 'high',
        })
      );
    });

    it('should handle normal priority', async () => {
      const mockResult = {
        summary: 'Normal delivery summary',
        highlights: ['Standard delivery'],
      };

      vi.mocked(shipmentSummaryFlow).mockResolvedValue(mockResult);

      await h(generateShipmentSummaryAction)(context as any, {
        customerName: 'Test',
        pickupAddress: '123 St',
        deliveryAddress: '456 Ave',
        packageDescription: 'Package',
        packageWeight: '1',
        priority: 'normal',
      });

      expect(shipmentSummaryFlow).toHaveBeenCalledWith(
        expect.objectContaining({
          priority: 'normal',
        })
      );
    });
  });
});
