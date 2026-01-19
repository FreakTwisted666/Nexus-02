/**
 * OpenTelemetry Tracing Decorators for Convex Functions
 *
 * This module provides decorator patterns and wrapper functions to automatically
 * add distributed tracing to Convex queries, mutations, and actions.
 *
 * Usage:
 * ```typescript
 * // Using decorator pattern
 * export const myQuery = traceQuery('myQuery', async (ctx, args) => {
 *   // Query logic
 * });
 *
 * // Using wrapper function
 * export const myMutation = traceMutation('myMutation', async (ctx, args) => {
 *   // Mutation logic
 * });
 * ```
 */

import type { QueryContext, MutationContext, ActionContext } from 'convex/server';

import {
  traceConvexFunction,
  traceGenkitFlow,
  traceModelCall,
  traceExternalApiCall,
  generateTraceId,
  setSpanAttribute,
  addSpanEvent,
  recordSpanError,
  getCurrentTraceId,
} from './tracer';

/**
 * Wraps a Convex query with automatic tracing
 *
 * @param {string} name - Query name
 * @param {Function} queryFn - Query function to wrap
 * @returns {Function} Traced query function
 */
export function traceQuery<Args extends Record<string, unknown>, ReturnType>(
  name: string,
  queryFn: (ctx: QueryContext, args: Args) => Promise<ReturnType> | ReturnType
) {
  return async (ctx: QueryContext, args: Args): Promise<ReturnType> => {
    try {
      // Extract user and company info from context
      const identity = await ctx.auth.getUserIdentity();
      const userId = identity?.subject || 'anonymous';
      const companyId = args.companyId as string || 'unknown';

      // Create span for query execution
      addSpanEvent('query.start', { queryName: name, args: JSON.stringify(args) });

      const result = await traceConvexFunction(
        'query',
        name,
        () => queryFn(ctx, args),
        {
          companyId,
          userId,
          args,
        }
      );

      addSpanEvent('query.success', { queryName: name });
      setSpanAttribute('convex.query.result_type', typeof result);

      return result;
    } catch (error) {
      recordSpanError(error as Error, {
        'convex.query_name': name,
        'convex.query_type': 'query',
      });
      throw error;
    }
  };
}

/**
 * Wraps a Convex mutation with automatic tracing
 *
 * @param {string} name - Mutation name
 * @param {Function} mutationFn - Mutation function to wrap
 * @returns {Function} Traced mutation function
 */
export function traceMutation<Args extends Record<string, unknown>, ReturnType>(
  name: string,
  mutationFn: (ctx: MutationContext, args: Args) => Promise<ReturnType> | ReturnType
) {
  return async (ctx: MutationContext, args: Args): Promise<ReturnType> => {
    try {
      // Extract user and company info from context
      const identity = await ctx.auth.getUserIdentity();
      const userId = identity?.subject || 'anonymous';
      const companyId = args.companyId as string || 'unknown';

      // Create span for mutation execution
      addSpanEvent('mutation.start', { mutationName: name, args: JSON.stringify(args) });

      const result = await traceConvexFunction(
        'mutation',
        name,
        () => mutationFn(ctx, args),
        {
          companyId,
          userId,
          args,
        }
      );

      addSpanEvent('mutation.success', { mutationName: name });
      setSpanAttribute('convex.mutation.result_type', typeof result);

      return result;
    } catch (error) {
      recordSpanError(error as Error, {
        'convex.mutation_name': name,
        'convex.mutation_type': 'mutation',
      });
      throw error;
    }
  };
}

/**
 * Wraps a Convex action with automatic tracing
 *
 * Actions are server-side functions that can call external APIs and Genkit flows.
 * They get enhanced tracing for AI workflows.
 *
 * @param {string} name - Action name
 * @param {Function} actionFn - Action function to wrap
 * @returns {Function} Traced action function
 */
export function traceAction<Args extends Record<string, unknown>, ReturnType>(
  name: string,
  actionFn: (ctx: ActionContext, args: Args) => Promise<ReturnType> | ReturnType
) {
  return async (ctx: ActionContext, args: Args): Promise<ReturnType> => {
    const traceId = generateTraceId();

    try {
      // Extract user and company info from context
      const identity = await ctx.auth.getUserIdentity();
      const userId = identity?.subject || 'anonymous';
      const companyId = args.companyId as string || 'unknown';

      // Set trace ID in context for child spans
      setSpanAttribute('nexus.trace_id', traceId);
      setSpanAttribute('nexus.action_name', name);

      // Create span for action execution
      addSpanEvent('action.start', {
        actionName: name,
        traceId,
        args: JSON.stringify(args),
      });

      // Execute action with tracing
      const result = await traceConvexFunction(
        'action',
        name,
        () => actionFn(ctx, args),
        {
          companyId,
          userId,
          args,
        }
      );

      addSpanEvent('action.success', { actionName: name, traceId });
      setSpanAttribute('convex.action.result_type', typeof result);
      setSpanAttribute('nexus.trace_id', traceId);

      return result;
    } catch (error) {
      recordSpanError(error as Error, {
        'convex.action_name': name,
        'convex.action_type': 'action',
        'nexus.trace_id': traceId,
      });
      throw error;
    }
  };
}

/**
 * Traces a Genkit AI flow execution
 *
 * Use this wrapper when calling Genkit flows from Convex actions.
 *
 * @param {string} flowName - Name of the Genkit flow
 * @param {Function} flowFn - Flow function to execute
 * @param {Object} context - Flow execution context
 * @returns {Promise<ReturnType>} Flow result
 */
