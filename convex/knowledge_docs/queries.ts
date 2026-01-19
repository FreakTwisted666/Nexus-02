/**
 * Knowledge Base Queries
 *
 * These queries provide access to the RAG knowledge base stored in the
 * knowledge_docs table. They support vector similarity search for
 * retrieving relevant context for AI flows.
 *
 * @module knowledge_docs/queries
 */

import { v } from 'convex/values';

import { query } from './_generated/server';

/**
 * Searches for relevant knowledge documents using vector similarity
 *
 * This is the primary RAG retrieval function. It finds the most semantically
 * similar documents to a query embedding.
 *
 * @param queryEmbedding - Vector embedding of the query (768 dimensions)
 * @param category - Optional category filter
 * @param limit - Maximum number of results to return
 * @returns Array of relevant knowledge documents with similarity scores
 */
export const searchSimilarDocs = query({
  args: {
    queryEmbedding: v.array(v.number()),
    category: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { queryEmbedding, category, limit = 5 } = args;

    // Perform vector similarity search
    const results = await ctx.vectorSearch('knowledge_docs', 'by_embedding', {
      vector: queryEmbedding,
      limit,
      filter: category ? { category } : undefined,
    });

    return results.map(doc => ({
      _id: doc._id,
      title: doc.title,
      category: doc.category,
      content: doc.content,
      metadata: doc.metadata,
      _score: doc._score, // Similarity score
    }));
  },
});

/**
 * Retrieves all knowledge documents for a specific category
 *
 * @param category - Knowledge category (e.g., 'traffic_congestion_hotspots')
 * @returns All documents in the category
 */
export const getDocsByCategory = query({
  args: {
    category: v.string(),
  },
  handler: async (ctx, { category }) => {
    const docs = await ctx.db
      .query('knowledge_docs')
      .withIndex('by_category', q => q.eq('category', category))
      .collect();

    return docs.map(doc => ({
      _id: doc._id,
      title: doc.title,
      category: doc.category,
      metadata: doc.metadata,
      // Don't return full content for list view
      preview: doc.content.substring(0, 200) + '...',
    }));
  },
});

/**
 * Retrieves a specific knowledge document by ID
 *
 * @param id - Document ID
 * @returns Full document with content
 */
export const getDocById = query({
  args: {
    id: v.id('knowledge_docs'),
  },
  handler: async (ctx, { id }) => {
    const doc = await ctx.db.get(id);

    if (!doc) {
      throw new Error(`Knowledge document not found: ${id}`);
    }

    return doc;
  },
});

/**
 * Gets all knowledge categories
 *
 * @returns List of unique categories in the knowledge base
 */
export const getAllCategories = query({
  args: {},
  handler: async (ctx) => {
    const docs = await ctx.db.query('knowledge_docs').collect();

    const categories = [...new Set(docs.map(doc => doc.category))];

    return categories.sort();
  },
});

/**
 * Searches traffic knowledge for a specific route
 *
 * @param locations - Array of locations the route passes through
 * @param queryEmbedding - Optional query embedding for semantic search
 * @returns Relevant traffic knowledge documents
 */
export const getTrafficKnowledgeForRoute = query({
  args: {
    locations: v.array(v.string()),
    queryEmbedding: v.optional(v.array(v.number())),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { locations, queryEmbedding, limit = 10 }) => {
    // Get all traffic-related documents
    const trafficDocs = await ctx.db
      .query('knowledge_docs')
      .collect();

    // Filter to traffic categories
    const trafficCategories = trafficDocs
      .filter(doc => doc.category.startsWith('traffic_'))
      .map(doc => doc._id);

    if (queryEmbedding) {
      // Use vector search if query embedding provided
      const results = await ctx.vectorSearch('knowledge_docs', 'by_embedding', {
        vector: queryEmbedding,
        limit,
      });

      // Filter to traffic docs and location relevance
      return results
        .filter(doc => doc.category.startsWith('traffic_'))
        .filter(doc => {
          // Check if document mentions any of the route locations
          const docText = `${doc.title} ${doc.content}`.toLowerCase();
          return locations.some(loc =>
            docText.includes(loc.toLowerCase())
          );
        })
        .slice(0, limit);
    } else {
      // Fallback: Return traffic docs that mention route locations
      return trafficDocs
        .filter(doc => {
          const docText = `${doc.title} ${doc.content}`.toLowerCase();
          return locations.some(loc =>
            docText.includes(loc.toLowerCase())
          );
        })
        .slice(0, limit);
    }
  },
});

/**
 * Gets knowledge base statistics
 *
 * @returns Statistics about the knowledge base
 */
export const getKnowledgeStats = query({
  args: {},
  handler: async (ctx) => {
    const docs = await ctx.db.query('knowledge_docs').collect();

    const categories = [...new Set(docs.map(doc => doc.category))];

    const stats = categories.map(category => ({
      category,
      count: docs.filter(doc => doc.category === category).length,
    }));

    return {
      totalDocuments: docs.length,
      categories: stats,
      lastUpdated: Math.max(...docs.map(doc => doc.metadata.lastUpdated)),
    };
  },
});
