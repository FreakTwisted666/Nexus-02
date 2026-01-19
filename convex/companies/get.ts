/**
 * NEXUS Companies Module - Query
 *
 * Get a company by its ID.
 *
 * @module convex/companies
 */

import { v } from "convex/values";

import { query } from "../_generated/server";

/**
 * Get company by ID
 *
 * Retrieves a company's full details including AI configuration.
 *
 * @param companyId - Company ID
 * @returns Company object or null
 *
 * @example
 * ```typescript
 * const company = await ctx.runQuery("companies:get", {
 *   companyId: "comp_abc123",
 * });
 * console.log(`Company: ${company.name}`);
 * console.log(`AI Model: ${company.aiConfig.preferredModel}`);
 * ```
 */
export const get = query({
  args: {
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    const company = await ctx.db.get(args.companyId);
    return company;
  },
});
