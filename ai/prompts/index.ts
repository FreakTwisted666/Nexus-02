/**
 * NEXUS AI Prompts Index
 *
 * DotPrompt templates for AI workflows.
 *
 * Available Prompts:
 * - dispatch-optimizer.prompt: Auto-dispatch flow optimization
 * - fraud-classifier.prompt: GPS anomaly and fraud detection
 * - maintenance-analyzer.prompt: Vehicle predictive maintenance
 * - assistant-system.prompt: Manager conversational assistant
 */

/**
 * List of all available prompt templates
 */
export const AVAILABLE_PROMPTS = [
  'dispatch-optimizer',
  'fraud-classifier',
  'maintenance-analyzer',
  'assistant-system',
] as const;

export type PromptName = (typeof AVAILABLE_PROMPTS)[number];

/**
 * Get prompt file path
 */
export function getPromptPath(name: PromptName): string {
  return `prompts/${name}.prompt`;
}

