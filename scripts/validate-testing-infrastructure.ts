/**
 * NEXUS Testing Infrastructure Validation Script
 *
 * This script validates that all testing infrastructure components
 * are properly configured and working.
 *
 * USAGE:
 *   npx tsx scripts/validate-testing-infrastructure.ts
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

interface ValidationResult {
  category: string;
  item: string;
  status: 'pass' | 'fail' | 'warn';
  message: string;
}

const results: ValidationResult[] = [];

function check(category: string, item: string, condition: boolean, message: string) {
  results.push({
    category,
    item,
    status: condition ? 'pass' : 'fail',
    message: condition ? `✓ ${message}` : `✗ ${message}`,
  });
}

function warn(category: string, item: string, condition: boolean, message: string) {
  results.push({
    category,
    item,
    status: condition ? 'pass' : 'warn',
    message: condition ? `✓ ${message}` : `⚠ ${message}`,
  });
}

console.log('🔍 Validating NEXUS Testing Infrastructure...\n');

// ============================================================================
// ROOT CONFIGURATION
// ============================================================================

console.log('📋 Checking Root Configuration...');

const rootVitestConfig = existsSync(join(process.cwd(), 'vitest.config.ts'));
check('Root Config', 'vitest.config.ts', rootVitestConfig, 'Root Vitest config exists');

const vitestProjectsConfig = existsSync(join(process.cwd(), 'vitest.projects.ts'));
check('Root Config', 'vitest.projects.ts', vitestProjectsConfig, 'Vitest projects config exists');

const c8rcConfig = existsSync(join(process.cwd(), '.c8rc.json'));
check('Root Config', '.c8rc.json', c8rcConfig, 'Coverage config exists');

if (c8rcConfig) {
  const c8rc = JSON.parse(readFileSync(join(process.cwd(), '.c8rc.json'), 'utf-8'));
  check('Root Config', 'Coverage thresholds', c8rc.thresholds.lines === 80, 'Coverage threshold is 80%');
  check('Root Config', 'Coverage reporters', c8rc.reporter.includes('lcov'), 'LCOV reporter configured');
}

// ============================================================================
// TEST UTILITIES
// ============================================================================

console.log('\n📋 Checking Test Utilities...');

const testUtilsSetup = existsSync(join(process.cwd(), 'test-utils', 'setup.ts'));
check('Test Utils', 'test-utils/setup.ts', testUtilsSetup, 'Global test setup exists');

const convexTestHelpers = existsSync(join(process.cwd(), 'convex', '__tests__', 'testHelpers.ts'));
check('Test Utils', 'convex/__tests__/testHelpers.ts', convexTestHelpers, 'Convex test helpers exist');

const convexTestSetup = existsSync(join(process.cwd(), 'convex', '__tests__', 'setup.ts'));
check('Test Utils', 'convex/__tests__/setup.ts', convexTestSetup, 'Convex test setup exists');

const aiTestSetup = existsSync(join(process.cwd(), 'ai', '__tests__', 'setup.ts'));
check('Test Utils', 'ai/__tests__/setup.ts', aiTestSetup, 'AI test setup exists');

// ============================================================================
// FIXTURES
// ============================================================================

console.log('\n📋 Checking Test Fixtures...');

const userFixtures = existsSync(join(process.cwd(), 'convex', '__tests__', 'fixtures', 'users.fixture.ts'));
check('Fixtures', 'convex/__tests__/fixtures/users.fixture.ts', userFixtures, 'User fixtures exist');

const companyFixtures = existsSync(join(process.cwd(), 'convex', '__tests__', 'fixtures', 'companies.fixture.ts'));
check('Fixtures', 'convex/__tests__/fixtures/companies.fixture.ts', companyFixtures, 'Company fixtures exist');

const shipmentFixtures = existsSync(join(process.cwd(), 'convex', '__tests__', 'fixtures', 'shipments.fixture.ts'));
check('Fixtures', 'convex/__tests__/fixtures/shipments.fixture.ts', shipmentFixtures, 'Shipment fixtures exist');

const gpsFixtures = existsSync(join(process.cwd(), 'convex', '__tests__', 'fixtures', 'gpsLogs.fixture.ts'));
check('Fixtures', 'convex/__tests__/fixtures/gpsLogs.fixture.ts', gpsFixtures, 'GPS log fixtures exist');

const dispatchFixtures = existsSync(join(process.cwd(), 'ai', '__tests__', 'fixtures', 'dispatchScenarios.fixture.ts'));
check('Fixtures', 'ai/__tests__/fixtures/dispatchScenarios.fixture.ts', dispatchFixtures, 'Dispatch scenario fixtures exist');

// ============================================================================
// VITEST CONFIGS
// ============================================================================

console.log('\n📋 Checking Vitest Configurations...');

const convexVitestConfig = existsSync(join(process.cwd(), 'convex', 'vitest.config.ts'));
check('Vitest Configs', 'convex/vitest.config.ts', convexVitestConfig, 'Convex Vitest config exists');

const aiVitestConfig = existsSync(join(process.cwd(), 'ai', 'vitest.config.ts'));
check('Vitest Configs', 'ai/vitest.config.ts', aiVitestConfig, 'AI Vitest config exists');

const managerVitestConfig = existsSync(join(process.cwd(), 'apps', 'manager', 'vitest.config.ts'));
check('Vitest Configs', 'apps/manager/vitest.config.ts', managerVitestConfig, 'Manager Vitest config exists');

const driverVitestConfig = existsSync(join(process.cwd(), 'apps', 'driver', 'vitest.config.ts'));
check('Vitest Configs', 'apps/driver/vitest.config.ts', driverVitestConfig, 'Driver Vitest config exists');

// ============================================================================
// QUALITY GATES
// ============================================================================

console.log('\n📋 Checking Quality Gates...');

const huskyPreCommit = existsSync(join(process.cwd(), '.husky', 'pre-commit'));
check('Quality Gates', '.husky/pre-commit', huskyPreCommit, 'Pre-commit hook exists');

const huskyPrePush = existsSync(join(process.cwd(), '.husky', 'pre-push'));
check('Quality Gates', '.husky/pre-push', huskyPrePush, 'Pre-push hook exists');

const githubTestWorkflow = existsSync(join(process.cwd(), '.github', 'workflows', 'test.yml'));
check('Quality Gates', '.github/workflows/test.yml', githubTestWorkflow, 'GitHub test workflow exists');

const githubCIWorkflow = existsSync(join(process.cwd(), '.github', 'workflows', 'ci.yml'));
check('Quality Gates', '.github/workflows/ci.yml', githubCIWorkflow, 'GitHub CI workflow exists');

// ============================================================================
// PACKAGE.JSON SCRIPTS
// ============================================================================

console.log('\n📋 Checking Package.json Scripts...');

const packageJson = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf-8'));

const hasTestScript = packageJson.scripts && typeof packageJson.scripts.test === 'string';
warn('Scripts', 'test', hasTestScript, 'Root test script exists');

const hasCoverageScript = packageJson.scripts && typeof packageJson.scripts['test:coverage'] === 'string';
warn('Scripts', 'test:coverage', hasCoverageScript, 'Coverage script exists');

const hasE2EScripts = packageJson.scripts && typeof packageJson.scripts['test:e2e:ios'] === 'string';
warn('Scripts', 'test:e2e:ios', hasE2EScripts, 'E2E test scripts exist');

// ============================================================================
// DOCUMENTATION
// ============================================================================

console.log('\n📋 Checking Documentation...');

const testingDocs = existsSync(join(process.cwd(), 'docs', 'TESTING_INFRASTRUCTURE.md'));
check('Documentation', 'docs/TESTING_INFRASTRUCTURE.md', testingDocs, 'Testing documentation exists');

// ============================================================================
// SUMMARY
// ============================================================================

console.log('\n' + '='.repeat(80));
console.log('📊 VALIDATION SUMMARY');
console.log('='.repeat(80) + '\n');

const byCategory: Record<string, ValidationResult[]> = {};
results.forEach((result) => {
  if (!byCategory[result.category]) {
    byCategory[result.category] = [];
  }
  byCategory[result.category].push(result);
});

Object.keys(byCategory).forEach((category) => {
  console.log(`\n${category}:`);
  byCategory[category].forEach((result) => {
    console.log(`  ${result.message}`);
  });
});

const passCount = results.filter((r) => r.status === 'pass').length;
const failCount = results.filter((r) => r.status === 'fail').length;
const warnCount = results.filter((r) => r.status === 'warn').length;
const totalCount = results.length;

console.log('\n' + '='.repeat(80));
console.log(`Total: ${totalCount} | ✓ Pass: ${passCount} | ✗ Fail: ${failCount} | ⚠ Warn: ${warnCount}`);
console.log('='.repeat(80));

if (failCount === 0) {
  console.log('\n✅ All critical components are configured!\n');
  process.exit(0);
} else {
  console.log('\n❌ Some components are missing. Please review the failures above.\n');
  process.exit(1);
}
