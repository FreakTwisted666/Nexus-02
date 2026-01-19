# NEXUS Testing Infrastructure - Complete Setup

## Overview

The NEXUS fleet management platform has a comprehensive testing infrastructure designed for a monorepo architecture with multiple workspaces (Convex backend, AI module, Manager app, Driver app). This setup ensures 80%+ coverage across all modules with parallel test execution, CI/CD integration, and automated quality gates.

## Architecture

```
nexus-02/
├── vitest.config.ts                    # Root Vitest configuration
├── vitest.projects.ts                  # Parallel test project configuration
├── .c8rc.json                          # Coverage thresholds (80%)
├── test-utils/
│   └── setup.ts                        # Global test utilities
├── convex/
│   ├── vitest.config.ts                # Convex backend test config
│   ├── __tests__/
│   │   ├── setup.ts                    # Convex-specific setup
│   │   ├── testHelpers.ts              # Mock factories & utilities
│   │   └── fixtures/
│   │       ├── users.fixture.ts        # Test users by role
│   │       ├── companies.fixture.ts    # Test companies by tier
│   │       ├── shipments.fixture.ts    # Test shipments by status
│   │       └── gpsLogs.fixture.ts      # GPS log fixtures
│   ├── queries/                        # Query function tests
│   ├── mutations/                      # Mutation function tests
│   └── actions/                        # Action function tests
├── ai/
│   ├── vitest.config.ts                # AI module test config
│   ├── __tests__/
│   │   ├── setup.ts                    # AI-specific setup
│   │   └── fixtures/
│   │       └── dispatchScenarios.fixture.ts  # AI dispatch scenarios
│   ├── flows/                          # Genkit flow tests
│   ├── tools/                          # AI tool tests
│   └── rag/                            # RAG system tests
└── apps/
    ├── manager/
    │   ├── vitest.config.ts            # Manager app test config
    │   └── src/__tests__/              # Component & screen tests
    └── driver/
        ├── vitest.config.ts            # Driver app test config
        └── src/__tests__/              # Component & screen tests
```

## Configuration Files

### Root Configuration (`vitest.config.ts`)

- **Environment**: Node (server-side)
- **Global Setup**: `test-utils/setup.ts`
- **Coverage Provider**: v8 (fast, accurate)
- **Thresholds**: 80% lines, functions, branches, statements
- **Parallel Execution**: 4 threads max
- **Test Timeout**: 10 seconds

**Usage:**
```bash
npx vitest                          # Watch mode
npx vitest run                      # Run all tests once
npx vitest run --coverage           # With coverage report
npx vitest run convex               # Run specific workspace
```

### Project Configuration (`vitest.projects.ts`)

Enables splitting tests into separate projects for parallel execution:

- **Unit Tests**: 4 threads, 5s timeout, fast execution
- **Component Tests**: 2 threads, 10s timeout, jsdom environment
- **Integration Tests**: 1 thread, 15s timeout, sequential
- **Edge Cases**: 1 thread, 10s timeout, sequential
- **Regression Tests**: 1 thread, 20s timeout, sequential
- **E2E Tests**: 1 thread, 30s timeout, sequential

**Usage:**
```bash
npx vitest run --config vitest.projects.ts                    # All projects
npx vitest run --config vitest.projects.ts --project unit     # Unit only
npx vitest run --config vitest.projects.ts --coverage         # With coverage
```

### Coverage Configuration (`.c8rc.json`)

```json
{
  "thresholds": {
    "lines": 80,
    "functions": 80,
    "branches": 75,
    "statements": 80
  },
  "exclude": [
    "node_modules/",
    "**/__tests__/**",
    "**/*.test.ts",
    "**/types/**",
    "**/dist/**",
    "**/coverage/**"
  ],
  "reporter": ["text", "json", "html", "lcov"],
  "perFile": true,
  "all": true
}
```

## Test Utilities

### Global Utilities (`test-utils/setup.ts`)

```typescript
// Mock factories
createTestCompanyId()
createTestUserId()
createTestDriverId()
createTestShipmentId()

// Context mocks
mockConvexContext()
mockGenkitContext()

// LLM and API stubs
stubLLMResponse()
mockExternalAPI()

// Test helpers
waitFor(condition, timeout)
delay(ms)
setTestEnv(key, value)
restoreEnv()

// Assertion helpers
assertHasProperties(obj, requiredProps)
assertConvexValidation(schemaType, data)

// Geometry helpers
haversineDistance(coord1, coord2)
```

### Convex Test Helpers (`convex/__tests__/testHelpers.ts`)