export async function traceFlow<ReturnType>(
  flowName: string,
  flowFn: () => Promise<ReturnType> | ReturnType,
  context: {
    companyId?: string;
    userId?: string;
    input?: Record<string, unknown>;
  }
): Promise<ReturnType> {
  const traceId = generateTraceId();

  try {
    addSpanEvent('flow.start', {
      flowName,
      traceId,
      companyId: context.companyId || 'unknown',
      userId: context.userId || 'unknown',
    });

    const result = await traceGenkitFlow(
      flowName,
      flowFn,
      {
        ...context,
        traceId,
      }
    );

    addSpanEvent('flow.success', { flowName, traceId });
    setSpanAttribute('genkit.flow.status', 'success');
    setSpanAttribute('nexus.trace_id', traceId);

    return result;
  } catch (error) {
    recordSpanError(error as Error, {
      'genkit.flow_name': flowName,
      'nexus.trace_id': traceId,
    });
    throw error;
  }
}

/**
 * Traces an LLM model call with token tracking
 *
 * @param {string} modelName - Model name (e.g., gemini-2.0-flash-exp)
 * @param {Function} modelFn - Model call function
 * @param {Object} metadata - Model call metadata
 * @returns {Promise<ReturnType>} Model response
 */
export async function traceLLMCall<ReturnType>(
  modelName: string,
  modelFn: () => Promise<ReturnType> | ReturnType,
  metadata?: {
    promptTokens?: number;
    temperature?: number;
    maxTokens?: number;
  }
): Promise<ReturnType> {
  try {
    addSpanEvent('llm.call.start', { modelName });

    const result = await traceModelCall(
      modelName,
      modelFn,
      metadata || {
        promptTokens: 0,
        temperature: 0.3,
        maxTokens: 2048,
      }
    );

    addSpanEvent('llm.call.complete', { modelName });
    setSpanAttribute('llm.call.status', 'success');

    return result;
  } catch (error) {
    recordSpanError(error as Error, {
      'llm.model_name': modelName,
      'llm.call_type': 'generation',
    });
    throw error;
  }
}

/**
 * Traces external API calls (e.g., OpenRouteService)
 *
 * @param {string} serviceName - Service name
 * @param {Function} apiFn - API call function
 * @param {Object} metadata - Call metadata
 * @returns {Promise<ReturnType>} API response
 */
export async function traceAPI<ReturnType>(
  serviceName: string,
  apiFn: () => Promise<ReturnType> | ReturnType,
  metadata?: {
    method?: string;
    endpoint?: string;
  }
): Promise<ReturnType> {
  try {
    addSpanEvent('external.api.start', { serviceName });

    const result = await traceExternalApiCall(
      serviceName,
      apiFn,
      metadata || {
        method: 'GET',
        endpoint: 'unknown',
      }
    );

    addSpanEvent('external.api.success', { serviceName });
    setSpanAttribute('external.api.status', 'success');

    return result;
  } catch (error) {
    recordSpanError(error as Error, {
      'external.service_name': serviceName,
      'external.api_type': 'http_call',
    });
    throw error;
  }
}

/**
 * Batch trace wrapper for multiple Convex function calls
 *
 * Use this when executing multiple Convex functions in a batch.
 *
 * @param {string} batchName - Name for the batch operation
 * @param {Array<Function>} functions - Array of functions to execute
 * @param {Object} context - Execution context
 * @returns {Promise<Array<ReturnType>>} Array of results
 */
export async function traceBatch<ReturnType>(
  batchName: string,
  functions: Array<{
    name: string;
    fn: () => Promise<ReturnType> | ReturnType;
  }>,
  context: {
    companyId?: string;
    userId?: string;
  }
): Promise<ReturnType[]> {
  const traceId = generateTraceId();
  const startTime = Date.now();

  try {
    addSpanEvent('batch.start', {
      batchName,
      traceId,
      functionCount: functions.length,
    });

    const results = await Promise.all(
      functions.map(({ name, fn }) =>
        traceConvexFunction(
          'batch',
          name,
          fn,
          {
            ...context,
            traceId,
          }
        )
      )
    );

    const duration = Date.now() - startTime;
    addSpanEvent('batch.complete', {
      batchName,
      traceId,
      functionCount: functions.length,
      duration,
    });
    setSpanAttribute('batch.duration_ms', duration);
    setSpanAttribute('batch.size', functions.length);

    return results;
  } catch (error) {
    recordSpanError(error as Error, {
      'batch.name': batchName,
      'batch.size': functions.length,
      'nexus.trace_id': traceId,
    });
    throw error;
  }
}

/**
 * Gets the current trace ID for logging/debugging
 *
 * @returns {string} Current trace ID or generated one
 */
export function getTraceId(): string {
  return getCurrentTraceId() || generateTraceId();
}

/**
 * Validates that tracing is properly initialized
 *
 * @returns {boolean} True if tracing is initialized
 */
export function isTracingEnabled(): boolean {
  return process.env.ENABLE_GENKIT_TRACING !== 'false' &&
         !!process.env.FIREBASE_PROJECT_ID;
}

/**
 * Logs trace information to console (development only)
 *
 * @param {string} message - Log message
 * @param {Object} data - Additional data
 */
export function traceLog(message: string, data?: Record<string, unknown>): void {
  if (process.env.NODE_ENV === 'development') {
    const traceId = getCurrentTraceId();
    console.log(`[Trace:${traceId || 'unknown'}] ${message}`, data || '');
  }
}
