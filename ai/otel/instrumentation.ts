/**
 * OpenTelemetry Instrumentation for Genkit AI Workflows
 *
 * This module provides comprehensive instrumentation for Genkit flows, including:
 * - Flow execution tracing
 * - LLM call tracking with token usage
 * - Tool invocation logging
 * - External API call monitoring
 *
 * Environment Variables Required:
 * - FIREBASE_PROJECT_ID: Firebase project ID
 * - ENABLE_GENKIT_TRACING: Set to 'false' to disable tracing
 */

import { z } from 'zod';

import { generateTraceId, setSpanAttribute, addSpanEvent, recordSpanError } from './tracer';

/**
 * Flow execution metadata schema
 */
export const FlowMetadataSchema = z.object({
  flowName: z.string(),
  companyId: z.string().optional(),
  userId: z.string().optional(),
  traceId: z.string().optional(),
  input: z.record(z.unknown()).optional(),
});

export type FlowMetadata = z.infer<typeof FlowMetadataSchema>;

/**
 * LLM call metadata schema
 */
export const LLMCallMetadataSchema = z.object({
  modelName: z.string(),
  promptTokens: z.number().optional(),
  completionTokens: z.number().optional(),
  totalTokens: z.number().optional(),
  temperature: z.number().optional(),
  maxTokens: z.number().optional(),
  latencyMs: z.number().optional(),
});

export type LLMCallMetadata = z.infer<typeof LLMCallMetadataSchema>;

/**
 * Tool invocation metadata schema
 */
export const ToolInvocationSchema = z.object({
  toolName: z.string(),
  input: z.record(z.unknown()).optional(),
  output: z.record(z.unknown()).optional(),
  latencyMs: z.number().optional(),
  success: z.boolean(),
  errorMessage: z.string().optional(),
});

export type ToolInvocation = z.infer<typeof ToolInvocationSchema>;

/**
 * AI workflow run schema for database storage
 */
