import { v } from "convex/values";

import { query } from "../_generated/server";

/**
 * Retrieves a user by their Clerk user ID
 *
 * This is referenced in the auth module for user lookup.
 * Will be implemented once the users table is added to the schema.
 */
export default query({
  args: { userId: v.string() },
  handler: async (_ctx, _args) => {
    // Note: Implement once users table is added to schema
    // For now, return null
    return null;
  },
});
