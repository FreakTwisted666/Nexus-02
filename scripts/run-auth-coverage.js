#!/usr/bin/env node

/**
 * Auth Module Coverage Runner
 *
 * This script runs the auth test suite with coverage reporting.
 *
 * Usage:
 *   node scripts/run-auth-coverage.js
 */

const { spawn } = require('child_process');
const path = require('path');

const TEST_PATTERN = 'convex/**/__tests__/**/*.test.ts';
const INCLUDE_PATTERN = 'convex/lib/auth.ts';

console.log('📊 NEXUS Auth Module Coverage Runner');
console.log('=====================================\n');

const vitestArgs = [
  'run',
  '--coverage',
  TEST_PATTERN,
  '--reporter=verbose',
];

// Set environment variables for coverage filtering
process.env.VITEST_COVERAGE_INCLUDE = INCLUDE_PATTERN;

console.log(`🚀 Running vitest with coverage for: ${INCLUDE_PATTERN}\n`);

const vitestProcess = spawn('npx', ['vitest', ...vitestArgs], {
  cwd: path.join(__dirname, '..'),
  stdio: 'inherit',
  shell: true,
  env: {
    ...process.env,
    VITEST_COVERAGE_INCLUDE: INCLUDE_PATTERN,
  },
});

vitestProcess.on('close', (code) => {
  if (code === 0) {
    console.log('\n✅ Coverage report generated!');
    console.log('📈 Report available at: coverage/index.html');
  } else {
    console.error('\n❌ Coverage generation failed!');
    process.exit(1);
  }
});

vitestProcess.on('error', (error) => {
  console.error('❌ Failed to start coverage process:', error);
  process.exit(1);
});
