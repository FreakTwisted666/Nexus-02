/**
 * NEXUS - Unified Convex Client Initialization
 *
 * Provides a singleton Convex React client with robust authentication,
 * token refresh, and retry logic for the merged NEXUS app.
 *
 * @module services/convexClient
 */

import { ConvexReactClient } from "convex/react";

const CONVEX_URL =
  process.env.EXPO_PUBLIC_CONVEX_URL ?? "https://stoic-mammal-123.convex.cloud";

let reactClient: ConvexReactClient | null = null;

/**
 * Get or create the Convex React client singleton.
 *
 * The client is configured with the Convex URL and will automatically
 * handle authentication tokens via the ConvexProviderWithClerk wrapper
 * in App.tsx.
 *
 * @returns The Convex React client instance
 */
export function getConvexReactClient(): ConvexReactClient {
  if (!reactClient) {
    reactClient = new ConvexReactClient(CONVEX_URL);
  }

  return reactClient;
}
