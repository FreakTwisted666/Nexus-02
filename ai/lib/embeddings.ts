/**
 * Embedding Utilities for RAG System
 *
 * This module provides functions for generating and managing embeddings
 * using Google's text-embedding-004 model (768 dimensions).
 *
 * Embeddings are used for semantic search in the knowledge base,
 * allowing AI flows to retrieve relevant context based on query similarity.
 *
 * @module ai/lib/embeddings
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';

/**
 * Embedding model configuration
 */
export const EMBEDDING_MODEL = 'text-embedding-004';
export const EMBEDDING_DIMENSIONS = 768;

/**
 * Embedding request schema
 */
export const EmbeddingRequestSchema = z.object({
  text: z.string().min(1, 'Text cannot be empty'),
  taskType: z.enum(['RETRIEVAL_DOCUMENT', 'RETRIEVAL_QUERY', 'SEMANTIC_SIMILARITY', 'CLASSIFICATION']).default('RETRIEVAL_DOCUMENT'),
});

export type EmbeddingRequest = z.infer<typeof EmbeddingRequestSchema>;

/**
 * Embedding response schema
 */
export const EmbeddingResponseSchema = z.object({
  embedding: z.array(z.number()).length(EMBEDDING_DIMENSIONS),
  model: z.string(),
  dimensions: z.number(),
});

export type EmbeddingResponse = z.infer<typeof EmbeddingResponseSchema>;

/**
 * Generates embeddings for a single text input
 *
 * @param request - Embedding request with text and task type
 * @param apiKey - Google AI API key (optional, falls back to environment variable)
 * @returns Embedding vector (768 dimensions)
 */
export async function generateEmbedding(
  request: EmbeddingRequest,
  apiKey?: string
): Promise<EmbeddingResponse> {
  const genAI = new GoogleGenerativeAI(apiKey || process.env.GEMINI_API_KEY!);

  const model = genAI.getGenerativeModel({
    model: EMBEDDING_MODEL,
  });

  try {
    const result = await model.embedContent(request.text, {
      taskType: request.taskType,
    });

    const embedding = result.embedding;

    if (embedding.values.length !== EMBEDDING_DIMENSIONS) {
      throw new Error(
        `Unexpected embedding dimension: ${embedding.values.length}. ` +
        `Expected ${EMBEDDING_DIMENSIONS}`
      );
    }

    return {
      embedding: embedding.values,
      model: EMBEDDING_MODEL,
      dimensions: EMBEDDING_DIMENSIONS,
    };
  } catch (error) {
    throw new Error(
      `Failed to generate embedding: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/**
 * Generates embeddings for multiple text inputs (batch)
 *
 * @param texts - Array of texts to embed
 * @param taskType - Type of embedding task
 * @param apiKey - Google AI API key (optional)
 * @returns Array of embedding vectors
 */
export async function generateBatchEmbeddings(
  texts: string[],
  taskType: EmbeddingRequest['taskType'] = 'RETRIEVAL_DOCUMENT',
  apiKey?: string
): Promise<EmbeddingResponse[]> {
  // Process in parallel with concurrency limit
  const concurrencyLimit = 5;
  const results: EmbeddingResponse[] = [];

  for (let i = 0; i < texts.length; i += concurrencyLimit) {
    const batch = texts.slice(i, i + concurrencyLimit);
    const batchResults = await Promise.all(
      batch.map(text =>
        generateEmbedding({ text, taskType }, apiKey)
      )
    );
    results.push(...batchResults);
  }

  return results;
}

/**
 * Calculates cosine similarity between two embedding vectors
 *
 * @param embedding1 - First embedding vector
 * @param embedding2 - Second embedding vector
 * @returns Similarity score between -1 and 1 (1 = identical, 0 = unrelated)
 */
export function cosineSimilarity(
  embedding1: number[],
  embedding2: number[]
): number {
  if (embedding1.length !== embedding2.length) {
    throw new Error(
      `Embedding dimensions don't match: ${embedding1.length} vs ${embedding2.length}`
    );
  }

  let dotProduct = 0;
  let magnitude1 = 0;
  let magnitude2 = 0;

  for (let i = 0; i < embedding1.length; i++) {
    dotProduct += embedding1[i] * embedding2[i];
    magnitude1 += embedding1[i] * embedding1[i];
    magnitude2 += embedding2[i] * embedding2[i];
  }

  magnitude1 = Math.sqrt(magnitude1);
  magnitude2 = Math.sqrt(magnitude2);

  if (magnitude1 === 0 || magnitude2 === 0) {
    return 0;
  }

  return dotProduct / (magnitude1 * magnitude2);
}

/**
 * Finds the most similar documents to a query embedding
 *
 * @param queryEmbedding - Query embedding vector
 * @param documents - Array of documents with embeddings
 * @param topK - Number of top results to return
 * @returns Array of documents sorted by similarity
 */
