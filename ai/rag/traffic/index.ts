/**
 * Traffic Pattern Analysis Module
 *
 * Barrel export for traffic pattern analysis functions.
 * Exports all traffic-related utilities for route optimization,
 * traffic prediction, and pattern analysis.
 *
 * @module ai/rag/traffic
 */

// Types
export * from './types';

// Analysis functions
export * from './analysis';

// Prediction functions
export * from './prediction';

// Optimization functions
export * from './optimization';

// Re-export main data
export { METRO_MANILA_TRAFFIC_KNOWLEDGE } from '../trafficPatterns';