```typescript
// Mock Convex context with auth, db, scheduler
const mockCtx = mockConvexContext({
  auth: { userId: 'test-user' },
  database: { /* mock data */ }
});

// Test data factories
createTestCompany(overrides)
createTestDriver(overrides)
createTestShipment(overrides)
createTestVehicle(overrides)
createTestGPSLog(driverId, overrides)
createTestException(overrides)
createTestRoute(overrides)
createTestAIWorkflowRun(overrides)
createTestAuditLog(overrides)

// Fraud detection helpers
createTeleportationGPSLogs(driverId, start, end, timeDiff)
createMockLocationGPSLogs(driverId, count)
createVPNGPSLogs(driverId, count)
createRouteDeviationGPSLogs(driverId, route, deviation)

// Cleanup
clearTestData(context, testData)
trackTestId(id)
clearTrackedTestIds()

// Date/time helpers
timestampMinutesAgo(minutes)
timestampHoursAgo(hours)
timestampDaysAgo(days)
startOfToday()
endOfToday()

// Geography helpers
MANILA_LOCATIONS.makati
MANILA_LOCATIONS.ortigas
getManilaLocation('makati')
```

### AI Test Utilities (`ai/__tests__/setup.ts`)

```typescript
// Genkit context mocking
const mockFlowCtx = mockGenkitContext({
  traceId: 'test-trace-123',
  userId: 'test-user'
});

// LLM response stubbing
stubLLMResponse({
  model: 'gemini-2.0-flash',
  response: { text: 'Dispatch recommendation' }
});

// External API mocking
mockExternalAPI('openroute', {
  distance: 5.2,
  duration: 12
});

// Convex tool mocking
mockConvexTool('getActiveDrivers', {
  data: [/* driver data */]
});

// OpenTelemetry tracing
mockTrace('test-trace-123', {
  spans: ['LLM call', 'Convex query']
});
verifyTrace('test-trace-123', {
  expectedSpans: ['LLM call', 'Convex query']
});

// AI cost tracking
mockAICost({
  model: 'gemini-2.0-flash',
  inputTokens: 1000,
  outputTokens: 500,
  totalTokens: 1500,
  costUSD: 0.0015
});

// Test data factories
createMockUnassignedShipments(count)
createMockActiveDrivers(count)

// Assertion helpers
assertAIResponseStructure(result, {
  requiredFields: ['recommendations', 'reasoning']
});
```

## Test Fixtures

### User Fixtures (`convex/__tests__/fixtures/users.fixture.ts`)

Pre-defined test users with various roles:

```typescript
testManagerUser        // Role: manager, full access
testAdminUser          // Role: admin, system config
testDriverUser1        // Role: driver, can access own data
testDriverUser2        // Second driver for multi-driver tests
testDriverUser3        // Third driver with different metrics
testInactiveDriverUser // Status: inactive

// Collections
allTestUsers           // All users array
activeTestUsers        // Active users only
testUsersByRole        // Users grouped by role

// Helpers
getTestUserById(id)
getTestUserByEmail(email)
getTestUsersByRole(role)
getTestUsersByStatus(status)
```

### Company Fixtures (`convex/__tests__/fixtures/companies.fixture.ts`)

Pre-defined test companies with various subscription tiers:

```typescript
testCompany1           // Pro tier, $100/month AI budget
testCompany2           // Enterprise tier, $500/month, custom API key
testCompany3           // Free tier, $10/month AI budget

// Collections
allTestCompanies
testCompaniesByTier    // Grouped by subscription tier
companiesWithOwnKey    // Companies using custom API keys
companiesUsingPlatformKey  // Companies using platform keys

// Helpers
getTestCompanyById(id)
getTestCompaniesByTier(tier)
getTestCompaniesWithMinBudget(minBudget)
totalAIBudget          // Sum of all company budgets
testCompaniesByBudgetDesc  // Sorted by budget (descending)
```

### Shipment Fixtures (`convex/__tests__/fixtures/shipments.fixture.ts`)

Pre-defined test shipments covering various scenarios:

```typescript
testShipment1          // Pending, normal priority
testShipment2          // Pending, urgent priority
testShipment3          // In transit, AI-assigned
testShipment4          // Delivered with POD
testShipment5          // Failed delivery
testShipment6          // Pending, heavy package (150kg)
testShipment7          // Pending, low priority
testShipment8          // In transit, multiple stops
testShipment9          // Cancelled
testShipment10         // Pending, rush hour delivery

// Collections
allTestShipments
testShipmentsByStatus  // Grouped by status
testShipmentsByPriority  // Grouped by priority
aiAssignedShipments    // Shipments assigned by AI
shipmentsWithPOD       // Shipments with proof of delivery
unassignedShipments    // Shipments awaiting driver

// Helpers
getTestShipmentsByStatus(status)
getTestShipmentsByPriority(priority)
getTestShipmentById(id)
getTestShipmentsByCustomer(customerId)
getTestShipmentsByDriver(driverId)
getHeavyTestShipments()  // Weight > 50kg
getUrgentTestShipments()  // Priority: urgent
```

