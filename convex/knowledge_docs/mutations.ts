/**
 * Knowledge Base Mutations
 *
 * These mutations manage the RAG knowledge base in the knowledge_docs table.
 * They handle creating, updating, and deleting knowledge documents with embeddings.
 *
 * @module knowledge_docs/mutations
 */

import { v } from 'convex/values';

import { mutation } from './_generated/server';

/**
 * Creates a new knowledge document with embedding
 *
 * @param title - Document title
 * @param category - Knowledge category
 * @param content - Full document content
 * @param embedding - Vector embedding (768 dimensions)
 * @param metadata - Document metadata (source, lastUpdated, etc.)
 * @returns Created document ID
 */
export const createKnowledgeDoc = mutation({
  args: {
    title: v.string(),
    category: v.string(),
    content: v.string(),
    embedding: v.array(v.number()),
    metadata: v.object({
      source: v.string(),
      vehicleType: v.optional(v.string()),
      lastUpdated: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    // Validate embedding dimensions
    if (args.embedding.length !== 768) {
      throw new Error(`Embedding must be 768 dimensions, got ${args.embedding.length}`);
    }

    const docId = await ctx.db.insert('knowledge_docs', {
      title: args.title,
      category: args.category,
      content: args.content,
      embedding: args.embedding,
      metadata: args.metadata,
    });

    return docId;
  },
});

/**
 * Batch creates multiple knowledge documents
 *
 * @param documents - Array of documents to create
 * @returns Array of created document IDs
 */
export const batchCreateKnowledgeDocs = mutation({
  args: {
    documents: v.array(
      v.object({
        title: v.string(),
        category: v.string(),
        content: v.string(),
        embedding: v.array(v.number()),
        metadata: v.object({
          source: v.string(),
          vehicleType: v.optional(v.string()),
          lastUpdated: v.number(),
        }),
      })
    ),
  },
  handler: async (ctx, { documents }) => {
    const docIds = [];

    for (const doc of documents) {
      // Validate embedding dimensions
      if (doc.embedding.length !== 768) {
        throw new Error(
          `Embedding must be 768 dimensions, got ${doc.embedding.length} for "${doc.title}"`
        );
      }

      const docId = await ctx.db.insert('knowledge_docs', doc);
      docIds.push(docId);
    }

    return docIds;
  },
});

/**
 * Updates an existing knowledge document
 *
 * @param id - Document ID
 * @param updates - Fields to update (embedding optional if content unchanged)
 * @returns Updated document ID
 */
export const updateKnowledgeDoc = mutation({
  args: {
    id: v.id('knowledge_docs'),
    title: v.optional(v.string()),
    content: v.optional(v.string()),
    embedding: v.optional(v.array(v.number())),
    metadata: v.optional(
      v.object({
        source: v.string(),
        vehicleType: v.optional(v.string()),
        lastUpdated: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;

    // Validate embedding if provided
    if (updates.embedding && updates.embedding.length !== 768) {
      throw new Error(`Embedding must be 768 dimensions, got ${updates.embedding.length}`);
    }

    await ctx.db.patch(id, updates);

    return id;
  },
});

/**
 * Deletes a knowledge document
 *
 * @param id - Document ID
 * @returns Deleted document ID
 */
export const deleteKnowledgeDoc = mutation({
  args: {
    id: v.id('knowledge_docs'),
  },
  handler: async (ctx, { id }) => {
    await ctx.db.delete(id);

    return id;
  },
});

/**
 * Clears all documents in a category
 *
 * @param category - Category to clear
 * @returns Number of documents deleted
 */
export const clearCategory = mutation({
  args: {
    category: v.string(),
  },
  handler: async (ctx, { category }) => {
    const docs = await ctx.db
      .query('knowledge_docs')
      .withIndex('by_category', q => q.eq('category', category))
      .collect();

    let deletedCount = 0;
    for (const doc of docs) {
      await ctx.db.delete(doc._id);
      deletedCount++;
    }

    return deletedCount;
  },
});

/**
 * Rebuilds knowledge base for a category
 * Clears existing documents and creates new ones
 *
 * @param category - Category to rebuild
 * @param documents - New documents to insert
 * @returns Number of documents created
 */
export const rebuildCategory = mutation({
  args: {
    category: v.string(),
    documents: v.array(
      v.object({
        title: v.string(),
        content: v.string(),
        embedding: v.array(v.number()),
      })
    ),
  },
  handler: async (ctx, { category, documents }) => {
    // Clear existing documents
    const existingDocs = await ctx.db
      .query('knowledge_docs')
      .withIndex('by_category', q => q.eq('category', category))
      .collect();

    for (const doc of existingDocs) {
      await ctx.db.delete(doc._id);
    }

    // Insert new documents
    let createdCount = 0;
    for (const doc of documents) {
      await ctx.db.insert('knowledge_docs', {
        title: doc.title,
        category,
        content: doc.content,
        embedding: doc.embedding,
        metadata: {
          source: 'NEXUS Traffic Knowledge Base',
          lastUpdated: Date.now(),
        },
      });
      createdCount++;
    }

    return createdCount;
  },
});
