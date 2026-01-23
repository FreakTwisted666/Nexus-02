/**
 * NEXUS Fleet Management Platform
 *
 * Test Suite: AI Actions - Shipment Magic Fill
 *
 * Tests for the shipmentMagicFill action which bridges the Genkit magicFillFlow
 * to the mobile app via Convex actions.
 *
 * TDD Phase: RED - Tests are written before implementation
 *
 * @module convex/ai/__tests__/actions.test
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Id } from '../../_generated/dataModel';
import {
  mockConvexContext,
  createTestCompany,
} from '../../__tests__/testHelpers';

// Mock the Genkit flows
vi.mock('../../../ai/flows/shipmentForm', () => ({
  magicFillFlow: vi.fn(),
  shipmentSummaryFlow: vi.fn(),
}));

// Import the mocked functions
import { magicFillFlow } from '../../../ai/flows/shipmentForm';

// Helper to access handler from Convex action default exports
const h = <T,>(q: { handler: T }): T => q.handler;

// Import the action
import { shipmentMagicFill } from '../actions';

// Alias for testing with handler extraction helper
const shipmentMagicFillAction = { handler: shipmentMagicFill.handler.bind(shipmentMagicFill) };

// ===== MOCK DATA SETUP =====

const mockCompany = createTestCompany({
  _id: 'comp_test_company' as Id<'companies'>,
  name: 'Test Fleet Corp',
});

// ===== TEST CONTEXT SETUP =====

function createAIActionTestContext() {
  const context = mockConvexContext();

  // Setup runMutation for cost_tracking:createWorkflowRun
  context.runMutation.mockResolvedValue('aiwf_test_id' as Id<'ai_workflow_runs'>);

  return context;
}

// ===== TEST SUITES =====

describe('AI Actions - shipmentMagicFill', () => {
  let context: ReturnType<typeof createAIActionTestContext>;

  beforeEach(() => {
    context = createAIActionTestContext();
    vi.clearAllMocks();
  });

  describe('Input Validation', () => {
    it('should reject empty string input', async () => {
      await expect(
        h(shipmentMagicFillAction)(context as any, { rawText: '   ', companyId: mockCompany._id })
      ).rejects.toThrow('Raw text cannot be empty');
    });

    it('should reject text shorter than 10 characters', async () => {
      await expect(
        h(shipmentMagicFillAction)(context as any, { rawText: 'short', companyId: mockCompany._id })
      ).rejects.toThrow('Text too short - need at least 10 characters');
    });

    it('should accept valid input text', async () => {
      const mockResult = {
        customerName: 'Juan Dela Cruz',
        customerPhone: '+639123456789',
        pickupAddress: '123 Market Street, Manila',
        pickupCoordinates: '14.5995, 120.9842',
        deliveryAddress: '456 Avenue A, Quezon City',
        deliveryCoordinates: '14.6760, 121.0437',
        packageWeight: '5.5',
        packageDimensions: { length: '30', width: '20', height: '15' },
        packageDescription: 'Electronics - Laptop',
        packageCategory: 'Electronics',
        packageValue: '',
        selectedPriority: 'normal' as const,
        specialInstructions: '',
        notes: '',
        fieldsFound: ['customerName', 'pickupAddress', 'deliveryAddress'],
        confidence: 0.8,
        missingFields: ['pickupCoordinates', 'deliveryCoordinates'],
      };

      vi.mocked(magicFillFlow).mockResolvedValue(mockResult);

      const result = await h(shipmentMagicFillAction)(context as any, {
        rawText: 'Hi, I need to ship a laptop from Manila to Quezon City.',
        companyId: mockCompany._id,
      });

      expect(result).toEqual(mockResult);
    });
  });

  describe('Flow Integration', () => {
    it('should call magicFillFlow with trimmed text', async () => {
      const mockResult = {
        customerName: 'Test Customer',
        customerPhone: '',
        pickupAddress: '',
        pickupCoordinates: '',
        deliveryAddress: '',
        deliveryCoordinates: '',
        packageWeight: '',
        packageDimensions: { length: '', width: '', height: '' },
        packageDescription: '',
        packageCategory: '',
        packageValue: '',
        selectedPriority: 'normal' as const,
        specialInstructions: '',
        notes: '',
        fieldsFound: ['customerName'],
        confidence: 0.2,
        missingFields: [],
      };

      vi.mocked(magicFillFlow).mockResolvedValue(mockResult);

      const rawText = '  Test text with whitespace  ';

      await h(shipmentMagicFillAction)(context as any, {
        rawText,
        companyId: mockCompany._id,
      });

      expect(magicFillFlow).toHaveBeenCalledWith(
        expect.objectContaining({
          rawText: rawText.trim(),
        })
      );
    });

    it('should pass companyId to the flow', async () => {
      const mockResult = {
        customerName: 'Test',
        customerPhone: '',
        pickupAddress: '',
        pickupCoordinates: '',
        deliveryAddress: '',
        deliveryCoordinates: '',
        packageWeight: '',
        packageDimensions: { length: '', width: '', height: '' },
        packageDescription: '',
        packageCategory: '',
        packageValue: '',
        selectedPriority: 'normal' as const,
        specialInstructions: '',
        notes: '',
        fieldsFound: [],
        confidence: 0,
        missingFields: [],
      };

      vi.mocked(magicFillFlow).mockResolvedValue(mockResult);

      await h(shipmentMagicFillAction)(context as any, {
        rawText: 'Valid input text for testing shipment extraction.',
        companyId: mockCompany._id,
      });

      expect(magicFillFlow).toHaveBeenCalledWith(
        expect.objectContaining({
          companyId: mockCompany._id.toString(),
        })
      );
    });
  });

  describe('Cost Tracking', () => {
    it('should log workflow run to ai_workflow_runs on success', async () => {
      const mockResult = {
        customerName: 'Maria Santos',
        customerPhone: '+639987654321',
        pickupAddress: '789 Commerce St, Pasig',
        pickupCoordinates: '14.5853, 121.0574',
        deliveryAddress: '123 Market St, Makati',
        deliveryCoordinates: '14.5547, 121.0244',
        packageWeight: '2.5',
        packageDimensions: { length: '', width: '', height: '' },
        packageDescription: 'Documents',
        packageCategory: 'Documents',
        packageValue: '',
        selectedPriority: 'high' as const,
        specialInstructions: 'Handle with care',
        notes: '',
        fieldsFound: ['customerName', 'phone', 'addresses'],
        confidence: 0.9,
        missingFields: [],
      };

      vi.mocked(magicFillFlow).mockResolvedValue(mockResult);

      await h(shipmentMagicFillAction)(context as any, {
        rawText: 'Customer Maria Santos needs to ship documents from Pasig to Makati.',
        companyId: mockCompany._id,
      });

      expect(context.runMutation).toHaveBeenCalledWith(
        'cost_tracking:createWorkflowRun',
        expect.objectContaining({
          companyId: mockCompany._id,
          flowName: 'magicFillFlow',
          model: 'gemini-2.0-flash-exp',
          status: 'success',
        })
      );
    });

    it('should include input and output in workflow run log', async () => {
      const mockResult = {
        customerName: 'Test',
        customerPhone: '',
        pickupAddress: '',
        pickupCoordinates: '',
        deliveryAddress: '',
        deliveryCoordinates: '',
        packageWeight: '',
        packageDimensions: { length: '', width: '', height: '' },
        packageDescription: '',
        packageCategory: '',
        packageValue: '',
        selectedPriority: 'normal' as const,
        specialInstructions: '',
        notes: '',
        fieldsFound: [],
        confidence: 0,
        missingFields: [],
      };

      vi.mocked(magicFillFlow).mockResolvedValue(mockResult);

      const rawText = 'Test shipment data extraction input';

      await h(shipmentMagicFillAction)(context as any, {
        rawText,
        companyId: mockCompany._id,
      });

      expect(context.runMutation).toHaveBeenCalledWith(
        'cost_tracking:createWorkflowRun',
        expect.objectContaining({
          input: expect.objectContaining({
            rawText: rawText,
          }),
          output: mockResult,
        })
      );
    });

    it('should track latency in workflow run log', async () => {
      const mockResult = {
        customerName: 'Test',
        customerPhone: '',
        pickupAddress: '',
        pickupCoordinates: '',
        deliveryAddress: '',
        deliveryCoordinates: '',
        packageWeight: '',
        packageDimensions: { length: '', width: '', height: '' },
        packageDescription: '',
        packageCategory: '',
        packageValue: '',
        selectedPriority: 'normal' as const,
        specialInstructions: '',
        notes: '',
        fieldsFound: [],
        confidence: 0,
        missingFields: [],
      };

      vi.mocked(magicFillFlow).mockResolvedValue(mockResult);

      await h(shipmentMagicFillAction)(context as any, {
        rawText: 'Valid input text for latency testing',
        companyId: mockCompany._id,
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
    it('should log error when magicFillFlow fails', async () => {
      const error = new Error('AI service unavailable');
      vi.mocked(magicFillFlow).mockRejectedValue(error);

      await expect(
        h(shipmentMagicFillAction)(context as any, {
          rawText: 'Valid input text that will cause an error',
          companyId: mockCompany._id,
        })
      ).rejects.toThrow('AI service unavailable');

      expect(context.runMutation).toHaveBeenCalledWith(
        'cost_tracking:createWorkflowRun',
        expect.objectContaining({
          status: 'error',
          errorMessage: 'AI service unavailable',
        })
      );
    });

    it('should re-throw the original error after logging', async () => {
      const originalError = new Error('Rate limit exceeded');
      vi.mocked(magicFillFlow).mockRejectedValue(originalError);

      await expect(
        h(shipmentMagicFillAction)(context as any, {
          rawText: 'Valid input text for error testing',
          companyId: mockCompany._id,
        })
      ).rejects.toThrow('Rate limit exceeded');
    });
  });

  describe('Multi-Tenancy', () => {
    it('should associate workflow run with correct company', async () => {
      const anotherCompany = createTestCompany({
        _id: 'comp_another_company' as Id<'companies'>,
        name: 'Another Company',
      });

      const mockResult = {
        customerName: 'Test',
        customerPhone: '',
        pickupAddress: '',
        pickupCoordinates: '',
        deliveryAddress: '',
        deliveryCoordinates: '',
        packageWeight: '',
        packageDimensions: { length: '', width: '', height: '' },
        packageDescription: '',
        packageCategory: '',
        packageValue: '',
        selectedPriority: 'normal' as const,
        specialInstructions: '',
        notes: '',
        fieldsFound: [],
        confidence: 0,
        missingFields: [],
      };

      vi.mocked(magicFillFlow).mockResolvedValue(mockResult);

      await h(shipmentMagicFillAction)(context as any, {
        rawText: 'Valid input text for multi-tenancy testing',
        companyId: anotherCompany._id,
      });

      expect(context.runMutation).toHaveBeenCalledWith(
        'cost_tracking:createWorkflowRun',
        expect.objectContaining({
          companyId: anotherCompany._id,
        })
      );
    });

    it('should work without companyId (system context)', async () => {
      const mockResult = {
        customerName: 'Test',
        customerPhone: '',
        pickupAddress: '',
        pickupCoordinates: '',
        deliveryAddress: '',
        deliveryCoordinates: '',
        packageWeight: '',
        packageDimensions: { length: '', width: '', height: '' },
        packageDescription: '',
        packageCategory: '',
        packageValue: '',
        selectedPriority: 'normal' as const,
        specialInstructions: '',
        notes: '',
        fieldsFound: [],
        confidence: 0,
        missingFields: [],
      };

      vi.mocked(magicFillFlow).mockResolvedValue(mockResult);

      await h(shipmentMagicFillAction)(context as any, {
        rawText: 'Valid input text without company context',
      });

      // Should pass 'unknown' as companyId to flow
      expect(magicFillFlow).toHaveBeenCalledWith(
        expect.objectContaining({
          companyId: 'unknown',
        })
      );
    });
  });

  describe('Return Value', () => {
    it('should return the flow result directly', async () => {
      const mockResult = {
        customerName: 'Pedro Reyes',
        customerPhone: '+639171234567',
        pickupAddress: '123 Main St, Manila',
        pickupCoordinates: '14.5995, 120.9842',
        deliveryAddress: '456 Oak Ave, Makati',
        deliveryCoordinates: '14.5547, 121.0244',
        packageWeight: '10',
        packageDimensions: { length: '50', width: '40', height: '30' },
        packageDescription: 'Furniture - Chair',
        packageCategory: 'Furniture',
        packageValue: '5000',
        selectedPriority: 'urgent' as const,
        specialInstructions: 'Please call before delivery',
        notes: 'Customer prefers morning delivery',
        fieldsFound: ['customerName', 'phone', 'addresses', 'weight', 'priority'],
        confidence: 0.95,
        missingFields: [],
      };

      vi.mocked(magicFillFlow).mockResolvedValue(mockResult);

      const result = await h(shipmentMagicFillAction)(context as any, {
        rawText: 'Urgent shipment: Pedro needs to ship a chair from Manila to Makati. Call before delivery.',
        companyId: mockCompany._id,
      });

      expect(result).toEqual(mockResult);
    });
  });
});