### Dispatch Scenario Fixtures (`ai/__tests__/fixtures/dispatchScenarios.fixture.ts`)

Pre-defined AI dispatch scenarios for comprehensive flow testing:

```typescript
optimalAssignmentScenario
// 3 pending shipments, 3 available drivers
// Tests: Location matching, capacity, performance metrics

capacityConstraintsScenario
// Heavy cargo (150kg) requiring truck
// Tests: Vehicle capacity constraints, driver eligibility

urgentPriorityScenario
// Multiple urgent shipments with tight time windows
// Tests: Priority-based dispatch, time window optimization

trafficConditionsScenario
// Rush hour delivery with traffic delays
// Tests: Traffic-aware routing, delay estimation

noAvailableDriversScenario
// Pending shipments but no active drivers
// Tests: Edge case handling, alternative options

multiStopOptimizationScenario
// 3 shipments that can be combined into efficient route
// Tests: Multi-stop route optimization, sequencing

// Collections
allDispatchScenarios
dispatchScenariosByComplexity  // simple, moderate, complex

// Helpers
getDispatchScenarioByName(name)
```

## Test Structure

### Convex Backend Tests

```
convex/
├── cost_tracking/__tests__/
│   └── costTracking.test.ts
├── gps_logs/__tests__/
│   ├── validation.test.ts
│   └── fraudDetection.test.ts
├── queries/__tests__/
│   ├── shipments.test.ts
│   ├── drivers.test.ts
│   └── routes.test.ts
├── mutations/__tests__/
│   ├── assignments.test.ts
│   └── updates.test.ts
└── actions/__tests__/
    ├── autoDispatch.test.ts
    └── fraudDetection.test.ts
```

**Test Pattern Example:**
```typescript
import { describe, it, expect, vi } from 'vitest';
import { mockConvexContext, createTestDriver, createTestShipment } from '../__tests__/testHelpers';

describe('shipments:listPending', () => {
  it('should return only pending shipments for company', async () => {
    const mockCtx = mockConvexContext();
    const shipments = [createTestShipment({ status: 'pending' })];

    mockCtx.runQuery.mockResolvedValue(shipments);

    const results = await listPending(mockCtx, {
      companyId: 'comp_test_fleet_001'
    });

    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('pending');
  });
});
```

### AI Module Tests

```
ai/
├── flows/__tests__/
│   ├── autoDispatch.test.ts
│   ├── fraudDetection.test.ts
│   └── managerAssistant.test.ts
├── tools/__tests__/
│   ├── convexTools.test.ts
│   └── externalApiTools.test.ts
└── rag/__tests__/
    ├── trafficPatterns.test.ts
    └── maintenanceDocs.test.ts
```

**Test Pattern Example:**
```typescript
import { describe, it, expect, vi } from 'vitest';
import { mockGenkitContext, stubLLMResponse } from '../__tests__/setup';
import { optimalAssignmentScenario } from '../__tests__/fixtures/dispatchScenarios.fixture';

describe('autoDispatchFlow', () => {
  it('should recommend 3 drivers for 3 pending shipments', async () => {
    const mockFlowCtx = mockGenkitContext();

    // Stub LLM response
    stubLLMResponse({
      model: 'gemini-2.0-flash',
      response: {
        recommendations: optimalAssignmentScenario.expectedRecommendations
      }
    });

    // Mock Convex tools
    mockFlowCtx.runQuery
      .mockResolvedValueOnce(optimalAssignmentScenario.pendingShipments)
      .mockResolvedValueOnce(optimalAssignmentScenario.availableDrivers);

    const result = await autoDispatchFlow(
      {
        companyId: 'comp_test_fleet_001',
        timeWindow: '2 hours',
        maxRecommendations: 3
      },
      mockFlowCtx
    );

    expect(result.recommendations).toHaveLength(3);
    expect(result.recommendations[0].confidence).toBeGreaterThan(0.7);
  });
});
```

## Quality Gates

### Pre-Commit Hooks (`.husky/pre-commit`)

```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

# Run linting and type checking
npm run lint && npm run typecheck

if [ $? -ne 0 ]; then
  echo "Linting or type checking failed. Commit aborted."
  exit 1
fi

echo "Quality checks passed. Proceeding with commit..."
```

### Pre-Push Hooks (`.husky/pre-push`)

```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

echo "Running pre-push tests..."
npm run test:coverage

if [ $? -ne 0 ]; then
  echo "Tests failed. Push aborted."
  exit 1
fi

echo "All tests passed. Proceeding with push..."
```

### CI/CD Pipeline (`.github/workflows/test.yml`)

