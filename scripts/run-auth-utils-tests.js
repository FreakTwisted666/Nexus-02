#!/usr/bin/env node

/**
 * Auth Utils Test Runner
 *
 * This script runs the auth utility functions test suite.
 *
 * Usage:
 *   node scripts/run-auth-utils-tests.js
 */

const { spawn } = require('child_process');
const path = require('path');

const TEST_FILE = path.join(__dirname, '..', 'convex', 'lib', '__tests__', 'auth-utils.test.ts');

console.log('🧪 NEXUS Auth Utility Functions Test Runner');
console.log('============================================\n');

const vitestArgs = ['run', TEST_FILE, '--reporter=verbose'];

console.log(`🚀 Running vitest with args: ${vitestArgs.join(' ')}\n`);

const vitestProcess = spawn('npx', ['vitest', ...vitestArgs], {
  cwd: path.join(__dirname, '..'),
  stdio: 'inherit',
  shell: true,
});

vitestProcess.on('close', (code) => {
  if (code === 0) {
    console.log('\n✅ All auth utility tests passed!');
  } else {
    console.error('\n❌ Auth utility tests failed!');
    process.exit(1);
  }
});

vitestProcess.on('error', (error) => {
  console.error('❌ Failed to start test process:', error);
  process.exit(1);
});
