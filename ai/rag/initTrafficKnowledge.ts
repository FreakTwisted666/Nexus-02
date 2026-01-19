/**
 * Traffic Knowledge Base Initialization Script
 *
 * This script generates embeddings for the Metro Manila traffic knowledge
 * base and inserts them into the Convex knowledge_docs table.
 *
 * Usage:
 *   npx tsx ai/rag/initTrafficKnowledge.ts
 *
 * @script ai/rag/initTrafficKnowledge
 */

import { api } from '../convex/_generated/api';
import { convexHttpClient } from '../convex/client';
import {
  generateEmbeddingsWithProgress,
  estimateEmbeddingCost,
} from '../lib/embeddings';

import {
  getAllTrafficKnowledgeForRAG,
  createEmbeddingChunks,
} from './trafficPatterns';


/**
 * Main initialization function
 */
async function initializeTrafficKnowledge() {
  console.log('='.repeat(60));
  console.log('NEXUS Traffic Knowledge Base Initialization');
  console.log('='.repeat(60));
  console.log();

  // Get all traffic knowledge
  const knowledgeDocs = getAllTrafficKnowledgeForRAG();
  console.log(`Found ${knowledgeDocs.length} traffic knowledge documents`);

  // Create text chunks for embedding
  console.log('\nCreating text chunks for embedding...');
  const allChunks: Array<{
    title: string;
    category: string;
    chunk: string;
    metadata: {
      source: string;
      lastUpdated: number;
    };
  }> = [];

  for (const doc of knowledgeDocs) {
    const chunks = createEmbeddingChunks({
      id: doc.title.toLowerCase().replace(/\s+/g, '_'),
      title: doc.title,
      category: doc.category as any,
      content: doc.content,
      metadata: doc.metadata,
    });

    for (const chunk of chunks) {
      allChunks.push({
        title: doc.title,
        category: doc.category,
        chunk,
        metadata: doc.metadata,
      });
    }
  }

  console.log(`Created ${allChunks.length} chunks for embedding`);

  // Estimate cost
  const estimatedCost = estimateEmbeddingCost(allChunks.length);
  console.log(`\nEstimated cost: $${estimatedCost.toFixed(4)}`);
  console.log(`Estimated tokens: ${allChunks.length * 100}`);

  // Confirm before proceeding
  console.log('\n⚠️  This will generate embeddings and insert into Convex.');
  console.log('Press Ctrl+C to cancel, or wait 5 seconds to continue...');
  await new Promise(resolve => setTimeout(resolve, 5000));

  // Generate embeddings with progress tracking
  console.log('\nGenerating embeddings...');
  const startTime = Date.now();

  const embeddings = await generateEmbeddingsWithProgress(
    allChunks.map(c => c.chunk),
    (progress) => {
      const bar = '█'.repeat(Math.floor(progress.percentage / 5)) +
                  '░'.repeat(20 - Math.floor(progress.percentage / 5));
      process.stdout.write(`\r[${bar}] ${progress.percentage.toFixed(1)}% `);
      process.stdout.write(
        `(${progress.processed}/${progress.total}) ` +
        `ETA: ${progress.estimatedTimeRemaining.toFixed(0)}s`
      );
    }
  );

  console.log(`\nGenerated ${embeddings.length} embeddings in ${((Date.now() - startTime) / 1000).toFixed(1)}s`);

  // Prepare documents for insertion
  const documentsToInsert = allChunks.map((item, index) => ({
    title: item.title,
    category: `traffic_${item.category}`,
    content: item.chunk,
    embedding: embeddings[index],
    metadata: item.metadata,
  }));

  // Insert into Convex
  console.log('\nInserting into Convex knowledge base...');
  const client = convexHttpClient(process.env.CONVEX_URL!);

  try {
    const insertedIds = await client.mutation(api.knowledge_docs.batchCreateKnowledgeDocs, {
      documents: documentsToInsert,
    });

    console.log(`✅ Successfully inserted ${insertedIds.length} knowledge documents`);
    console.log('\n' + '='.repeat(60));
    console.log('Traffic Knowledge Base Initialization Complete!');
    console.log('='.repeat(60));
    console.log('\nKnowledge Base Stats:');
    console.log(`  - Total documents: ${insertedIds.length}`);
    console.log(`  - Categories: traffic_congestion_hotspots, traffic_rush_hour_patterns, etc.`);
    console.log(`  - Embedding dimensions: 768`);
    console.log(`  - Model: text-embedding-004`);
    console.log('\nYou can now use RAG for traffic-aware route optimization!');
    console.log('\nExample query:');
    console.log('  const relevantDocs = await ctx.runQuery("knowledge_docs:searchSimilarDocs", {');
    console.log('    queryEmbedding: await generateEmbedding("EDSA traffic during rush hour"),');
    console.log('    category: "traffic_congestion_hotspots",');
    console.log('    limit: 5');
    console.log('  });');

  } catch (error) {
    console.error('\n❌ Failed to insert documents:', error);
    process.exit(1);
  }
}

// Run initialization
initializeTrafficKnowledge().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