export const AIWorkflowRunSchema = z.object({
  _id: z.string().optional(),
  companyId: z.string(),
  flowName: z.string(),
  input: z.record(z.unknown()),
  output: z.record(z.unknown()).optional(),
  status: z.enum(['success', 'error', 'timeout']),
  model: z.string(),
  tokensUsed: z.object({
    input: z.number(),
    output: z.number(),
    total: z.number(),
  }),
  costUSD: z.number(),
  latencyMs: z.number(),
  traceId: z.string(),
  triggeredBy: z.string().optional(),
  timestamp: z.number(),
  errorMessage: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type AIWorkflowRun = z.infer<typeof AIWorkflowRunSchema>;

/**
 * Flow execution result with telemetry
 */
export interface FlowExecutionResult<T = unknown> {
  success: boolean;
  output?: T;
  error?: string;
  traceId: string;
  telemetry: {
    latencyMs: number;
    tokensUsed?: {
      input: number;
      output: number;
      total: number;
    };
    costUSD?: number;
    llmCalls: number;
    toolInvocations: number;
  };
}

/**
 * Creates a Genkit flow wrapper with automatic tracing
 *
 * @param {string} flowName - Name of the flow
 * @param {Function} flowFn - The flow function to wrap
 * @param {Object} options - Flow options
 * @returns {Function} Traced flow function
 */
export function createTracedFlow<
  Input extends Record<string, unknown>,
  Output extends Record<string, unknown>
>(
  flowName: string,
  flowFn: (input: Input, context: FlowContext) => Promise<Output>,
  options: {
    defaultModel?: string;
    captureTokens?: boolean;
    captureCost?: boolean;
  } = {}
) {
  return async (input: Input, context: FlowContext): Promise<FlowExecutionResult<Output>> => {
    const traceId = context.traceId || generateTraceId();
    const startTime = Date.now();
    let llmCalls = 0;
    let toolInvocations = 0;
    const tokensUsed = { input: 0, output: 0, total: 0 };
    let costUSD = 0;

    try {
      // Set flow-level attributes
      setSpanAttribute('genkit.flow.name', flowName);
      setSpanAttribute('nexus.trace_id', traceId);
      setSpanAttribute('nexus.company_id', context.companyId || 'unknown');
      setSpanAttribute('nexus.user_id', context.userId || 'unknown');

      addSpanEvent('flow.execution.start', {
        flowName,
        traceId,
        input: JSON.stringify(input),
      });

      // Create enhanced context with telemetry
      const tracedContext: FlowContext = {
        ...context,
        traceId,
        telemetry: {
          recordLLMCall: (metadata) => {
            llmCalls++;
            if (metadata.totalTokens) {
              tokensUsed.input += metadata.promptTokens || 0;
              tokensUsed.output += metadata.completionTokens || 0;
              tokensUsed.total += metadata.totalTokens;
            }

            setSpanAttribute('genkit.llm.call_count', llmCalls);
            setSpanAttribute('genkit.llm.model', metadata.modelName);
            setSpanAttribute('genkit.llm.tokens', metadata.totalTokens || 0);
            setSpanAttribute('genkit.llm.latency_ms', metadata.latencyMs || 0);

            addSpanEvent('llm.call', {
              model: metadata.modelName,
              tokens: metadata.totalTokens || 0,
              latency: metadata.latencyMs || 0,
            });
          },
          recordToolInvocation: (metadata) => {
            toolInvocations++;

            setSpanAttribute('genkit.tool.call_count', toolInvocations);
            setSpanAttribute('genkit.tool.name', metadata.toolName);

            addSpanEvent('tool.invocation', {
              tool: metadata.toolName,
              success: metadata.success,
              latency: metadata.latencyMs || 0,
            });

            if (!metadata.success && metadata.errorMessage) {
              recordSpanError(new Error(metadata.errorMessage), {
                'genkit.tool.name': metadata.toolName,
                'genkit.tool.type': 'invocation',
              });
            }
          },
        },
      };

      // Execute the flow
      const output = await flowFn(input, tracedContext);

      const latencyMs = Date.now() - startTime;

      // Calculate cost if enabled (simplified Gemini pricing)
      if (options.captureCost && tokensUsed.total > 0) {
        costUSD = calculateGeminiCost(options.defaultModel || 'gemini-2.0-flash-exp', tokensUsed);
      }

      addSpanEvent('flow.execution.success', {
        flowName,
        traceId,
        latency: latencyMs,
        tokens: tokensUsed.total,
        llmCalls,
        toolInvocations,
      });

      setSpanAttribute('genkit.flow.status', 'success');
      setSpanAttribute('genkit.flow.latency_ms', latencyMs);
      setSpanAttribute('genkit.flow.tokens_total', tokensUsed.total);

      // Log workflow run to database via context
      if (context.runMutation) {
        await context.runMutation('ai_workflow_runs:create', {
          companyId: context.companyId || 'unknown',
          flowName,
          input,
          output,
          status: 'success',
          model: options.defaultModel || 'gemini-2.0-flash-exp',
          tokensUsed,
          costUSD,
          latencyMs,
          traceId,
          triggeredBy: context.userId,
          timestamp: Date.now(),
        });
      }

      return {
        success: true,
        output,
        traceId,
        telemetry: {
          latencyMs,
          tokensUsed,
          costUSD,
          llmCalls,
          toolInvocations,
        },
      };
    } catch (error) {
      const latencyMs = Date.now() - startTime;

      recordSpanError(error as Error, {
        'genkit.flow.name': flowName,
        'nexus.trace_id': traceId,
      });

      addSpanEvent('flow.execution.error', {
        flowName,
        traceId,
        error: error instanceof Error ? error.message : String(error),
        latency: latencyMs,
      });

      setSpanAttribute('genkit.flow.status', 'error');
      setSpanAttribute('genkit.flow.error_message', error instanceof Error ? error.message : String(error));

      // Log failed workflow run
      if (context.runMutation) {
        await context.runMutation('ai_workflow_runs:create', {
          companyId: context.companyId || 'unknown',
          flowName,
          input,
          status: 'error',
          model: options.defaultModel || 'gemini-2.0-flash-exp',
          tokensUsed,
          costUSD,
          latencyMs,
          traceId,
          triggeredBy: context.userId,
          timestamp: Date.now(),
          errorMessage: error instanceof Error ? error.message : String(error),
        });
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
        traceId,
        telemetry: {
          latencyMs,
          tokensUsed,
          costUSD,
          llmCalls,
          toolInvocations,
        },
      };
    }
  };
}

/**
 * Flow context type
 */
export interface FlowContext {
  companyId?: string;
  userId?: string;
  traceId?: string;
  runQuery?: Function;
  runMutation?: Function;
  telemetry?: {
    recordLLMCall: (metadata: LLMCallMetadata) => void;
    recordToolInvocation: (metadata: ToolInvocation) => void;
  };
}

/**
 * Calculates Gemini API cost based on token usage
 *
 * @param {string} model - Model name
 * @param {Object} tokens - Token usage
 * @returns {number} Cost in USD
 */
function calculateGeminiCost(
  model: string,
  tokens: { input: number; output: number; total: number }
): number {
  // Gemini 2.0 Flash pricing (as of 2025)
  const pricing: Record<string, { input: number; output: number }> = {
    'gemini-2.0-flash-exp': { input: 0.075, output: 0.3 }, // per 1M tokens
    'gemini-1.5-pro': { input: 1.25, output: 5.0 },
    'gemini-1.5-flash': { input: 0.075, output: 0.3 },
  };

  const rate = pricing[model] || pricing['gemini-2.0-flash-exp'];

  const inputCost = (tokens.input / 1_000_000) * rate.input;
  const outputCost = (tokens.output / 1_000_000) * rate.output;

  return inputCost + outputCost;
}

/**
 * Creates a middleware wrapper for Convex actions that call Genkit flows
 *
 * @param {string} actionName - Name of the action
 * @param {Function} actionFn - Action function
 * @returns {Function} Wrapped action with tracing
 */
export function createTracedAction<Args extends Record<string, unknown>, ReturnType>(
  actionName: string,
  actionFn: (ctx: any, args: Args) => Promise<ReturnType>
) {
  return async (ctx: any, args: Args): Promise<ReturnType> => {
    const traceId = generateTraceId();

    // Extract auth info
    const identity = await ctx.auth.getUserIdentity();
    const userId = identity?.subject || 'anonymous';
    const companyId = args.companyId as string || 'unknown';

    // Create flow context
    const flowContext: FlowContext = {
      companyId,
      userId,
      traceId,
      runQuery: ctx.runQuery.bind(ctx),
      runMutation: ctx.runMutation.bind(ctx),
    };

    // Set action-level span attributes
    setSpanAttribute('convex.action.name', actionName);
    setSpanAttribute('nexus.trace_id', traceId);
    setSpanAttribute('nexus.company_id', companyId);
    setSpanAttribute('nexus.user_id', userId);

    addSpanEvent('action.start', {
      actionName,
      traceId,
      args: JSON.stringify(args),
    });

    try {
      const result = await actionFn(ctx, args);

      addSpanEvent('action.success', {
        actionName,
        traceId,
      });

      setSpanAttribute('convex.action.status', 'success');

      return result;
    } catch (error) {
      recordSpanError(error as Error, {
        'convex.action.name': actionName,
        'nexus.trace_id': traceId,
      });

      addSpanEvent('action.error', {
        actionName,
        traceId,
        error: error instanceof Error ? error.message : String(error),
      });

      setSpanAttribute('convex.action.status', 'error');

      throw error;
    }
  };
}

/**
 * Validates flow input against a Zod schema
 *
 * @param {z.ZodSchema} schema - Zod schema for validation
 * @param {unknown} input - Input to validate
 * @returns {T} Validated input
 * @throws {Error} If validation fails
 */
export function validateFlowInput<T>(schema: z.ZodSchema<T>, input: unknown): T {
  try {
    return schema.parse(input);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorDetails = error.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      }));

      recordSpanError(new Error('Validation error'), {
        'validation.error_count': error.errors.length,
        'validation.errors': JSON.stringify(errorDetails),
      });

      throw new Error(
        `Flow input validation failed:\n${errorDetails.map((e) => `  - ${e.path}: ${e.message}`).join('\n')}`
      );
    }
    throw error;
  }
}

