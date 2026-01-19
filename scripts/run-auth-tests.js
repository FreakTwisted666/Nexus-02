#!/usr/bin/env node

/**
 * Auth Module Test Runner
 *
 * This script runs the comprehensive auth test suite and generates
 * a coverage report.
 *
 * Usage:
 *   node scripts/run-auth-tests.js
 *   node scripts/run-auth-tests.js --watch
 *   node scripts/run-auth-tests.js --coverage
 */

const { spawn } = require('child_process');
const path = require('path');

const TEST_FILE = path.join(__dirname, '..', 'convex', 'lib', '__tests__', 'auth.test.ts');

const args = process.argv.slice(2);
const isWatch = args.includes('--watch');
const isCoverage = args.includes('--coverage');

console.log('🧪 NEXUS Authentication & Security Test Runner');
console.log('===============================================\n');

const vitestArgs = [];

if (isWatch) {
  vitestArgs.push('watch');
  console.log('📺 Running in watch mode...\n');
} else {
  vitestArgs.push('run');
}

if (isCoverage) {
  vitestArgs.push('--coverage');
  console.log('📊 Coverage report will be generated...\n');
}

vitestArgs.push(TEST_FILE);
vitestArgs.push('--reporter=verbose');

console.log(`🚀 Running vitest with args: ${vitestArgs.join(' ')}\n`);

const vitestProcess = spawn('npx', ['vitest', ...vitestArgs], {
  cwd: path.join(__dirname, '..'),
  stdio: 'inherit',
  shell: true,
});

vitestProcess.on('close', (code) => {
  if (code === 0) {
    console.log('\n✅ All tests passed!');

    if (isCoverage) {
      console.log('📈 Coverage report available at: coverage/index.html');
    }
  } else {
    console.error('\n❌ Tests failed!');
    process.exit(1);
  }
});

vitestProcess.on('error', (error) => {
  console.error('❌ Failed to start test process:', error);
  process.exit(1);
});
