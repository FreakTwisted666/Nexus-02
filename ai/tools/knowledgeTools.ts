/**
 * NEXUS Fleet Management Platform
 *
 * Knowledge/RAG Tools for Genkit AI Workflows
 *
 * This module contains tools for retrieving knowledge base data.
 * These tools enable AI workflows to perform retrieval-augmented generation (RAG):
 * - Vector similarity search for semantic document retrieval
 * - Category-based knowledge access
 * - Traffic pattern knowledge for route optimization
 *
 * @module ai/tools/knowledgeTools
 */

import { z } from 'zod';

import { ai } from '../genkit.config';
import type {
  GenkitToolContext,
  KnowledgeCategory,
} from '../types/shared';

// Re-export types for backward compatibility
export type { KnowledgeCategory } from '../types/shared';

/**
 * Vector embedding dimension constant
 */
export const EMBEDDING_DIMENSION = 768;

/**
 * Knowledge document data structure
 */
export interface KnowledgeData {
  _id: string;
  title: string;
  category: KnowledgeCategory;
  content?: string;
  preview?: string;
  metadata: {
    source: string;
    vehicleType?: string;
    lastUpdated: number;
  };
  _score?: number;
}

/**
 * Tool: Search Knowledge Base
 *
 * Performs vector similarity search on the knowledge base to find
 * relevant documents for AI retrieval-augmented generation (RAG).
 *
 * Features:
 * - Vector similarity search using embeddings
 * - Optional category filter
 * - Configurable result limit
 * - Returns documents with similarity scores
 *
 * Input Validation:
 * - queryEmbedding: 768-dimensional vector embedding
 * - category: Optional category filter
 * - limit: Maximum results to return (default: 5)
 *
 * Output:
 * - Array of relevant knowledge documents with similarity scores
 *
 * @example
 * ```typescript
 * const results = await searchKnowledge({
 *   queryEmbedding: [0.1, 0.2, ...], // 768 dimensions
 *   category: 'traffic_congestion_hotspots',
 *   limit: 5
 * });
 *
 * // Returns:
 * // [
 * //   {
 * //     _id: 'doc_123',
 * //     title: 'EDSA Morning Congestion Patterns',
 * //     category: 'traffic_congestion_hotspots',
 * //     content: '...',
 * //     metadata: { source: 'MMDA', lastUpdated: 1704123456789 },
 * //     _score: 0.92
 * //   },
 * //   ...
 * // ]
 * ```
 */
export const searchKnowledge = ai.defineTool(
  {
    name: 'searchKnowledge',
    description: `Performs vector similarity search on the knowledge base.

    This tool is used for AI retrieval-augmented generation (RAG).
    Finds semantically similar documents to a query embedding.

    Use cases:
    - Retrieving maintenance documentation for predictive maintenance
    - Getting traffic pattern data for route optimization
    - Accessing operational knowledge for AI decision making

    Key data included:
    - Document title and content
    - Category and metadata
    - Similarity score (_score)

    Returns empty array if no relevant documents found.`,

    inputSchema: z.object({
      queryEmbedding: z
        .array(z.number())
        .length(EMBEDDING_DIMENSION)
        .describe(`Query embedding vector (${EMBEDDING_DIMENSION} dimensions)`),
      category: z
        .string()
        .optional()
        .describe('Optional category filter (e.g., traffic_congestion_hotspots)'),
      limit: z.number().min(1).optional().describe('Maximum number of results (default: 5)'),
    }),

    outputSchema: z.array(
      z.object({
        _id: z.string(),
        title: z.string(),
        category: z.string(),
        content: z.string(),
        metadata: z.object({
          source: z.string(),
          vehicleType: z.string().optional(),
          lastUpdated: z.number(),
        }),
        _score: z.number().describe('Similarity score'),
      })
    ),
  },
  async ({ queryEmbedding, category, limit = 5 }, context: GenkitToolContext) => {
    // Perform vector similarity search
    const results = await context.runQuery<KnowledgeData[]>('knowledge_docs:searchSimilarDocs', {
      queryEmbedding,
      category,
      limit,
    });

    return results;
  }
);

/**
 * Tool: Get Knowledge Docs by Category
 *
 * Retrieves all knowledge documents for a specific category.
 * Useful for accessing all documents of a certain type.
 *
 * Features:
 * - Returns all documents in a category
 * - Includes document metadata and previews
 * - Useful for bulk knowledge retrieval
 *
 * Input Validation:
 * - category: Knowledge category (e.g., 'traffic_congestion_hotspots')
 *
 * Output:
 * - Array of knowledge documents in the category
 *
 * @example
 * ```typescript
 * const docs = await getKnowledgeByCategory({
 *   category: 'traffic_congestion_hotspots'
 * });
 *
 * // Returns:
 * // [
 * //   {
 * //     _id: 'doc_123',
 * //     title: 'EDSA Morning Congestion Patterns',
 * //     category: 'traffic_congestion_hotspots',
 * //     preview: 'EDSA experiences heavy congestion...',
 * //     metadata: { source: 'MMDA', lastUpdated: 1704123456789 }
 * //   },
 * //   ...
 * // ]
 * ```
 */
