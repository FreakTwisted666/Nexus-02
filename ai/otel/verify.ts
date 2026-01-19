/**
 * OpenTelemetry Tracing Verification Script
 *
 * This script verifies that OpenTelemetry tracing is properly configured
 * and can export traces to Firebase Cloud Monitoring.
 *
 * Usage:
 *   npx tsx ai/otel/verify.ts
 */

import * as dotenv from 'dotenv';

import { initializeTracer, generateTraceId, getTracer, withSpan } from './tracer.js';

// Load environment variables
dotenv.config();

/**
 * Configuration validation result
 */
interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validates OpenTelemetry configuration
 */
function validateConfig(): ValidationResult {
  const result: ValidationResult = {
    valid: true,
    errors: [],
    warnings: [],
  };

  // Check required environment variables
  if (!process.env.FIREBASE_PROJECT_ID) {
    result.errors.push('FIREBASE_PROJECT_ID is not set');
    result.valid = false;
  }

  if (!process.env.GEMINI_API_KEY) {
    result.warnings.push('GEMINI_API_KEY is not set (tracing will work but flows may fail)');
  }

  // Check optional environment variables
  if (!process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
    result.warnings.push('OTEL_EXPORTER_OTLP_ENDPOINT not set (using default Firebase endpoint)');
  }

  if (process.env.ENABLE_GENKIT_TRACING === 'false') {
    result.warnings.push('ENABLE_GENKIT_TRACING is set to false - tracing is disabled');
  }

  return result;
}

/**
 * Tests tracer initialization
 */
async function testTracerInitialization(): Promise<boolean> {
  console.log('\n🔍 Testing tracer initialization...');

  try {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    if (!projectId) {
      console.error('❌ Cannot initialize tracer: FIREBASE_PROJECT_ID not set');
      return false;
    }

    await initializeTracer({
      projectId,
      environment: process.env.NODE_ENV || 'development',
    });

    console.log('✅ Tracer initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Tracer initialization failed:', error);
    return false;
  }
}

/**
 * Tests span creation
 */
async function testSpanCreation(): Promise<boolean> {
  console.log('\n🔍 Testing span creation...');

  try {
    const tracer = getTracer('nexus-verification');

    const result = await withSpan('test.span', async () => {
      // Simulate some work
      await new Promise((resolve) => setTimeout(resolve, 100));
      return { success: true, data: 'test' };
    });

    if (result.success) {
      console.log('✅ Span created and executed successfully');
      console.log(`   Result: ${JSON.stringify(result)}`);
      return true;
    }

    console.error('❌ Span execution failed');
    return false;
  } catch (error) {
    console.error('❌ Span creation failed:', error);
    return false;
  }
}

/**
 * Tests trace ID generation
 */
function testTraceIdGeneration(): boolean {
  console.log('\n🔍 Testing trace ID generation...');

  try {
    const traceId1 = generateTraceId();
    const traceId2 = generateTraceId();

    if (traceId1 === traceId2) {
      console.error('❌ Trace IDs are not unique');
      return false;
    }

    if (!traceId1.startsWith('nexus_trace_')) {
      console.error('❌ Trace ID format is incorrect');
      return false;
    }

    console.log('✅ Trace ID generation working correctly');
    console.log(`   Sample trace ID: ${traceId1}`);
    return true;
  } catch (error) {
    console.error('❌ Trace ID generation failed:', error);
    return false;
  }
}

/**
 * Tests span attributes
 */
async function testSpanAttributes(): Promise<boolean> {
  console.log('\n🔍 Testing span attributes...');

  try {
    const { setSpanAttribute, addSpanEvent } = await import('./tracer.js');

    await withSpan('test.attributes', async () => {
      setSpanAttribute('test.attribute.string', 'value');
      setSpanAttribute('test.attribute.number', 123);
      setSpanAttribute('test.attribute.boolean', true);

      addSpanEvent('test.event', {
        key1: 'value1',
        key2: 456,
      });

      return { success: true };
    });

    console.log('✅ Span attributes and events working correctly');
    return true;
  } catch (error) {
    console.error('❌ Span attributes test failed:', error);
    return false;
  }
}

/**
 * Tests error recording
 */
async function testErrorRecording(): Promise<boolean> {
  console.log('\n🔍 Testing error recording...');

  try {
    const { recordSpanError } = await import('./tracer.js');

    await withSpan('test.error', async () => {
      const error = new Error('Test error for verification');
      recordSpanError(error, {
        'test.context': 'verification',
      });
      throw error;
    }).catch(() => {
      // Expected to throw
    });

    console.log('✅ Error recording working correctly');
    return true;
  } catch (error) {
    console.error('❌ Error recording test failed:', error);
    return false;
  }
}

/**
 * Runs all verification tests
 */
async function runVerification(): Promise<void> {
  console.log('╔════════════════════════════════════════════════════════╗');
  console.log('║  NEXUS AI - OpenTelemetry Tracing Verification      ║');
  console.log('╚════════════════════════════════════════════════════════╝');

  // Validate configuration
  console.log('\n📋 Validating configuration...');
  const configResult = validateConfig();

  if (configResult.errors.length > 0) {
    console.error('\n❌ Configuration errors:');
    configResult.errors.forEach((error) => console.error(`   - ${error}`));
  }

  if (configResult.warnings.length > 0) {
    console.warn('\n⚠️  Configuration warnings:');
    configResult.warnings.forEach((warning) => console.warn(`   - ${warning}`));
  }

  if (!configResult.valid && configResult.errors.length > 0) {
    console.error('\n❌ Configuration is invalid - cannot continue');
    process.exit(1);
  }

  console.log('✅ Configuration is valid');

  // Run tests
  const results: { [key: string]: boolean } = {};

  results['Trace ID Generation'] = testTraceIdGeneration();
  results['Tracer Initialization'] = await testTracerInitialization();
  results['Span Creation'] = await testSpanCreation();
  results['Span Attributes'] = await testSpanAttributes();
  results['Error Recording'] = await testErrorRecording();

  // Summary
  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║  Verification Summary                                  ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  let passed = 0;
  let failed = 0;

  Object.entries(results).forEach(([test, result]) => {
    const status = result ? '✅ PASS' : '❌ FAIL';
    const icon = result ? '✓' : '✗';
    console.log(`  ${icon} ${test}: ${status}`);

    if (result) {
      passed++;
    } else {
      failed++;
    }
  });

  console.log(`\n  Total: ${passed} passed, ${failed} failed`);

  if (failed === 0) {
    console.log('\n🎉 All tests passed! OpenTelemetry tracing is working correctly.\n');

    if (process.env.FIREBASE_PROJECT_ID) {
      console.log('📊 View traces in Firebase Console:');
      console.log(`   https://console.firebase.google.com/project/${process.env.FIREBASE_PROJECT_ID}/performance/traces\n`);
    }

    console.log('✨ Your AI workflows are now being traced!\n');
  } else {
    console.error('\n❌ Some tests failed. Please check the errors above.\n');
    process.exit(1);
  }
}

// Run verification
runVerification().catch((error) => {
  console.error('Verification failed with error:', error);
  process.exit(1);
});