export function findMostSimilar<T extends { embedding: number[] }>(
  queryEmbedding: number[],
  documents: T[],
  topK: number = 5
): Array<{ document: T; similarity: number }> {
  const similarities = documents.map(doc => ({
    document: doc,
    similarity: cosineSimilarity(queryEmbedding, doc.embedding),
  }));

  similarities.sort((a, b) => b.similarity - a.similarity);

  return similarities.slice(0, topK);
}

/**
 * Generates embeddings for traffic knowledge chunks
 *
 * @param chunks - Array of text chunks
 * @returns Array of embeddings
 */
export async function embedTrafficKnowledge(
  chunks: string[]
): Promise<number[][]> {
  const embeddings = await generateBatchEmbeddings(
    chunks,
    'RETRIEVAL_DOCUMENT'
  );

  return embeddings.map(e => e.embedding);
}

/**
 * Validates an embedding vector
 *
 * @param embedding - Embedding vector to validate
 * @returns True if valid
 */
export function validateEmbedding(embedding: number[]): boolean {
  return (
    Array.isArray(embedding) &&
    embedding.length === EMBEDDING_DIMENSIONS &&
    embedding.every(n => typeof n === 'number' && !isNaN(n))
  );
}

/**
 * Normalizes an embedding vector (optional preprocessing)
 *
 * @param embedding - Embedding vector to normalize
 * @returns Normalized embedding
 */
export function normalizeEmbedding(embedding: number[]): number[] {
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));

  if (magnitude === 0) {
    return embedding;
  }

  return embedding.map(val => val / magnitude);
}

/**
 * Creates a query embedding for RAG search
 *
 * @param query - Query text
 * @returns Query embedding vector
 */
export async function createQueryEmbedding(query: string): Promise<number[]> {
  const result = await generateEmbedding({
    text: query,
    taskType: 'RETRIEVAL_QUERY',
  });

  return result.embedding;
}

/**
 * Embedding cache for reducing API calls
 */
class EmbeddingCache {
  private cache = new Map<string, number[]>();

  get(text: string): number[] | undefined {
    return this.cache.get(text);
  }

  set(text: string, embedding: number[]): void {
    this.cache.set(text, embedding);
  }

  has(text: string): boolean {
    return this.cache.has(text);
  }

  clear(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }
}

/**
 * Global embedding cache instance
 */
export const embeddingCache = new EmbeddingCache();

/**
 * Generates embedding with caching
 *
 * @param text - Text to embed
 * @returns Embedding vector (cached or newly generated)
 */
export async function generateEmbeddingWithCache(text: string): Promise<number[]> {
  if (embeddingCache.has(text)) {
    return embeddingCache.get(text)!;
  }

  const result = await generateEmbedding({
    text,
    taskType: 'RETRIEVAL_DOCUMENT',
  });

  embeddingCache.set(text, result.embedding);
  return result.embedding;
}

/**
 * Estimates cost of embedding generation
 *
 * @param numTexts - Number of texts to embed
 * @returns Estimated cost in USD
 */
export function estimateEmbeddingCost(numTexts: number): number {
  // text-embedding-004 pricing (approximate)
  const costPer1KTokens = 0.0001;
  const avgTokensPerText = 100;
  const totalTokens = numTexts * avgTokensPerText;
  const cost = (totalTokens / 1000) * costPer1KTokens;

  return cost;
}

/**
 * Batch processing with progress tracking
 */
export interface BatchProgress {
  processed: number;
  total: number;
  percentage: number;
  estimatedCostUSD: number;
  estimatedTimeRemaining: number; // seconds
}

export type ProgressCallback = (progress: BatchProgress) => void;

/**
 * Generates embeddings for a large batch with progress tracking
 *
 * @param texts - Array of texts to embed
 * @param onProgress - Callback for progress updates
 * @returns Array of embeddings
 */
export async function generateEmbeddingsWithProgress(
  texts: string[],
  onProgress?: ProgressCallback
): Promise<number[][]> {
  const startTime = Date.now();
  const embeddings: number[][] = [];
  const batchSize = 5;

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const batchEmbeddings = await generateBatchEmbeddings(batch);

    embeddings.push(...batchEmbeddings.map(e => e.embedding));

    if (onProgress) {
      const elapsed = (Date.now() - startTime) / 1000;
      const avgTimePerBatch = elapsed / ((i / batchSize) + 1);
      const remainingBatches = Math.ceil((texts.length - i - batchSize) / batchSize);
      const estimatedTimeRemaining = remainingBatches * avgTimePerBatch;

      onProgress({
        processed: i + batchSize,
        total: texts.length,
        percentage: ((i + batchSize) / texts.length) * 100,
        estimatedCostUSD: estimateEmbeddingCost(texts.length),
        estimatedTimeRemaining,
      });
    }
  }

  return embeddings;
}
