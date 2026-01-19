# Test Optimization Guide

This guide provides comprehensive strategies for optimizing test performance in the NEXUS mobile applications. Following these patterns ensures fast, reliable test execution with 30% reduction in execution time.

## Table of Contents

1. [Common Anti-Patterns](#common-anti-patterns)
2. [Performance Best Practices](#performance-best-practices)
3. [Mock Optimization](#mock-optimization)
4. [Async Testing Patterns](#async-testing-patterns)
5. [Performance Monitoring](#performance-monitoring)
6. [Parallel Execution](#parallel-execution)

---

## Common Anti-Patterns

### 1. Using beforeAll Instead of beforeEach

**Anti-Pattern:**
```typescript
beforeAll(() => {
  // Setup that accumulates state across tests
  mockData.push({ id: '1', name: 'Test' });
});
```

**Problem:** State leaks between tests, causing flaky failures and making debugging difficult.

**Correct Pattern:**
```typescript
beforeEach(() => {
  vi.clearAllMocks();
  // Fresh setup for each test
  mockData = [{ id: '1', name: 'Test' }];
});
```

### 2. Not Mocking Expensive Operations

**Anti-Pattern:**
```typescript
it('loads shipment data', async () => {
  const { result } = renderHook(() => useConvexQuery('shipments:list'));
  // Waits for real network request - SLOW!
  await waitFor(() => expect(result.current.isLoading).toBe(false));
});
```

**Problem:** Tests make real network calls or database queries, causing 5-10 second delays.

**Correct Pattern:**
```typescript
// Mock at the top of your test file
vi.mock('convex/react', () => ({
  useQuery: vi.fn(() => ({ data: mockShipments, isLoading: false })),
}));

it('displays shipment data', () => {
  render(<ShipmentListScreen />);
  // Instant - no network call
  expect(screen.getByText('Test Customer')).toBeTruthy();
});
```

### 3. Using Fixed Timeouts Instead of waitFor

**Anti-Pattern:**
```typescript
it('updates after API call', async () => {
  fireEvent.press(button);
  // Arbitrary wait - WASTEFUL!
  await new Promise(resolve => setTimeout(resolve, 5000));
  expect(screen.getByText('Success')).toBeTruthy();
});
```

**Problem:** Tests wait longer than necessary (5 seconds vs actual 500ms).

**Correct Pattern:**
```typescript
it('updates after API call', async () => {
  fireEvent.press(button);
  // Wait only as long as needed
  await waitFor(() => expect(screen.getByText('Success')).toBeVisible(), {
    timeout: 2000,
  });
});
```

### 4. Excessive Re-renders in Loops

**Anti-Pattern:**
```typescript
it('handles multiple input changes', () => {
  const input = screen.getByTestId('quantity-input');
  for (let i = 0; i < 100; i++) {
    fireEvent.changeText(input, `test${i}`);
    // 100 re-renders - SLOW!
  }
});
```

**Problem:** Unnecessary re-renders slow down tests dramatically.

**Correct Pattern:**
```typescript
it('handles input changes efficiently', () => {
  const input = screen.getByTestId('quantity-input');
  fireEvent.changeText(input, 'test123');
  // Single update, verify once
  expect(input.props.value).toBe('test123');
});
```

### 5. Rendering Full Component Trees

**Anti-Pattern:**
```typescript
it('shows dashboard KPIs', () => {
  render(
    <AuthProvider>
      <ConvexProvider>
        <NavigationContainer>
          <DashboardScreen />
        </NavigationContainer>
      </ConvexProvider>
    </AuthProvider>
  );
  // Full app initialization - SLOW!
});
```

**Problem:** Initializes entire app context for a simple test.

**Correct Pattern:**
```typescript
it('shows dashboard KPIs', () => {
  renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);
  // Only what's needed
  expect(screen.getByText('Active Drivers')).toBeTruthy();
});
```

---

## Performance Best Practices

### 1. Use Shared Mock Fixtures

**Create reusable mock data:**
```typescript
// src/__tests__/fixtures/convexMocks.ts
export const mockShipments = [
  {
    _id: 'ship_1',
    status: 'pending',
    customer: { name: 'Test Customer', address: '123 Test St' },
    pickup: { lat: 14.5995, lng: 120.9842 },
    delivery: { lat: 14.6095, lng: 120.9942 },
  },
];

export const mockDrivers = [
  {
    _id: 'driver_1',
    name: 'Juan Dela Cruz',
    status: 'active',
    vehiclePlate: 'ABC-123',
  },
];
```

**Use in tests:**
```typescript
import { mockShipments, mockDrivers } from '../fixtures/convexMocks';

vi.mock('../../services/convexService', () => ({
  getShipments: vi.fn(() => mockShipments),
  getDrivers: vi.fn(() => mockDrivers),
}));
```

### 2. Mock Heavy Dependencies

**Network requests:**
```typescript
vi.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: vi.fn(() =>
    Promise.resolve({ status: 'granted' })
  ),
  getCurrentPositionAsync: vi.fn(() =>
    Promise.resolve({
      coords: { latitude: 14.5995, longitude: 120.9842 },
      timestamp: Date.now(),
    })
  ),
}));
```

**AsyncStorage:**
```typescript
vi.mock('@react-native-async-storage/async-storage', () => ({
  setItem: vi.fn(() => Promise.resolve()),
  getItem: vi.fn(() => Promise.resolve('mock-data')),
  clear: vi.fn(() => Promise.resolve()),
}));
```

### 3. Test Isolation

**Each test should be independent:**
```typescript
describe('ShipmentScreen', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    vi.clearAllMocks();
    // Reset any global state
    mockShipments.length = 0;
  });

  it('test 1', () => {
    // Fresh state
  });

  it('test 2', () => {
    // Fresh state, not affected by test 1
  });
});
```

### 4. Use Shallow Rendering When Possible

**Prefer targeted component tests:**
```typescript
// Test component logic directly
it('calculates delivery ETA correctly', () => {
  const { result } = renderHook(() =>
    useDeliveryETA({
      distance: 10, // km
      trafficFactor: 1.2,
    })
  );

  expect(result.current.eta).toBe(12); // minutes
});
```

### 5. Optimize Selectors and Queries

**Use testIDs for reliable, fast queries:**
```typescript
// Bad - brittle text-based queries
const button = screen.getByText('Submit');

// Good - stable testID-based queries
const button = screen.getByTestId('submit-button');

// Even better - combination for accessibility
<Button testID="submit-button" accessibilityLabel="Submit shipment">
  Submit
</Button>
```

---

## Mock Optimization

### 1. Mock Convex Queries Efficiently

**Create a centralized mock factory:**
```typescript
// src/__tests__/fixtures/convexMocks.ts
import { vi } from 'vitest';

export const createConvexMock = <T>(defaultData: T) => {
  let data = defaultData;

  return {
    useQuery: vi.fn(() => ({ data, isLoading: false })),
    useMutation: vi.fn(() => vi.fn(async (input: any) => {
      // Simulate successful mutation
      return { ...input, _id: 'new-id' };
    })),
    setData: (newData: T) => { data = newData; },
    resetData: () => { data = defaultData; },
  };
};

// Usage
export const shipmentMock = createConvexMock<Shipment[]>(mockShipments);
```

**Use in tests:**
```typescript
vi.mock('convex/react', () => ({
  useQuery: () => shipmentMock.useQuery(),
  useMutation: () => shipmentMock.useMutation(),
}));

it('updates shipment status', () => {
  shipmentMock.setData([mockShipment]);
  render(<ShipmentCard shipment={mockShipment} />);
  // Test with predictable data
});
```

### 2. Mock Navigation Once

**Create reusable navigation mocks:**
```typescript
// src/__tests__/utils/navigationMocks.ts
export const mockNavigation = {
  navigate: vi.fn(),
  goBack: vi.fn(),
  replace: vi.fn(),
  reset: vi.fn(),
  canGoBack: vi.fn(() => true),
  isFocused: vi.fn(() => true),
};

// Use in all screen tests
export function renderWithNavigation(component: React.ReactElement) {
  return render(
    <NavigationContext.Provider value={mockNavigation}>
      {component}
    </NavigationContext.Provider>
  );
}
```

---

## Async Testing Patterns

### 1. Proper Async/Await Usage

**Always await async operations:**
```typescript
it('loads data on mount', async () => {
  render(<DashboardScreen />);
  // Wait for async data loading
  await waitFor(() => {
    expect(screen.getByText('Active Drivers')).toBeTruthy();
  });
});
```

### 2. Use waitFor with Timeouts

**Set reasonable timeouts:**
```typescript
it('navigates after successful action', async () => {
  fireEvent.press(submitButton);
  await waitFor(() => {
    expect(mockNavigation.navigate).toHaveBeenCalledWith('Success');
  }, {
    timeout: 2000, // Fail fast if it takes too long
  });
});
```

### 3. Avoid Race Conditions

**Use findBy queries for async elements:**
```typescript
it('shows loading then data', async () => {
  render(<ShipmentListScreen />);
  // Initially shows loading
  expect(screen.getByTestId('loading-indicator')).toBeTruthy();

  // Wait for data to appear
  const shipment = await screen.findByTestId('shipment-card-1', {}, { timeout: 2000 });
  expect(shipment).toBeTruthy();
});
```

---

## Performance Monitoring

### 1. Identify Slow Tests

**Run tests with verbose timing:**
```bash
# From apps/manager or apps/driver
npm run test:perf
```

**Find tests exceeding 2 seconds:**
```bash
npm run test:slow
```

### 2. Profile Memory Usage

**Run with Node profiler:**
```bash
node --prof vitest run
node --prof-process isolate-*.log > profile.txt
```

### 3. Coverage Performance

**Generate coverage without running tests:**
```bash
# Fast coverage check on changed files only
npx vitest related --coverage
```

---

## Parallel Execution

### 1. Test Splitting Strategy

**Organize tests by type:**
```
src/
  __tests__/
    unit/           # Fast, can run in parallel (maxThreads: 4)
    integration/    # Medium speed, sequential (maxThreads: 1)
    e2e/           # Slow, sequential (maxThreads: 1)
```

**Run specific test suites:**
```bash
# Unit tests only (fastest)
npm run test:unit

# Integration tests only
npm run test:integration

# All tests with optimal parallelization
npm run test:parallel
```

### 2. Isolation Configuration

**Update vitest.config.ts:**
```typescript
export default defineConfig({
  test: {
    threads: true,
    maxThreads: 4,
    minThreads: 1,
    isolate: true, // Each test gets fresh environment
  },
});
```

### 3. Disable Parallel for Specific Tests

**Mark tests that must run sequentially:**
```typescript
describe('Database Operations', () => {
  // This suite must run sequentially
  it.serial('creates unique records', async () => {
    // ...
  });
});
```

---

## Quick Reference: Test Performance Checklist

- [ ] All expensive operations mocked (network, database, file system)
- [ ] No fixed timeouts (use `waitFor` or `findBy`)
- [ ] Shared mock fixtures in `__tests__/fixtures/`
- [ ] Each test isolated with `beforeEach`
- [ ] Tests use `testID` for queries
- [ ] No excessive loops or re-renders
- [ ] Shallow rendering when possible
- [ ] Async/await used correctly
- [ ] Test completes in < 2 seconds
- [ ] Parallel execution enabled in vitest.config.ts

---

## Example: Optimized Test Suite

**Before (Slow - 8 seconds):**
```typescript
describe('DashboardScreen', () => {
  beforeAll(() => {
    // Loads real Convex data
    await initializeTestData();
  });

  it('shows KPIs', async () => {
    render(<DashboardScreen />);
    await new Promise(resolve => setTimeout(resolve, 5000)); // Bad!
    expect(screen.getByText('Active Drivers')).toBeTruthy();
  });
});
```

**After (Fast - 0.2 seconds):**
```typescript
import { mockShipments, mockDrivers } from '../fixtures/convexMocks';

vi.mock('../../services/convexService', () => ({
  getShipments: vi.fn(() => mockShipments),
  getDrivers: vi.fn(() => mockDrivers),
}));

describe('DashboardScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows KPIs', () => {
    renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);
    expect(screen.getByText('Active Drivers')).toBeTruthy();
  });
});
```

**Performance improvement: 40x faster!**

---

## Related Documentation

- [Testing Standards](standards.md) - Overall testing strategy
- [Convex Testing Guide](../convex/TESTING.md) - Backend testing patterns
- [E2E Testing](../e2e/README.md) - Detox end-to-end tests

---

**Last Updated:** 2025-01-17
**Status:** Active - T502 Test Optimization
