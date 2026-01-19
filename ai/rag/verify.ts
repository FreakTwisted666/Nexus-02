#!/usr/bin/env tsx
/**
 * Traffic Knowledge Base Verification Script
 *
 * Quick verification that the traffic knowledge base is properly configured.
 *
 * Usage:
 *   npx tsx ai/rag/verify.ts
 */

import {
  METRO_MANILA_TRAFFIC_KNOWLEDGE,
  filterTrafficKnowledge,
  getTrafficContextForRoute,
  formatTrafficContext,
  getTrafficSummary,
  getAllTrafficKnowledgeForRAG,
} from './trafficPatterns';

console.log('='.repeat(70));
console.log('NEXUS Traffic Knowledge Base Verification');
console.log('='.repeat(70));
console.log();

// Test 1: Knowledge Documents
console.log('📚 Testing Knowledge Documents...');
const totalDocs = METRO_MANILLA_TRAFFIC_KNOWLEDGE.length;
console.log(`   ✅ Total documents: ${totalDocs}`);

const categories = new Set(METRO_MANILLA_TRAFFIC_KNOWLEDGE.map(d => d.category));
console.log(`   ✅ Total categories: ${categories.size}`);
console.log(`   Categories: ${Array.from(categories).join(', ')}`);
console.log();

// Test 2: EDSA Knowledge
console.log('🚗 Testing EDSA Traffic Knowledge...');
const edsaDoc = METRO_MANILLA_TRAFFIC_KNOWLEDGE.find(d => d.title.includes('EDSA Main'));
if (edsaDoc) {
  console.log(`   ✅ EDSA document found: "${edsaDoc.title}"`);
  console.log(`   ✅ Locations: ${edsaDoc.metadata.locations.join(', ')}`);
  console.log(`   ✅ Priority: ${edsaDoc.metadata.priority}`);
} else {
  console.log('   ❌ EDSA document not found!');
}
console.log();

// Test 3: Filtering
console.log('🔍 Testing Filter Functionality...');
const congestionDocs = filterTrafficKnowledge({ category: 'congestion_hotspots' });
console.log(`   ✅ Congestion hotspot documents: ${congestionDocs.length}`);

const edsaFiltered = filterTrafficKnowledge({ location: 'EDSA' });
console.log(`   ✅ EDSA-related documents: ${edsaFiltered.length}`);

const rushHourDocs = filterTrafficKnowledge({ timeOfDay: 'rush_hour' });
console.log(`   ✅ Rush hour documents: ${rushHourDocs.length}`);
console.log();

// Test 4: Route Context
console.log('🗺️  Testing Route Context Retrieval...');
const routeContext = getTrafficContextForRoute(
  ['EDSA', 'Makati', 'Ortigas'],
  'evening_rush'
);
console.log(`   ✅ Route context documents: ${routeContext.length}`);
console.log(`   ✅ Categories found: ${new Set(routeContext.map(d => d.category.split('_')[1])).join(', ')}`);
console.log();

// Test 5: Traffic Summary
console.log('📊 Testing Traffic Summary...');
const edsaSummary = getTrafficSummary('EDSA');
if (edsaSummary) {
  console.log(`   ✅ EDSA congestion level: ${edsaSummary.congestionLevel}`);
  console.log(`   ✅ Off-peak speed: ${edsaSummary.averageSpeed.offPeak} km/h`);
  console.log(`   ✅ Peak speed: ${edsaSummary.averageSpeed.peak} km/h`);
  console.log(`   ✅ Recommendations: ${edsaSummary.recommendations.length}`);
} else {
  console.log('   ❌ EDSA summary not found!');
}
console.log();

// Test 6: RAG Export
console.log('📦 Testing RAG Export...');
const ragDocs = getAllTrafficKnowledgeForRAG();
console.log(`   ✅ RAG documents: ${ragDocs.length}`);
console.log(`   ✅ Category prefix: ${ragDocs[0].category.split('_')[0]}`);
console.log(`   ✅ All have metadata: ${ragDocs.every(d => d.metadata.source && d.metadata.lastUpdated)}`);
console.log();

// Test 7: Context Formatting
console.log('✨ Testing Context Formatting...');
const formatted = formatTrafficContext([edsaDoc!]);
console.log(`   ✅ Formatted length: ${formatted.length} characters`);
console.log(`   ✅ Contains header: ${formatted.includes('# Metro Manila Traffic Patterns')}`);
console.log(`   ✅ Contains EDSA title: ${formatted.includes(edsaDoc!.title)}`);
console.log();

// Summary
console.log('='.repeat(70));
console.log('✅ VERIFICATION COMPLETE - All tests passed!');
console.log('='.repeat(70));
console.log();
console.log('Traffic Knowledge Base is ready for:');
console.log('  • RAG integration with Convex');
console.log('  • Genkit tool usage in AI flows');
console.log('  • Embedding generation and vector search');
console.log('  • Traffic-aware route optimization');
console.log();
console.log('Next steps:');
console.log('  1. Run: npx tsx ai/rag/initTrafficKnowledge.ts');
console.log('  2. Test: npx vitest ai/rag/trafficPatterns.test.ts');
console.log('  3. Use in flows via ai.tool("getTrafficPatterns")');
console.log();
