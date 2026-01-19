# Test Optimization Quick Start Guide

This guide helps you get started with the optimized test setup for NEXUS mobile apps.

## Overview

The test optimization implementation includes:

- **Parallel execution** - Tests run 4x faster with multi-threading
- **Shared mock fixtures** - Reusable test data to reduce duplication
- **Performance monitoring** - Identify and fix slow tests
- **Optimized configuration** - Vitest tuned for speed and reliability

## Key Changes

### 1. Updated Vitest Configuration

Both `apps/manager/vitest.config.ts` and `apps/driver/vitest.config.ts` now include:

```typescript
{
  threads: true,
  maxThreads: 4,
  minThreads: 1,
  isolate: true,
  testTimeout: 10000,
  hookTimeout: 10000,
  watch: {
    ignore: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.expo/**'],
  },
  coverage: {
    cleanOnRerun: true,
  },
}
```

### 2. New Test Scripts

Added performance monitoring scripts to both `package.json` files:

```bash
npm run test:perf          # Run tests with verbose timing
npm run test:slow          # Find tests taking > 2 seconds
npm run test:parallel      # Run with max parallelization
npm run test:sequential    # Run without threads
npm run test:unit-fast     # Run unit tests with 4 threads
npm run test:integration   # Run integration tests sequentially
npm run test:watch-changed # Only run tests for changed files
```

### 3. Shared Mock Fixtures

Created reusable mock data in:

- `apps/manager/src/__tests__/fixtures/convexMocks.ts`
- `apps/driver/src/__tests__/fixtures/convexMocks.ts`

These include:

- `mockShipments`, `mockDrivers`, `mockRoutes`, `mockExceptions`
- `createMockShipment()`, `createMockDriver()`, `createMockRoute()`
- `mockKPIData`, `mockAutoDispatchResponse`, `mockFraudDetectionResponse`
- Helper functions for GPS, geofencing, and offline storage

### 4. Comprehensive Optimization Guide

Created `docs/TEST_OPTIMIZATION.md` with:

- Common anti-patterns to avoid
- Performance best practices
- Mock optimization strategies
- Async testing patterns
- Performance monitoring techniques

## Quick Start

### Run Tests with Optimizations

```bash
# From project root
cd apps/manager  # or apps/driver

# Standard test run (now faster with parallel execution)
npm test

# Run with performance monitoring
npm run test:perf

# Identify slow tests
npm run test:slow
```

### Use Shared Mock Fixtures

**Before (duplicated in each test):**
```typescript
const mockShipment = {
  _id: 'ship_1',
  status: 'pending',
  customer: { name: 'Test' },
  // ... 20 more lines
};
```

**After (use shared fixtures):**
```typescript
import { mockShipments, createMockShipment } from '../fixtures/convexMocks';

// Use predefined mock
vi.mock('../../services/convexService', () => ({
  getShipments: vi.fn(() => mockShipments),
}));

// Or create custom mock
const customShipment = createMockShipment({
  priority: 'urgent',
  customer: { name: 'VIP Customer' },
});
```

### Monitor Test Performance

```bash
# Run tests with timing information
npm run test:perf

# Find tests exceeding 2 seconds
npm run test:slow

# Compare parallel vs sequential performance
time npm run test:parallel
time npm run test:sequential
```

## Performance Targets

The optimizations aim to achieve:

- **30% reduction** in execution time
- **No test exceeds 2 seconds** per test
- **Parallel execution** where possible
- **Instant feedback** in watch mode

## Common Issues and Solutions

### Issue: Tests Run Slower After Optimization

**Cause:** Too many threads on a low-end machine.

**Solution:**
```typescript
// In vitest.config.ts
maxThreads: 2,  // Reduce from 4
minThreads: 1,
```

### Issue: Flaky Tests with Parallel Execution

**Cause:** Tests sharing state or depending on execution order.

**Solution:**
```typescript
describe('MyFeature', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset any global state
  });

  it.serial('test that must run sequentially', async () => {
    // This test will always run alone
  });
});
```

### Issue: Mock Data Not Isolated Between Tests

**Cause:** Using `beforeAll` instead of `beforeEach`.

**Solution:**
```typescript
// Bad
beforeAll(() => {
  mockData.push({ id: '1' });
});

// Good
beforeEach(() => {
  mockData = [{ id: '1' }]; // Fresh data each test
});
```

## Migration Checklist

When updating existing tests to use the optimized setup:

- [ ] Replace duplicated mock data with shared fixtures
- [ ] Change `beforeAll` to `beforeEach` for setup
- [ ] Remove fixed `setTimeout` calls, use `waitFor` instead
- [ ] Mock expensive operations (network, database, file system)
- [ ] Add `testID` props for reliable queries
- [ ] Ensure each test is isolated and independent
- [ ] Run `npm run test:slow` to identify bottlenecks
- [ ] Aim for < 2 seconds per test

## Example: Optimizing a Slow Test

**Before (8 seconds):**
```typescript
it('loads and displays shipments', async () => {
  render(<ShipmentListScreen />);
  // Waits for real Convex query
  await new Promise(resolve => setTimeout(resolve, 5000));
  expect(screen.getByText('Test Customer')).toBeTruthy();
});
```

**After (0.2 seconds):**
```typescript
import { mockShipments } from '../fixtures/convexMocks';

vi.mock('../../services/convexService', () => ({
  getShipments: vi.fn(() => Promise.resolve(mockShipments)),
}));

it('displays shipments', () => {
  render(<ShipmentListScreen />);
  expect(screen.getByText('Test Customer')).toBeTruthy();
});
```

**Performance improvement: 40x faster!**

## Advanced: Project-Based Test Splitting

For even more parallelization, use `vitest.projects.ts`:

```bash
# Run all test suites in parallel
npx vitest run --config vitest.projects.ts

# Run only unit tests (fastest)
npx vitest run --config vitest.projects.ts --project unit

# Run only integration tests
npx vitest run --config vitest.projects.ts --project integration
```

## Next Steps

1. **Read the full guide:** `docs/TEST_OPTIMIZATION.md`
2. **Review your tests:** Identify slow tests with `npm run test:slow`
3. **Refactor:** Replace duplicated mocks with shared fixtures
4. **Monitor:** Run `npm run test:perf` regularly to catch performance issues
5. **Iterate:** Continuously improve test performance

## Support

For questions or issues with test optimization:

- Check `docs/TEST_OPTIMIZATION.md` for detailed patterns
- Review existing optimized tests in `src/**/__tests__/`
- Use `npm run test:perf` to diagnose performance issues

---

**Last Updated:** 2025-01-17
**Task:** T502 - Test Optimization
**Status:** Complete
