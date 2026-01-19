# NEXUS Testing Best Practices

## Overview

This guide establishes team standards and best practices for testing the NEXUS mobile applications. Following these patterns ensures consistent, maintainable, and reliable tests across the codebase.

**Philosophy**: Tests should be **clear, focused, and maintainable**. They should document expected behavior and catch regressions while remaining easy to update as the codebase evolves.

---

## Table of Contents

1. [General Principles](#general-principles)
2. [Test Structure](#test-structure)
3. [Unit Testing Best Practices](#unit-testing-best-practices)
4. [Integration Testing Best Practices](#integration-testing-best-practices)
5. [E2E Testing Best Practices](#e2e-testing-best-practices)
6. [Mocking Strategies](#mocking-strategies)
7. [Async Testing](#async-testing)
8. [Coverage Guidelines](#coverage-guidelines)
9. [Performance Considerations](#performance-considerations)
10. [Common Anti-Patterns](#common-anti-patterns)

---

## General Principles

### 1. Tests Should Be Readable

Tests serve as documentation. Make them self-explanatory:

```typescript
// ✅ Good - Clear intent
describe('Shipment Creation', () => {
  it('should show validation error when customer name is empty', async () => {
    // Arrange
    renderWithNavigation(<ShipmentNewScreen navigation={mockNavigation} />);

    // Act
    fireEvent.press(screen.getByText('Create Shipment'));

    // Assert
    await waitFor(() => {
      expect(screen.getByText('Customer name is required')).toBeTruthy();
    });
  });
});

// ❌ Bad - Unclear intent
describe('Test', () => {
  it('works', () => {
    render(<Screen />);
    fireEvent.press(button);
    expect(text).toBeTruthy();
  });
});
```

### 2. One Assertion Per Test (When Practical)

Keep tests focused on single behavior:

```typescript
// ✅ Good - Focused test
it('should navigate to shipment list after successful creation', async () => {
  renderWithNavigation(<ShipmentNewScreen navigation={mockNavigation} />);
  // Fill form and submit
  await waitFor(() => {
    expect(mockNavigation.navigate).toHaveBeenCalledWith('ShipmentList');
  });
});

it('should clear form after successful creation', async () => {
  renderWithNavigation(<ShipmentNewScreen navigation={mockNavigation} />);
  // Fill form and submit
  await waitFor(() => {
    expect(screen.getByPlaceholderText('Customer name')).toHaveProp('value', '');
  });
});
```

### 3. Use Descriptive Test Names

Test names should describe what is being tested:

```typescript
// ✅ Good - Descriptive
it('should display loading indicator while fetching data', () => {});
it('should show error message when API call fails', () => {});
it('should navigate to detail screen when item is tapped', () => {});

// ❌ Bad - Vague
it('should work', () => {});
it('test loading', () => {});
it('navigation test', () => {});
```

### 4. Follow AAA Pattern (Arrange-Act-Assert)

Structure tests clearly:

```typescript
it('should calculate total price correctly', () => {
  // Arrange - Set up test data
  const items = [
    { price: 10, quantity: 2 },
    { price: 5, quantity: 1 }
  ];

  // Act - Execute the function
  const total = calculateTotal(items);

  // Assert - Verify the result
  expect(total).toBe(25);
});
```

---

## Test Structure

### File Organization

**Co-locate tests with source code**:

```
src/
├── screens/
│   ├── DashboardScreen.tsx
│   └── __tests__/
│       └── DashboardScreen.test.tsx
├── services/
│   ├── convexClient.ts
│   └── __tests__/
│       └── convexClient.test.ts
```

### Test File Template

```typescript
/**
 * Component/Service Description
 * File: path/to/test.file.test.tsx
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react-native';

describe('ComponentName', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    // Rendering tests
  });

  describe('User Interactions', () => {
    // Interaction tests
  });

  describe('Edge Cases', () => {
    // Edge case tests
  });
});
```

### Test Groups

Use `describe` blocks to group related tests:

```typescript
describe('ShipmentNewScreen', () => {
  describe('Form Validation', () => {
    it('should validate customer name');
    it('should validate phone number');
    it('should validate coordinates');
  });

  describe('Navigation', () => {
    it('should navigate back on cancel');
    it('should navigate to list on success');
  });

  describe('State Management', () => {
    it('should update form state');
    it('should reset form on submit');
  });
});
```

---

## Unit Testing Best Practices

### 1. Test Components in Isolation

Don't test child components through parent:

```typescript
// ✅ Good - Test component directly
describe('ShipmentCard', () => {
  it('should display shipment details', () => {
    render(<ShipmentCard shipment={mockShipment} />);
    expect(screen.getByText('Juan Dela Cruz')).toBeTruthy();
  });
});

// ❌ Bad - Test through parent
describe('ShipmentListScreen', () => {
  it('should display shipment card details', () => {
    render(<ShipmentListScreen />);
    // Testing ShipmentCard through ShipmentListScreen
  });
});
```

### 2. Use Test Helpers

Create reusable test utilities:

```typescript
// src/__tests__/utils/testHelpers.ts
export function renderWithNavigation(component: React.ReactElement) {
  return render(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Test" component={() => component} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// Use in tests
describe('DashboardScreen', () => {
  it('should render', () => {
    renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);
  });
});
```

### 3. Mock External Dependencies

Mock services, APIs, and external modules:

```typescript
// ✅ Good - Mock external service
vi.mock('../../services/convexClient', () => ({
  getShipments: vi.fn(() => mockShipments),
}));

// ❌ Bad - Use real service
describe('DashboardScreen', () => {
  it('should fetch shipments', async () => {
    render(<DashboardScreen />);
    // Makes real API call - slow and unreliable
  });
});
```

### 4. Test User Interactions

Test interactions, not implementation:

```typescript
// ✅ Good - Test interaction
it('should submit form when submit button is pressed', () => {
  renderWithNavigation(<ShipmentNewScreen navigation={mockNavigation} />);
  fireEvent.changeText(screen.getByPlaceholderText('Customer name'), 'Juan');
  fireEvent.press(screen.getByText('Submit'));
  expect(mockMutation).toHaveBeenCalled();
});

// ❌ Bad - Test implementation
it('should call onPress prop', () => {
  const onPress = vi.fn();
  render(<Button onPress={onPress} />);
  fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalled();
});
```

---

## Integration Testing Best Practices

### 1. Test Real Navigation Flows

Test actual screen transitions:

```typescript
// ✅ Good - Test real flow
it('should navigate from dashboard to shipment list', async () => {
  const { getByText } = render(createTestApp());
  fireEvent.press(getByText('Pending Shipments'));
  await waitFor(() => {
    expect(getByText('Shipment List')).toBeTruthy();
  });
});

// ❌ Bad - Mock navigation
it('should call navigation.navigate', () => {
  const navigate = vi.fn();
  render(<DashboardScreen navigation={{ navigate }} />);
  fireEvent.press(screen.getByText('View'));
  expect(navigate).toHaveBeenCalled();
});
```

### 2. Test Data Flow Between Screens

Verify params passing:

```typescript
it('should pass shipment ID to detail screen', async () => {
  const shipmentId = 'ship_123';
  const { getByText } = render(createTestApp());

  fireEvent.press(getByText('View Details'));

  await waitFor(() => {
    expect(getByText(`Shipment ${shipmentId}`)).toBeTruthy();
  });
});
```

### 3. Test Navigation State

Verify state persistence:

```typescript
it('should maintain form data when navigating back', async () => {
  const { getByPlaceholderText, getByText } = render(createTestApp());

  // Fill form
  fireEvent.changeText(getByPlaceholderText('Customer name'), 'Juan');

  // Navigate away and back
  fireEvent.press(getByText('Cancel'));
  fireEvent.press(getByText('New Shipment'));

  // Verify data persisted
  expect(getByPlaceholderText('Customer name')).toHaveProp('value', 'Juan');
});
```

---

## E2E Testing Best Practices

### 1. Test Complete User Journeys

Focus on critical workflows:

```typescript
// ✅ Good - Complete journey
describe('Shipment Creation Flow', () => {
  it('should create shipment from dashboard to list', async () => {
    await device.launchApp();

    // Navigate to shipment list
    await element(by.id('dashboard-shipments-card')).tap();

    // Create new shipment
    await element(by.id('new-shipment-button')).tap();
    await element(by.id('customer-name-input')).typeText('Juan Dela Cruz');
    // ... fill form
    await element(by.id('submit-shipment-button')).tap();

    // Verify in list
    await expect(element(by.text('Juan Dela Cruz'))).toBeVisible();
  });
});
```

### 2. Use TestIDs Consistently

All interactive elements need testIDs:

```typescript
// ✅ Good - TestID on all interactive elements
<TouchableOpacity
  testID="submit-button"
  onPress={handleSubmit}
>
  <Text>Submit</Text>
</TouchableOpacity>

// ❌ Bad - No testID
<TouchableOpacity onPress={handleSubmit}>
  <Text>Submit</Text>
</TouchableOpacity>
```

### 3. Wait for Elements

Use waitFor instead of fixed delays:

```typescript
// ✅ Good - Wait for element
await waitFor(element(by.id('success-message')))
  .toBeVisible()
  .withTimeout(5000);

// ❌ Bad - Fixed delay
await new Promise(resolve => setTimeout(resolve, 5000));
```

### 4. Handle Loading States

Account for async operations:

```typescript
it('should load and display data', async () => {
  await element(by.id('refresh-button')).tap();

  // Wait for loading to complete
  await waitFor(element(by.id('loading-indicator')))
    .not.toBeVisible();

  // Verify data loaded
  await expect(element(by.id('data-list'))).toBeVisible();
});
```

---

## Mocking Strategies

### 1. Mock at Module Level

Mock modules at the top of test files:

```typescript
// Mock Convex
vi.mock('convex/react', () => ({
  useQuery: vi.fn(() => ({ data: mockData, isLoading: false })),
  useMutation: vi.fn(() => vi.fn(async () => ({ success: true }))),
}));

// Mock Expo Location
vi.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: vi.fn(() =>
    Promise.resolve({ status: 'granted' })
  ),
  getCurrentPositionAsync: vi.fn(() =>
    Promise.resolve({
      coords: { latitude: 14.5995, longitude: 120.9842 },
    })
  ),
}));
```

### 2. Use Mock Factories

Create reusable mock factories:

```typescript
// src/__tests__/fixtures/mockFactory.ts
export function createMockShipment(overrides = {}) {
  return {
    _id: 'ship_123',
    customerName: 'Juan Dela Cruz',
    status: 'pending',
    ...overrides,
  };
}

// Use in tests
describe('ShipmentCard', () => {
  it('should display shipment', () => {
    const shipment = createMockShipment({ customerName: 'Maria Santos' });
    render(<ShipmentCard shipment={shipment} />);
    expect(screen.getByText('Maria Santos')).toBeTruthy();
  });
});
```

### 3. Clear Mocks Between Tests

Prevent test pollution:

```typescript
describe('Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('test 1', () => {
    // Fresh mocks
  });

  it('test 2', () => {
    // Fresh mocks, not affected by test 1
  });
});
```

### 4. Mock Network Calls

Use MSW or similar for API mocking:

```typescript
import { rest } from 'msw';
import { setupServer } from 'msw/node';

const server = setupServer(
  rest.post('/api/shipments', (req, res, ctx) => {
    return res(ctx.json({ success: true, shipmentId: 'ship_123' }));
  })
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

---

## Async Testing

### 1. Always Await Async Operations

```typescript
// ✅ Good - Proper async handling
it('should load data', async () => {
  render(<DashboardScreen />);
  await waitFor(() => {
    expect(screen.getByText('Active Drivers')).toBeTruthy();
  });
});

// ❌ Bad - Missing await
it('should load data', () => {
  render(<DashboardScreen />);
  waitFor(() => {
    expect(screen.getByText('Active Drivers')).toBeTruthy();
  });
});
```

### 2. Use waitFor for Assertions

Wait for conditions to be met:

```typescript
// ✅ Good - Use waitFor
await waitFor(() => {
  expect(screen.getByText('Success')).toBeTruthy();
}, { timeout: 5000 });

// ❌ Bad - No wait
expect(screen.getByText('Success')).toBeTruthy();
```

### 3. Handle Loading States

Test loading and loaded states:

```typescript
it('should show loading then data', async () => {
  render(<DashboardScreen />);

  // Loading state
  expect(screen.getByTestId('loading-indicator')).toBeTruthy();

  // Wait for data
  await waitFor(() => {
    expect(screen.getByText('Active Drivers')).toBeTruthy();
  }, { timeout: 5000 });

  // Loading gone
  expect(screen.queryByTestId('loading-indicator')).toBeNull();
});
```

### 4. Test Error States

```typescript
it('should display error when API fails', async () => {
  vi.mocked(useQuery).mockReturnValue({
    data: null,
    isLoading: false,
    error: new Error('Network error'),
  });

  render(<DashboardScreen />);

  await waitFor(() => {
    expect(screen.getByText('Failed to load data')).toBeTruthy();
  });
});
```

---

## Coverage Guidelines

### 1. Focus on Meaningful Coverage

Don't chase percentages:

```typescript
// ✅ Good - Meaningful test
it('should handle network errors gracefully', async () => {
  // Test important error path
});

// ❌ Bad - Useless coverage
it('should return undefined for undefined input', () => {
  expect(getShipment(undefined)).toBeUndefined();
});
```

### 2. Test Critical Paths Thoroughly

Prioritize high-impact code:

- User authentication
- Payment processing
- GPS tracking
- Data persistence
- Navigation flows

### 3. Cover Edge Cases

Test boundary conditions:

```typescript
describe('calculateDeliveryFee', () => {
  it('should handle minimum distance', () => {
    expect(calculateDeliveryFee(0)).toBe(50);
  });

  it('should handle maximum distance', () => {
    expect(calculateDeliveryFee(100)).toBe(500);
  });

  it('should handle negative distance', () => {
    expect(calculateDeliveryFee(-1)).toBe(0);
  });
});
```

### 4. Don't Test Trivial Code

Avoid testing getters/setters:

```typescript
// ❌ Bad - Testing trivial code
it('should get name', () => {
  const shipment = new Shipment({ name: 'Test' });
  expect(shipment.getName()).toBe('Test');
});

// ✅ Good - Test behavior
it('should format customer name correctly', () => {
  const shipment = new Shipment({
    firstName: 'Juan',
    lastName: 'Dela Cruz',
  });
  expect(shipment.getFullName()).toBe('Juan Dela Cruz');
});
```

---

## Performance Considerations

### 1. Mock Expensive Operations

```typescript
// ✅ Good - Mock slow operations
vi.mock('../../services/mapService', () => ({
  calculateRoute: vi.fn(() => Promise.resolve(mockRoute)),
}));

// ❌ Bad - Real slow operation
it('should calculate route', async () => {
  // Takes 5 seconds - makes tests slow
});
```

### 2. Use beforeEach for Setup

```typescript
// ✅ Good - Fresh setup each test
describe('Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockData = createMockData();
  });

  it('test 1', () => {
    // Clean state
  });
});

// ❌ Bad - Shared state
let mockData;
beforeAll(() => {
  mockData = createMockData();
});
```

### 3. Avoid Unnecessary Re-renders

```typescript
// ✅ Good - Single render
it('should handle multiple inputs', () => {
  render(<Form />);
  fireEvent.changeText(screen.getByPlaceholderText('Name'), 'Juan');
  fireEvent.changeText(screen.getByPlaceholderText('Phone'), '09123456789');
});

// ❌ Bad - Multiple renders
it('should handle multiple inputs', () => {
  render(<Form />);
  fireEvent.changeText(screen.getByPlaceholderText('Name'), 'Juan');
  render(<Form />);
  fireEvent.changeText(screen.getByPlaceholderText('Phone'), '09123456789');
});
```

### 4. Parallelize When Possible

```typescript
// vitest.config.ts
export default defineConfig({
  test: {
    threads: true,
    maxThreads: 4,
    isolate: true,
  },
});
```

---

## Common Anti-Patterns

### 1. Testing Implementation Details

```typescript
// ❌ Bad - Tests internal state
it('should set loading state to true', () => {
  const component = new ShipmentListScreen();
  expect(component.state.isLoading).toBe(true);
});

// ✅ Good - Tests observable behavior
it('should show loading indicator', () => {
  render(<ShipmentListScreen />);
  expect(screen.getByTestId('loading-indicator')).toBeTruthy();
});
```

### 2. Brittle Selectors

```typescript
// ❌ Bad - Text-based selectors break easily
const button = screen.getByText('Submit');

// ✅ Good - Stable testID selectors
const button = screen.getByTestId('submit-button');
```

### 3. Not Cleaning Up

```typescript
// ❌ Bad - No cleanup
describe('Component', () => {
  it('test 1', () => {
    // Leaves timers, listeners, etc.
  });
});

// ✅ Good - Proper cleanup
describe('Component', () => {
  afterEach(() => {
    vi.clearAllTimers();
    cleanup();
  });

  it('test 1', () => {
    // Cleaned up after test
  });
});
```

### 4. Testing Third-Party Libraries

```typescript
// ❌ Bad - Testing React Navigation
it('should navigate using React Navigation', () => {
  // Don't test libraries
});

// ✅ Good - Test your code using the library
it('should navigate when button is pressed', () => {
  renderWithNavigation(<Screen />);
  fireEvent.press(screen.getByText('Next'));
  expect(mockNavigation.navigate).toHaveBeenCalledWith('NextScreen');
});
```

### 5. Over-Mocking

```typescript
// ❌ Bad - Mock everything
vi.mock('react', () => ({
  useState: vi.fn(),
  useEffect: vi.fn(),
}));

// ✅ Good - Mock only external dependencies
vi.mock('convex/react', () => ({
  useQuery: vi.fn(),
}));
```

---

## Code Review Checklist

When reviewing tests, check for:

- [ ] Tests are readable and self-documenting
- [ ] Test names describe what is being tested
- [ ] Tests are isolated and independent
- [ ] Mocks are properly set up and cleared
- [ ] Async operations are properly awaited
- [ ] Edge cases are covered
- [ ] Error states are tested
- [ ] No testing of implementation details
- [ ] TestIDs used instead of text selectors
- [ ] Tests run quickly (<2 seconds each)

---

## Resources

### Internal Documentation

- [Test Strategy](TEST_STRATEGY_NAVIGATION.md) - Overall testing approach
- [E2E Testing Guide](E2E_TESTING_GUIDE.md) - Detox testing
- [Coverage Report](COVERAGE_REPORT.md) - Coverage metrics
- [Test Optimization](TEST_OPTIMIZATION.md) - Performance strategies

### External Resources

- [React Native Testing Library](https://callstack.github.io/react-native-testing-library/)
- [Vitest Documentation](https://vitest.dev/)
- [Detox Documentation](https://wix.github.io/Detox/)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)

---

**Last Updated**: 2025-01-17
**Maintained By**: QA/QC Team
**Status**: ✅ Active
