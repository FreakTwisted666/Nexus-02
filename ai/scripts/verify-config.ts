#!/usr/bin/env tsx

/**
 * Genkit Configuration Verification Script
 *
 * This script verifies that the Genkit configuration is correctly set up.
 * Run with: npx tsx scripts/verify-config.ts
 */

import * as dotenv from 'dotenv';

import { getConfigStatus, validateApiKeyFormat, ai, models } from '../genkit.config';

// Load environment variables
dotenv.config();

console.log('='.repeat(60));
console.log('NEXUS AI Module - Configuration Verification');
console.log('='.repeat(60));
console.log();

let hasErrors = false;
let hasWarnings = false;

/**
 * Check function
 */
function check(name: string, condition: boolean, message: string, isWarning = false) {
  const icon = condition ? '✓' : isWarning ? '⚠' : '✗';
  const color = condition ? '\x1b[32m' : isWarning ? '\x1b[33m' : '\x1b[31m';
  const reset = '\x1b[0m';

  console.log(`${color}${icon}\x1b[0m ${name}`);

  if (!condition) {
    console.log(`  ${message}`);
    if (isWarning) {
      hasWarnings = true;
    } else {
      hasErrors = true;
    }
  }
}

// 1. Check environment variables
console.log('Environment Variables:');
console.log('-'.repeat(60));

check(
  'GEMINI_API_KEY',
  !!process.env.GEMINI_API_KEY,
  'Missing GEMINI_API_KEY in environment'
);

if (process.env.GEMINI_API_KEY) {
  check(
    'GEMINI_API_KEY Format',
    validateApiKeyFormat(process.env.GEMINI_API_KEY),
    'Invalid GEMINI_API_KEY format (should start with "AIza")'
  );
}

check(
  'FIREBASE_PROJECT_ID',
  !!process.env.FIREBASE_PROJECT_ID,
  'Missing FIREBASE_PROJECT_ID in environment'
);

check(
  'OPENAI_API_KEY',
  !process.env.OPENAI_API_KEY || validateApiKeyFormat(process.env.OPENAI_API_KEY),
  'OPENAI_API_KEY format invalid (should start with "sk-")',
  true
);

console.log();

// 2. Check configuration status
console.log('Configuration Status:');
console.log('-'.repeat(60));

try {
  const config = getConfigStatus();
  console.log(JSON.stringify(config, null, 2));
  console.log();

  check(
    'Environment',
    ['development', 'production', 'test'].includes(config.environment),
    `Invalid NODE_ENV: ${config.environment}`
  );

  check(
    'Firebase Project ID',
    !!config.firebaseProjectId,
    'Firebase project ID not configured'
  );

  check(
    'Gemini Configured',
    config.geminiConfigured,
    'Gemini API key not configured'
  );

  check(
    'Telemetry Enabled',
    config.telemetryEnabled !== false,
    'Telemetry is disabled',
    true
  );

} catch (error) {
  check(
    'Configuration Status',
    false,
    `Failed to get config status: ${error instanceof Error ? error.message : String(error)}`
  );
}

console.log();

// 3. Check model configuration
console.log('Model Configuration:');
console.log('-'.repeat(60));

check(
  'Primary Model',
  !!models.primary,
  'Primary model not configured'
);

check(
  'Pro Model',
  !!models.pro,
  'Pro model not configured'
);

check(
  'Fallback Model',
  !!models.fallback,
  'Fallback model not configured'
);

console.log();

// 4. Check dependencies
console.log('Dependencies:');
console.log('-'.repeat(60));

try {
  // Check if genkit is installed
  const genkitVersion = require('genkit/package.json').version;
  check(
    'Genkit Installed',
    !!genkitVersion,
    'Genkit not installed'
  );
  console.log(`  Version: ${genkitVersion}`);

  // Check if google-genai plugin is installed
  const googleGenaiVersion = require('@genkit-ai/google-genai/package.json').version;
  check(
    'Google GenAI Plugin',
    !!googleGenaiVersion,
    'Google GenAI plugin not installed'
  );
  console.log(`  Version: ${googleGenaiVersion}`);

  // Check if firebase plugin is installed
  const firebaseVersion = require('@genkit-ai/firebase/package.json').version;
  check(
    'Firebase Plugin',
    !!firebaseVersion,
    'Firebase plugin not installed'
  );
  console.log(`  Version: ${firebaseVersion}`);

  // Check if dotprompt plugin is installed
  const dotpromptVersion = require('@genkit-ai/dotprompt/package.json').version;
  check(
    'DotPrompt Plugin',
    !!dotpromptVersion,
    'DotPrompt plugin not installed'
  );
  console.log(`  Version: ${dotpromptVersion}`);

} catch (error) {
  check(
    'Dependencies',
    false,
    `Failed to check dependencies: ${error instanceof Error ? error.message : String(error)}`
  );
}

console.log();

// 5. Check file structure
console.log('File Structure:');
console.log('-'.repeat(60));

const fs = require('fs');
const path = require('path');

const requiredFiles = [
  'genkit.config.ts',
  'package.json',
  'tsconfig.json',
  '.env.example',
  'README.md',
];

const requiredDirs = [
  'flows',
  'tools',
  'prompts',
  'rag',
  'lib',
];

requiredFiles.forEach(file => {
  const filePath = path.join(__dirname, '..', file);
  check(
    `${file} exists`,
    fs.existsSync(filePath),
    `Missing required file: ${file}`
  );
});

requiredDirs.forEach(dir => {
  const dirPath = path.join(__dirname, '..', dir);
  check(
    `${dir}/ exists`,
    fs.existsSync(dirPath),
    `Missing required directory: ${dir}`
  );
});

console.log();

// 6. Summary
console.log('='.repeat(60));
console.log('Verification Summary');
console.log('='.repeat(60));

if (hasErrors) {
  console.log('\x1b[31m✗ FAILED\x1b[0m - Configuration has errors that must be fixed');
  console.log();
  console.log('Please fix the errors above before proceeding.');
  process.exit(1);
} else if (hasWarnings) {
  console.log('\x1b[33m⚠ PASSED WITH WARNINGS\x1b[0m - Configuration is usable but has warnings');
  console.log();
  console.log('Consider addressing the warnings for optimal performance.');
  process.exit(0);
} else {
  console.log('\x1b[32m✓ PASSED\x1b[0m - Configuration is correct and ready to use');
  console.log();
  console.log('Next steps:');
  console.log('  1. Start the Genkit DevUI: npm run genkit:dev');
  console.log('  2. Access DevUI at: http://localhost:4000');
  console.log('  3. Create your first flow in the flows/ directory');
  process.exit(0);
}
