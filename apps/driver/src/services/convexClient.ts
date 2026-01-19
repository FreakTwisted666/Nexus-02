/**
 * Driver App - Convex Client Initialization
 *
 * Provides a singleton Convex React client for the Driver app.
 *
 * @module services/convexClient
 */

import { ConvexReactClient } from "convex/react";

const CONVEX_URL =
  process.env.EXPO_PUBLIC_CONVEX_URL ?? "https://stoic-mammal-123.convex.cloud";

let reactClient: ConvexReactClient | null = null;

export function getConvexReactClient(): ConvexReactClient {
  if (!reactClient) {
    reactClient = new ConvexReactClient(CONVEX_URL);
  }

  return reactClient;
}

