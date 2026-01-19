#!/usr/bin/env node

/**
 * Shipment Auth Test Runner
 *
 * This script runs the requireCompanyShipment test suite.
 *
 * Usage:
 *   node scripts/run-shipment-auth-tests.js
 */

const { spawn } = require('child_process');
const path = require('path');

const TEST_FILE = path.join(__dirname, '..', 'convex', 'auth', '__tests__', 'requireCompanyShipment.test.ts');

console.log('🧪 NEXUS Shipment Authentication Test Runner');
console.log('=============================================\n');

const vitestArgs = ['run', TEST_FILE, '--reporter=verbose'];

console.log(`🚀 Running vitest with args: ${vitestArgs.join(' ')}\n`);

const vitestProcess = spawn('npx', ['vitest', ...vitestArgs], {
  cwd: path.join(__dirname, '..'),
  stdio: 'inherit',
  shell: true,
});

vitestProcess.on('close', (code) => {
  if (code === 0) {
    console.log('\n✅ All shipment auth tests passed!');
  } else {
    console.error('\n❌ Shipment auth tests failed!');
    process.exit(1);
  }
});

vitestProcess.on('error', (error) => {
  console.error('❌ Failed to start test process:', error);
  process.exit(1);
});
