/**
 * RAG Knowledge Base
 *
 * This directory contains retrieval-augmented generation (RAG) resources
 * for AI workflows that require domain knowledge.
 *
 * Knowledge Categories:
 *
 * 1. Traffic Patterns (trafficPatterns.ts)
 *    - Metro Manila traffic patterns by time/day
 *    - Congestion hotspots: EDSA, C5, España, Commonwealth
 *    - Rush hour patterns: 7-9 AM, 5-8 PM
 *    - Rainy season impact (June-November)
 *    - Holiday traffic patterns
 *
 * 2. Maintenance Guides (maintenanceGuides/)
 *    - Vehicle service schedules by make/model
 *    - Common failure modes and symptoms
 *    - Preventive maintenance checklists
 *
 * 3. Best Practices (bestPractices/)
 *    - Driver safety protocols
 *    - Fuel-efficient routing
 *    - Customer service standards
 *
 * 4. Regulations (regulations/)
 *    - Local delivery ordinances
 *    - Vehicle inspection requirements
 *    - Driver work hour limits
 *
 * Document Structure:
 * ```typescript
 * interface KnowledgeDoc {
 *   id: string;
 *   title: string;
 *   category: 'traffic' | 'maintenance' | 'practices' | 'regulations';
 *   content: string;
 *   embedding: number[]; // 768-dim vector (from embedding model)
 *   metadata: {
 *     source: string;
 *     lastUpdated: number;
 *     tags: string[];
 *     relevanceScore?: number;
 *   };
 * }
 * ```
 *
 * Embedding Strategy:
 * - Model: text-embedding-004 (768 dimensions)
 * - Chunking: 500-token overlapping windows
 * - Indexing: HNSW vector index in Convex
 *
 * RAG Usage Pattern:
 * ```typescript
 * // 1. Query for relevant documents
 * const relevantDocs = await context.runQuery('knowledge_docs:search', {
 *   queryEmbedding: embedding,
 *   category: 'maintenance',
 *   limit: 5
 * });
 *
 * // 2. Inject into prompt
 * const result = await ai.prompt('maintenance-prompt')({
 *   vehicleData,
 *   context: relevantDocs.map(d => d.content).join('\n\n')
 * });
 * ```
 *
 * All knowledge documents must:
 * - Be current (reviewed quarterly)
 * - Source from authoritative references
 * - Include metadata for filtering
 * - Be tagged for easy retrieval
 *
 * @module ai/rag
 */

// Export traffic patterns knowledge base
export * from './trafficPatterns';