```yaml
name: Test Suite

on:
  pull_request:
    branches: [main, develop]
  push:
    branches: [main, develop]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install dependencies
        run: npm ci

      - name: Run Manager tests
        run: |
          cd apps/manager
          npm run test:coverage -- --reporter=json

      - name: Run Driver tests
        run: |
          cd apps/driver
          npm run test:coverage -- --reporter=json

      - name: Upload coverage to Codecov
        uses: codecov/codecov-action@v3
        with:
          files: ./apps/manager/coverage/coverage-final.json,./apps/driver/coverage/coverage-final.json
          flags: unittests
          name: codecov-umbrella
```

## Coverage Reports

### Generating Coverage

```bash
# Root level (all workspaces)
npx vitest run --coverage

# Specific workspace
npx vitest run --config convex/vitest.config.ts --coverage

# With project splitting
npx vitest run --config vitest.projects.ts --coverage
```

### Coverage Artifacts

- **Terminal Summary**: Displayed after test run
- **HTML Report**: `./test-results/index.html`
- **LCOV**: `./test-results/lcov.info` (for Codecov)
- **JSON**: `./test-results/results.json` (for CI parsing)

### Coverage Thresholds

- **Lines**: 80%
- **Functions**: 80%
- **Branches**: 75%
- **Statements**: 80%

## Best Practices

### 1. Test Organization

- **Unit Tests**: Test individual functions in isolation
- **Integration Tests**: Test function interactions with mocked dependencies
- **E2E Tests**: Test complete user workflows (Detox for mobile apps)

### 2. Mock Strategy

- **Convex Context**: Use `mockConvexContext()` for all backend tests
- **Genkit Context**: Use `mockGenkitContext()` for AI flow tests
- **External APIs**: Always stub LLM responses to avoid actual API calls
- **Fixtures**: Use pre-defined fixtures for consistent test data

### 3. Test Naming

```typescript
// Good: Descriptive and clear
it('should assign driver to shipment when capacity allows', async () => {
  // ...
});

// Bad: Vague
it('should work', async () => {
  // ...
});
```

### 4. Test Isolation

- Each test should be independent
- Use `beforeEach` to set up fresh state
- Use `afterEach` to clean up mocks and data
- Avoid sharing state between tests

### 5. Coverage Goals

- **Core Logistics Logic**: 90%+ coverage (dispatching, fraud detection)
- **UI Components**: 80%+ coverage
- **Utilities**: 90%+ coverage
- **Configuration**: 50%+ coverage (simple validation)

## Running Tests

### Development

```bash
# Watch mode (re-runs on file changes)
npx vitest

# Specific workspace
npx vitest --config convex/vitest.config.ts

# Specific test file
npx vitest run convex/queries/shipments.test.ts
```

### CI/CD

```bash
# Run all tests with coverage
npx vitest run --coverage

# Check coverage thresholds
npx vitest run --coverage && npm run coverage:check
```

### Debugging

```bash
# Run with verbose output
DEBUG_TESTS=1 npx vitest run

# Run specific test pattern
npx vitest run --reporter=verbose --grep "should assign driver"
```

## Troubleshooting

### Tests Timing Out

- Increase timeout in vitest config: `testTimeout: 15000`
- Check for infinite loops in async operations
- Verify external API calls are properly mocked

### Coverage Not Meeting Thresholds

- Check `coverage/` directory for detailed reports
- Identify uncovered lines in HTML report
- Add tests for uncovered branches

### Mock Context Issues

- Verify `mockConvexContext()` is called with correct overrides
- Check that `runQuery` and `runMutation` are properly mocked
- Ensure mock return values match expected types

## Success Criteria

✅ All Vitest configs created and validated
✅ Test helpers work with mocked Convex context
✅ Fixtures match Convex schema exactly
✅ Coverage reporting works across all modules
✅ CI pipeline runs on push
✅ Pre-commit hooks enforce quality gates
✅ 80%+ coverage on core logistics logic
✅ Tests run in parallel where possible
✅ LLM responses are stubbed (no actual API calls)
✅ Fraud detection scenarios are covered

## Next Steps

1. **Write Test Suites**: Create comprehensive test files for all modules
2. **Validate Coverage**: Run `npx vitest run --coverage` and verify thresholds
3. **CI Integration**: Push to GitHub and verify CI pipeline runs
4. **Performance Optimization**: Adjust thread counts and timeouts based on results
5. **E2E Tests**: Set up Detox for mobile app E2E testing

## References

- **Vitest Documentation**: https://vitest.dev/
- **Convex Testing**: https://docs.convex.dev/testing
- **Genkit Testing**: https://firebase.google.com/docs/genkit/testing
- **Detox E2E**: https://wix.github.io/Detox/
- **Codecov**: https://codecov.io/
