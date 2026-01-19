/**
 * Simple test runner script for auth tests
 * This is a fallback if vitest has issues
 */

console.log('🧪 Auth Module Test Runner');
console.log('================================\n');

// Test imports
try {
  await import('../convex/lib/__tests__/auth.test.ts');
  console.log('✅ Tests loaded successfully');
} catch (error) {
  console.error('❌ Failed to load tests:', error);
  process.exit(1);
}

console.log('\n📊 Running tests with vitest...');
console.log('Use: npx vitest run convex/lib/__tests__/auth.test.ts');
