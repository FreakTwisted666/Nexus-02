/**
 * NEXUS Fleet Management Platform
 *
 * Shared Constants for AI Tools
 *
 * This module contains shared constants used across multiple AI tools.
 * Centralizing constants prevents duplication and ensures consistency.
 *
 * @module ai/tools/constants
 */

import type { ShipmentPriority } from './shipmentTools';

/**
 * Priority order for sorting shipments.
 * Lower number = higher priority.
 */
export const PRIORITY_ORDER: Record<ShipmentPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
} as const;

/**
 * Default limit for query results.
 */
export const DEFAULT_LIMIT = 10;

/**
 * Maximum embedding dimension for vector search.
 */
export const MAX_EMBEDDING_DIMENSION = 768;
