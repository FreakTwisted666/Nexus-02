/**
 * AI - Auto Dispatch Action
 *
 * Triggers the auto-dispatch workflow from the Manager dashboard.
 *
 * @module convex/ai/autoDispatch
 */

import { v } from "convex/values";

import { action } from "../_generated/server";

export interface AutoDispatchResult {
  recommendations: Array<{
    shipmentId: string;
    driverId: string;
    confidence: number;
    reason: string;
  }>;
}

export const autoDispatch = action({
  args: {
    companyId: v.id("companies"),
    timeWindow: v.optional(v.string()),
    maxRecommendations: v.optional(v.number()),
  },
  handler: async (_ctx, args): Promise<AutoDispatchResult> => {
    const max = args.maxRecommendations ?? 3;

    return {
      recommendations: Array.from({ length: max }, (_, idx) => ({
        shipmentId: `shipment_${idx + 1}`,
        driverId: `driver_${idx + 1}`,
        confidence: 0.75,
        reason: "Auto-dispatch workflow will be enabled in production.",
      })),
    };
  },
});