/**
 * Validates flow output against a Zod schema
 *
 * @param {z.ZodSchema} schema - Zod schema for validation
 * @param {unknown} output - Output to validate
 * @returns {T} Validated output
 * @throws {Error} If validation fails
 */
export function validateFlowOutput<T>(schema: z.ZodSchema<T>, output: unknown): T {
  try {
    return schema.parse(output);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorDetails = error.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      }));

      recordSpanError(new Error('Validation error'), {
        'validation.error_count': error.errors.length,
        'validation.errors': JSON.stringify(errorDetails),
        'validation.stage': 'output',
      });

      throw new Error(
        `Flow output validation failed:\n${errorDetails.map((e) => `  - ${e.path}: ${e.message}`).join('\n')}`
      );
    }
    throw error;
  }
}

/**
 * Gets telemetry summary for a flow execution
 *
 * @param {FlowExecutionResult} result - Flow execution result
 * @returns {string} Formatted telemetry summary
 */
export function getTelemetrySummary(result: FlowExecutionResult): string {
  const { telemetry, traceId, success } = result;

  return `
Flow Execution Summary
======================
Status: ${success ? 'SUCCESS' : 'ERROR'}
Trace ID: ${traceId}
Latency: ${telemetry.latencyMs}ms
LLM Calls: ${telemetry.llmCalls}
Tool Invocations: ${telemetry.toolInvocations}
${telemetry.tokensUsed ? `Tokens: ${telemetry.tokensUsed.total} (in: ${telemetry.tokensUsed.input}, out: ${telemetry.tokensUsed.output})` : ''}
${telemetry.costUSD ? `Cost: $${telemetry.costUSD.toFixed(4)}` : ''}
${result.error ? `Error: ${result.error}` : ''}
  `.trim();
}
