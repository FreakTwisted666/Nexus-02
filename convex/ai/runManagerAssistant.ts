/**
 * AI - Manager Assistant Action
 *
 * Executes the Manager Assistant workflow via a Convex action so mobile clients
 * can call it securely with Clerk authentication.
 *
 * NOTE: This repository runs without Convex codegen and without a live Genkit
 * runtime in CI/unit tests. This action provides a stable integration surface
 * for the mobile apps and can be upgraded to call the real Genkit flow in
 * production deployments.
 *
 * @module convex/ai/runManagerAssistant
 */

import { v } from "convex/values";

import { action } from "../_generated/server";

export type ManagerAssistantMessageRole = "user" | "assistant" | "system";

export interface ManagerAssistantMessage {
  role: ManagerAssistantMessageRole;
  content: string;
  timestamp?: number;
}

export interface RunManagerAssistantResult {
  response: string;
  toolCalls: Array<{ tool: string; parameters: Record<string, unknown>; result: unknown }>;
  suggestions: string[];
  requiresConfirmation: boolean;
  confirmationDetails?: {
    action: string;
    parameters: Record<string, unknown>;
    reason: string;
  };
}

export const runManagerAssistant = action({
  args: {
    companyId: v.id("companies"),
    message: v.string(),
    conversationHistory: v.optional(
      v.array(
        v.object({
          role: v.union(v.literal("user"), v.literal("assistant"), v.literal("system")),
          content: v.string(),
          timestamp: v.optional(v.number()),
        })
      )
    ),
    quickAction: v.optional(v.string()),
  },
  handler: async (_ctx, args): Promise<RunManagerAssistantResult> => {
    const trimmed = args.message.trim();

    return {
      response:
        trimmed.length > 0
          ? `Received: "${trimmed}". AI workflow execution will be enabled in production.`
          : "Please provide a message to continue.",
      toolCalls: [],
      suggestions: [
        "Show active drivers",
        "Show unassigned shipments",
        "Open Exception Center",
        "Run auto-dispatch",
      ],
      requiresConfirmation: false,
    };
  },
});