export const getKnowledgeByCategory = ai.defineTool(
  {
    name: 'getKnowledgeByCategory',
    description: `Retrieves all knowledge documents for a specific category.

    This tool is used to access all documents of a certain type.
    Useful for bulk knowledge retrieval and analysis.

    Common categories:
    - traffic_congestion_hotspots
    - traffic_alternative_routes
    - traffic_seasonal_patterns
    - maintenance_schedules
    - vehicle_performance_data

    Returns empty array if category has no documents.`,

    inputSchema: z.object({
      category: z.string().describe('Knowledge category to retrieve'),
    }),

    outputSchema: z.array(
      z.object({
        _id: z.string(),
        title: z.string(),
        category: z.string(),
        preview: z.string().describe('First 200 characters of content'),
        metadata: z.object({
          source: z.string(),
          vehicleType: z.string().optional(),
          lastUpdated: z.number(),
        }),
      })
    ),
  },
  async ({ category }, context: GenkitToolContext) => {
    // Get documents by category
    const docs = await context.runQuery<KnowledgeData[]>('knowledge_docs:getDocsByCategory', {
      category,
    });

    return docs;
  }
);

/**
 * Tool: Get Traffic Patterns for Route
 *
 * Retrieves traffic knowledge for specific locations on a route.
 * Combines vector search with location-based filtering.
 *
 * Features:
 * - Returns traffic patterns for route locations
 * - Includes average speeds, congestion data, and recommendations
 * - Uses semantic search for relevant traffic knowledge
 *
 * Input Validation:
 * - locations: Array of location names on the route
 * - queryEmbedding: Optional embedding for semantic search
 * - limit: Maximum results (default: 10)
 *
 * Output:
 * - Relevant traffic knowledge documents
 *
 * @example
 * ```typescript
 * const trafficData = await getTrafficPatternsForRoute({
 *   locations: ['EDSA', 'Makati', 'Ortigas'],
 *   limit: 10
 * });
 *
 * // Returns:
 * // [
 * //   {
 * //     _id: 'doc_456',
 * //     title: 'EDSA Peak Hour Speed Profiles',
 * //     category: 'traffic_congestion_hotspots',
 * //     content: '...',
 * //     metadata: { source: 'MMDA', lastUpdated: 1704123456789 },
 * //     _score: 0.88
 * //   },
 * //   ...
 * // ]
 * ```
 */
export const getTrafficPatternsForRoute = ai.defineTool(
  {
    name: 'getTrafficPatternsForRoute',
    description: `Retrieves traffic knowledge for specific locations on a route.

    This tool combines vector search with location-based filtering
    to find relevant traffic patterns for route optimization.

    Use cases:
    - Estimating travel times for routes
    - Identifying congestion hotspots
    - Finding optimal delivery windows
    - Planning alternative routes

    Returns traffic knowledge documents mentioning the route locations.`,

    inputSchema: z.object({
      locations: z
        .array(z.string())
        .describe('Array of location names on the route (e.g., ["EDSA", "Makati", "Ortigas"])'),
      queryEmbedding: z
        .array(z.number())
        .optional()
        .describe('Optional query embedding for semantic search'),
      limit: z.number().optional().describe('Maximum number of results (default: 10)'),
    }),

    outputSchema: z.array(
      z.object({
        _id: z.string(),
        title: z.string(),
        category: z.string(),
        content: z.string(),
        metadata: z.object({
          source: z.string(),
          vehicleType: z.string().optional(),
          lastUpdated: z.number(),
        }),
        _score: z.number().optional(),
      })
    ),
  },
  async ({ locations, queryEmbedding, limit = 10 }, context: GenkitToolContext) => {
    // Get traffic knowledge for route
    const results = await context.runQuery<KnowledgeData[]>('knowledge_docs:getTrafficKnowledgeForRoute', {
      locations,
      queryEmbedding,
      limit,
    });

    return results;
  }
);

/**
 * Export all knowledge tools for easy importing
 */
export const knowledgeTools = {
  searchKnowledge,
  getKnowledgeByCategory,
  getTrafficPatternsForRoute,
};

/**
 * Knowledge tool metadata for documentation and registration
 */
export const knowledgeToolMetadata = {
  searchKnowledge: {
    category: 'knowledge',
    description: 'Perform vector similarity search on knowledge base',
    requiresAuth: true,
    requiredRole: ['manager', 'admin'],
  },
  getKnowledgeByCategory: {
    category: 'knowledge',
    description: 'Retrieve all knowledge documents for a specific category',
    requiresAuth: true,
    requiredRole: ['manager', 'admin'],
  },
  getTrafficPatternsForRoute: {
    category: 'knowledge',
    description: 'Retrieve traffic knowledge for specific locations on a route',
    requiresAuth: true,
    requiredRole: ['manager', 'admin'],
  },
};
