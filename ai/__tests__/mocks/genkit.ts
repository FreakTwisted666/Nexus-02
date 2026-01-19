import { vi } from 'vitest';

export type GenkitFlowHandler<TInput, TOutput> = (
  input: TInput,
  context: {
    traceId?: string;
    userId?: string;
    runQuery: (queryName: string, args: unknown) => Promise<unknown>;
    runMutation: (mutationName: string, args: unknown) => Promise<unknown>;
  }
) => Promise<TOutput>;

type GenkitDefine<THandler> = (config: unknown, handler: THandler) => THandler;

export interface MockGenkitAi {
  defineFlow: GenkitDefine<GenkitFlowHandler<unknown, unknown>>;
  defineTool: GenkitDefine<(input: unknown, ctx?: unknown) => Promise<unknown> | unknown>;
  generate: (args: unknown) => Promise<{ text: string }>;
  runTool?: (name: string, args: unknown) => Promise<unknown>;
}

export function createMockGenkitAi(overrides: Partial<MockGenkitAi> = {}): MockGenkitAi {
  return {
    defineFlow: vi.fn((config: any, handler: any) => {
      const inputSchema = config?.inputSchema;
      const outputSchema = config?.outputSchema;

      return (async (input: unknown, context: unknown) => {
        const parsedInput =
          inputSchema && typeof inputSchema.parse === 'function' ? inputSchema.parse(input) : input;
        const result = await handler(parsedInput, context);
        return outputSchema && typeof outputSchema.parse === 'function'
          ? outputSchema.parse(result)
          : result;
      }) as any;
    }),
    defineTool: vi.fn((_: unknown, handler: any) => handler),
    generate: vi.fn().mockResolvedValue({ text: 'mock model response' }),
    runTool: vi.fn(),
    ...overrides,
  };
}

/**
 * Installs module mocks for Genkit config exports used by AI flows.
 *
 * Use this before importing flow modules to avoid loading the real
 * `ai/genkit.config.ts` (which initializes plugins and env validation).
 */
export function installGenkitConfigMocks(mockAi: MockGenkitAi): void {
  // This file lives at `ai/__tests__/mocks/`, so Genkit config is two levels up.
  vi.doMock('../../genkit.config', () => ({ ai: mockAi }));
  vi.doMock('../../genkit.config.js', () => ({ ai: mockAi, flowExecutionOptions: {} }));
}

/**
 * Installs a lightweight mock for `genkit`'s `defineFlow` so flows exported via
 * `defineFlow(...)` are directly callable in unit tests.
 */
export function installGenkitDefineFlowMock(): void {
  vi.doMock('genkit', () => ({
    defineFlow: vi.fn((_: unknown, handler: any) => handler),
  }));
}

/**
 * Mocks `@genkit-ai/google-genai` so no live Google AI calls can occur.
 */
export function installGoogleGenaiMocks(overrides: { text?: string } = {}): void {
  const text = overrides.text ?? 'mock google-genai response';

  vi.doMock('@genkit-ai/google-genai', () => ({
    googleAI: vi.fn(() => ({})),
    googleai: vi.fn(() => ({})),
    gemini15: vi.fn().mockResolvedValue({ response: { text } }),
  }));
}

export const fixtures = {
  companyId: 'comp_test',
  driverId: 'driver_test',
};
