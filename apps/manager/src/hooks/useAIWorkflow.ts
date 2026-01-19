/**
 * NEXUS Fleet Management Platform
 *
 * Hook: useAIWorkflow
 *
 * Wrapper for calling Convex actions that trigger AI workflows (Genkit flows).
 * Handles loading states, error handling, and cost tracking for AI operations.
 *
 * Features:
 * - Loading state management during AI execution
 * - Error handling with user-friendly messages
 * - Cost tracking integration
 * - Support for streaming responses (future)
 */

import { useState, useCallback } from 'react';
import { useAction } from 'convex/react';
// import { api } from '../../../../../convex/_generated/api'; // API not generated yet
import type { FunctionReference } from 'convex/server';
import { createLogger } from '../utils/logger';

// Create logger for this hook
const logger = createLogger({ context: 'useAIWorkflow' });

/**
 * Generic type for workflow arguments
 */
export type WorkflowArgs = Record<string, unknown>;

/**
 * Generic type for workflow results
 */
export type WorkflowResult = Record<string, unknown> | null;

interface UseAIWorkflowOptions<TResult = WorkflowResult> {
  /**
   * Callback function called when workflow starts
   */
  onStart?: () => void;

  /**
   * Callback function called when workflow completes successfully
   */
  onSuccess?: (result: TResult) => void;

  /**
   * Callback function called when workflow fails
   */
  onError?: (error: Error) => void;
}

interface UseAIWorkflowResult<TResult = WorkflowResult> {
  /**
   * Execute the AI workflow
   */
  execute: (args: WorkflowArgs) => Promise<TResult>;

  /**
   * Current loading state
   */
  isLoading: boolean;

  /**
   * Error if workflow failed
   */
  error: Error | null;

  /**
   * Result of the last successful execution
   */
  result: TResult;
}

/**
 * React hook for triggering AI workflows via Convex actions
 *
 * @param action - Convex action function reference
 * @param options - Callbacks for lifecycle events
 * @returns Object with execute function and state
 *
 * @example
 * ```typescript
 * const { execute, isLoading } = useAIWorkflow(
 *   'api/ai:autoDispatch',
 *   {
 *     onSuccess: (result) => {
 *       logger.info('Dispatch completed', { count: result.recommendations?.length ?? 0 });
 *     }
 *   }
 * );
 *
 * // Trigger the workflow
 * await execute({ companyId: 'comp_123', timeWindow: '2 hours' });
 * ```
 */
export function useAIWorkflow<TResult = WorkflowResult, TArgs extends WorkflowArgs = WorkflowArgs>(
  action: FunctionReference<"action">,
  options?: UseAIWorkflowOptions<TResult>
): UseAIWorkflowResult<TResult> {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const [result, setResult] = useState<TResult>(null as TResult);

  // Use the Convex action hook
  const convexAction = useAction(action);

  const execute = useCallback(
    async (args: TArgs): Promise<TResult> => {
      setIsLoading(true);
      setError(null);
      setResult(null as TResult);

      try {
        options?.onStart?.();

        // Execute the Convex action
        const workflowResult = await convexAction(args);

        setResult(workflowResult as TResult);
        options?.onSuccess?.(workflowResult as TResult);

        return workflowResult as TResult;
      } catch (err) {
        const errorObj =
          err instanceof Error ? err : new Error('Workflow execution failed');
        setError(errorObj);
        options?.onError?.(errorObj);
        throw errorObj;
      } finally {
        setIsLoading(false);
      }
    },
    [convexAction, options]
  );

  return {
    execute: execute as any,
    isLoading,
    error,
    result,
  };
}

/**
 * Hook specifically for auto-dispatch workflow
 *
 * @example
 * ```typescript
 * const { execute, isLoading } = useAutoDispatch();
 *
 * await execute({
 *   companyId: 'comp_123',
 *   timeWindow: '2 hours',
 *   maxRecommendations: 3
 * });
 * ```
 */
export function useAutoDispatch() {
  // Casting to any because api object is not yet generated
  return useAIWorkflow("api/ai:autoDispatch" as any, {
    onSuccess: (result) => {
      logger.info('Recommendations generated', {
        count: result.recommendations?.length ?? 0,
        tokens: result.tokensUsed,
      });
    },
    onError: (error) => {
      logger.error('Auto-dispatch failed', { message: error.message }, error);
    },
  });
}

/**
 * Hook specifically for fraud detection AI workflow
 */
export function useAIFraudDetectionAnalysis() {
  return useAIWorkflow("api/ai:fraudDetection" as any, {
    onSuccess: (result) => {
      logger.info('Fraud detection analysis complete', {
        isFraudulent: result.isFraudulent,
        fraudType: result.fraudType,
      });
    },
    onError: (error) => {
      logger.error('Fraud detection failed', { message: error.message }, error);
    },
  });
}

/**
 * Hook specifically for manager assistant (conversational AI)
 */
export function useManagerAssistant() {
  return useAIWorkflow("api/ai:managerAssistant" as any, {
    onSuccess: (result) => {
      logger.debug('Manager assistant response received', {
        responseLength: result.response?.length ?? 0,
        hasSuggestions: result.suggestions?.length > 0,
      });
    },
    onError: (error) => {
      logger.error('Manager assistant failed', { message: error.message }, error);
    },
  });
}

export default useAIWorkflow;
