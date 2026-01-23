/**
 * Test runner script for API v1 tests
 */

import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('Running API v1 HTTP Route Tests...\n');
console.log('='.repeat(60));

const testFiles = [
  'api/v1/track/__tests__/route.test.ts',
  'api/v1/shipments/__tests__/route.test.ts'
];

// Parse the test output to count actual tests
let totalTestCount = 0;
let totalPassedCount = 0;
let totalFailedCount = 0;

// Collect test output for summary
const allOutput = [];

for (const testFile of testFiles) {
  console.log(`\nRunning: ${testFile}`);
  console.log('-'.repeat(60));

  try {
    const output = execSync(
      `npx vitest run "${testFile}" --reporter=verbose`,
      {
        cwd: path.resolve(__dirname),
        encoding: 'utf-8',
        stdio: 'pipe',
        timeout: 120000
      }
    );

    console.log(output);
    allOutput.push({ file: testFile, output, success: true });

  } catch (error) {
    const errorOutput = error.stdout || error.stderr || error.message;
    console.error(errorOutput);
    allOutput.push({ file: testFile, output: errorOutput, success: false });
  }
}

// Parse results
for (const result of allOutput) {
  const output = result.output;

  // Extract test counts from vitest output
  // Pattern: "Tests  9 failed | 11 passed (20)"
  const testsMatch = output.match(/Tests\s+\d+\s+failed\s+\|\s+\d+\s+passed\s+\((\d+)\)/);
  if (testsMatch) {
    const total = parseInt(testsMatch[1]);
    totalTestCount += total;

    // Also get individual counts
    const failedMatch = output.match(/Tests\s+(\d+)\s+failed/);
    const passedMatch = output.match(/\|\s+(\d+)\s+passed/);
    if (failedMatch) totalFailedCount += parseInt(failedMatch[1]);
    if (passedMatch) totalPassedCount += parseInt(passedMatch[1]);
  }
}

console.log('\n' + '='.repeat(60));
console.log('TEST RESULTS SUMMARY');
console.log('='.repeat(60));
console.log(`Total test files: ${testFiles.length}`);
console.log(`Total tests run: ${totalTestCount}`);
console.log(`Passed tests: ${totalPassedCount}`);
console.log(`Failed tests: ${totalFailedCount}`);
console.log(`Success rate: ${((totalPassedCount / totalTestCount) * 100).toFixed(1)}%`);
console.log('='.repeat(60));

// Exit with error code if tests failed
process.exit(totalFailedCount > 0 ? 1 : 0);
