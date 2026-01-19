#!/usr/bin/env node

/**
 * All Auth Tests Runner
 *
 * This script runs all auth test suites.
 *
 * Usage:
 *   node scripts/run-all-auth-tests.js
 */

const { spawn } = require('child_process');
const path = require('path');

const TEST_FILES = [
  path.join(__dirname, '..', 'convex', 'lib', '__tests__', 'auth.test.ts'),
  path.join(__dirname, '..', 'convex', 'lib', '__tests__', 'rbac.test.ts'),
  path.join(__dirname, '..', 'convex', 'lib', '__tests__', 'auth-utils.test.ts'),
  path.join(__dirname, '..', 'convex', 'auth', '__tests__', 'requireCompanyShipment.test.ts'),
];

console.log('🧪 NEXUS Complete Auth Test Suite Runner');
console.log('=========================================\n');
console.log(`Running ${TEST_FILES.length} test files...\n`);

const vitestArgs = ['run', ...TEST_FILES, '--reporter=verbose'];

console.log(`🚀 Running vitest with args: ${vitestArgs.join(' ')}\n`);

const vitestProcess = spawn('npx', ['vitest', ...vitestArgs], {
  cwd: path.join(__dirname, '..'),
  stdio: 'inherit',
  shell: true,
});

vitestProcess.on('close', (code) => {
  if (code === 0) {
    console.log('\n✅ All auth tests passed!');
  } else {
    console.error('\n❌ Some auth tests failed!');
    process.exit(1);
  }
});

vitestProcess.on('error', (error) => {
  console.error('❌ Failed to start test process:', error);
  process.exit(1);
});
